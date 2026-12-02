/* Integration candidate for the existing MCloud worker, NOT a standalone auth server.
   The injected adapter must enforce the existing session/account lifecycle and rate limits. */
import { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';

const PREFIX='/v1/auth/passkeys/';
const TTL=120000;
const MAX_BODY=65536;
const idOK=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,2048}$/.test(v);
const encode=v=>btoa(Array.from(new Uint8Array(v),b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=v=>Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(v.length/4)*4,'=')),c=>c.charCodeAt(0));
const nonce=()=>encode(crypto.getRandomValues(new Uint8Array(32)));
class Denied extends Error{constructor(status=400){super('Operação não autorizada.');this.status=status;}}

export function createPasskeyHandler({db,origin,rpID,auth,enabled=false}) {
  const o=new URL(origin);
  if(o.protocol!=='https:'||o.origin!==origin||o.hostname!==rpID)throw Error('Configure a origem HTTPS exata do MCONTROLE e seu hostname.');
  for(const name of ['requireSession','verifyPassword','rateLimit','issuePasskeySession','revokePasskey'])if(typeof auth?.[name]!=='function')throw Error('Adaptador ausente: '+name);
  const q=(sql,...args)=>db.prepare(sql).bind(...args);
  const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Vary':'Origin'}});
  async function session(req){const s=await auth.requireSession(req);if(!s||!s.sessionId||s.user?.id==null)throw new Denied(401);return {...s,userId:String(s.user.id),sessionId:String(s.sessionId)};}
  async function password(s,p){if(typeof p!=='string'||p.length<1||p.length>4096||!await auth.verifyPassword(s,p))throw new Denied(403);}
  async function handleFor(userId){
    await q('INSERT OR IGNORE INTO mc_passkey_users (user_id,handle) VALUES (?,?)',userId,nonce()).run();
    const row=await q('SELECT handle FROM mc_passkey_users WHERE user_id=?',userId).first();
    if(!row)throw Error('Missing user handle');return row.handle;
  }
  async function saveChallenge(kind,challenge,userId='',sid='',name=''){
    const id=nonce(),now=Date.now();
    await q('DELETE FROM mc_passkey_challenges WHERE expires_at<=?',now).run();
    await q('INSERT INTO mc_passkey_challenges (id,kind,challenge,user_id,session_id,name,expires_at) VALUES (?,?,?,?,?,?,?)',id,kind,challenge,userId,sid,name,now+TTL).run();
    return id;
  }
  async function consume(id,kind,userId='',sid=''){
    if(!idOK(id))throw new Denied();
    const row=await q('DELETE FROM mc_passkey_challenges WHERE id=? AND kind=? AND user_id=? AND session_id=? AND expires_at>? RETURNING challenge,name',id,kind,userId,sid,Date.now()).first();
    if(!row)throw new Denied();return row;
  }
  async function verify(fn,args){try{const v=await fn(args);if(!v.verified)throw new Denied();return v;}catch{throw new Denied();}}
  return async function handle(req){
    const u=new URL(req.url);
    if(!u.pathname.startsWith(PREFIX))return null;
    if(req.headers.get('Origin')!==origin)return new Response(null,{status:403,headers:{'Cache-Control':'no-store'}});
    if(req.method==='OPTIONS')return json({},200);
    const route=u.pathname.slice(PREFIX.length);
    if(route==='capabilities'&&req.method==='GET')return json({enabled:enabled===true,version:1});
    if(!enabled)return json({error:'Recurso indisponível.'},404);
    if(req.method!=='POST')return json({error:'Método inválido.'},405);
    try{
      if(!await auth.rateLimit(req,route))throw new Denied(429);
      if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||''))throw new Denied(415);
      if(Number(req.headers.get('Content-Length'))>MAX_BODY)throw new Denied(413);
      const raw=await req.text();if(raw.length>MAX_BODY)throw new Denied(413);
      let b;try{b=JSON.parse(raw);}catch{throw new Denied();}
      if(!b||typeof b!=='object'||Array.isArray(b))throw new Denied();
      if(route==='login/options'){
        const options=await generateAuthenticationOptions({rpID,userVerification:'required',timeout:90000});
        return json({options,challengeId:await saveChallenge('login',options.challenge)});
      }
      if(route==='login/verify'){
        const ch=await consume(b.challengeId,'login');
        const c=b.credential;
        if(!c||!idOK(c.id)||!idOK(c.response?.userHandle))throw new Denied();
        const row=await q('SELECT k.*,u.handle FROM mc_passkeys k JOIN mc_passkey_users u ON u.user_id=k.user_id WHERE k.id=?',c.id).first();
        if(!row||c.response.userHandle!==row.handle)throw new Denied();
        const v=await verify(verifyAuthenticationResponse,{response:c,expectedChallenge:ch.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,credential:{id:row.id,publicKey:decode(row.public_key),counter:row.counter,transports:JSON.parse(row.transports)}});
        // Adapter must atomically check the key still exists, compare-and-update its counter,
        // check the user is active, and issue a regular MCloud session. No token before commit.
        const out=await auth.issuePasskeySession({request:req,userId:row.user_id,credentialId:row.id,previousCounter:row.counter,newCounter:v.authenticationInfo.newCounter});
        if(!out?.token||out.user?.id==null||String(out.user.id)!==row.user_id)throw new Denied(401);
        return json({token:out.token,user:out.user});
      }
      if(!['list','register/options','register/verify','revoke'].includes(route))throw new Denied(404);
      const s=await session(req);
      if(route==='list'){
        const rows=await q('SELECT id,name,created_at AS createdAt,last_used_at AS lastUsedAt FROM mc_passkeys WHERE user_id=? ORDER BY created_at DESC',s.userId).all();
        return json({keys:rows.results});
      }
      if(route==='register/options'){
        await password(s,b.password);
        const handle=await handleFor(s.userId);
        const rows=await q('SELECT id,transports FROM mc_passkeys WHERE user_id=?',s.userId).all();
        if(rows.results.length>=10)throw new Denied(409);
        const options=await generateRegistrationOptions({rpName:'MCONTROLE',rpID,userID:decode(handle),userName:String(s.user.email||s.userId),userDisplayName:String(s.user.name||s.user.email||'MCONTROLE'),attestationType:'none',timeout:90000,authenticatorSelection:{residentKey:'required',userVerification:'required',authenticatorAttachment:'platform'},excludeCredentials:rows.results.map(k=>({id:k.id,transports:JSON.parse(k.transports)}))});
        const name=typeof b.name==='string'?b.name.trim().slice(0,80)||'Meu dispositivo':'Meu dispositivo';
        return json({options,challengeId:await saveChallenge('register',options.challenge,s.userId,s.sessionId,name)});
      }
      if(route==='register/verify'){
        const ch=await consume(b.challengeId,'register',s.userId,s.sessionId);
        const v=await verify(verifyRegistrationResponse,{response:b.credential,expectedChallenge:ch.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true});
        const k=v.registrationInfo.credential;
        // Never overwrite a key, even if its ID is already registered on another account.
        const result=await q('INSERT INTO mc_passkeys (id,user_id,name,public_key,counter,transports,created_at) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM mc_passkeys WHERE user_id=?)<10 ON CONFLICT(id) DO NOTHING',k.id,s.userId,ch.name,encode(k.publicKey),k.counter,JSON.stringify(k.transports||[]),Date.now(),s.userId).run();
        if(result.meta.changes!==1)throw new Denied(409);
        return json({ok:true});
      }
      if(route==='revoke'){
        await password(s,b.password);
        if(!idOK(b.credentialId))throw new Denied();
        // Adapter must delete only this user's key and revoke sessions minted by it atomically.
        if(!await auth.revokePasskey({request:req,userId:s.userId,credentialId:b.credentialId}))throw new Denied(404);
        return json({ok:true});
      }
      throw new Denied(404);
    }catch(e){return json({error:'Não foi possível concluir a operação.'},e instanceof Denied?e.status:500);}
  };
}
