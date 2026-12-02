/* MCONTROLE passkeys — requires the real MCloud verifier. Never accepts local authentication as a session. */
(() => {
  'use strict';
  const prefix = '/v1/auth/passkeys/';
  const support = window.isSecureContext && typeof PublicKeyCredential !== 'undefined' && !!navigator.credentials;
  let enabled = false, busy = false;
  const seen = new WeakSet();
  const node = (tag,text,cls) => { const n=document.createElement(tag); if(text)n.textContent=text; if(cls)n.className=cls; return n; };
  function decode(v) {
    if(typeof v!=='string'||!/^[A-Za-z0-9_-]+$/.test(v))throw Error('Credencial inválida');
    return Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(v.length/4)*4,'=')),c=>c.charCodeAt(0));
  }
  function encode(v) {
    return btoa(Array.from(new Uint8Array(v),n=>String.fromCharCode(n)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function options(o,register) {
    const parser=register?PublicKeyCredential.parseCreationOptionsFromJSON:PublicKeyCredential.parseRequestOptionsFromJSON;
    if(parser)return parser.call(PublicKeyCredential,o);
    const result={...o,challenge:decode(o.challenge)};
    if(register){result.user={...o.user,id:decode(o.user.id)};result.excludeCredentials=(o.excludeCredentials||[]).map(k=>({...k,id:decode(k.id)}));}
    else if(o.allowCredentials)result.allowCredentials=o.allowCredentials.map(k=>({...k,id:decode(k.id)}));
    return result;
  }
  function serialize(c,register) {
    if(!c||c.type!=='public-key')throw Error('Credencial não recebida');
    if(typeof c.toJSON==='function')return c.toJSON();
    const a=c.response, response={clientDataJSON:encode(a.clientDataJSON)};
    if(register){response.attestationObject=encode(a.attestationObject);if(a.getTransports)response.transports=a.getTransports();}
    else{response.authenticatorData=encode(a.authenticatorData);response.signature=encode(a.signature);response.userHandle=a.userHandle?encode(a.userHandle):null;}
    return {id:c.id,rawId:encode(c.rawId),type:c.type,authenticatorAttachment:c.authenticatorAttachment||undefined,clientExtensionResults:c.getClientExtensionResults(),response};
  }
  async function api(route,body,token=null) {
    const headers={'Content-Type':'application/json'};
    if(token)headers.Authorization='Bearer '+token;
    const res=await fetch(MCLOUD_API+prefix+route,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error'});
    if(!res.ok)throw Error('O MCloud não autorizou a operação. Confira sua senha ou tente novamente.');
    return res.json();
  }
  const assertSession=token=>{if(!token||CLOUD.token!==token)throw Error('A sessão mudou. Entre novamente.');};
  const msg=(el,e)=>{el.textContent=e?.name==='NotAllowedError'?'Operação cancelada ou não concluída.':e?.message||'Não foi possível usar a chave de acesso.';};
  async function action(button,status,fn) {
    if(busy)return;
    busy=true;button.disabled=true;status.textContent='Aguarde a confirmação do dispositivo…';
    try{await fn();}catch(e){msg(status,e);}finally{busy=false;button.disabled=false;}
  }
  function loginUI() {
    const host=document.getElementById('mcloud-login-panel');
    if(!enabled||!host||seen.has(host))return;
    seen.add(host);
    const wrap=node('div','');wrap.style.marginTop='12px';
    const button=node('button','Entrar com chave de acesso','btn btn-secondary');button.type='button';button.style.width='100%';
    const status=node('p','Use a proteção do seu dispositivo: digital, rosto ou PIN.','mc-sub');status.setAttribute('role','status');
    wrap.append(button,status);host.append(wrap);
    button.addEventListener('click',()=>action(button,status,async()=>{
      if(CLOUD.token)throw Error('Já existe uma sessão aberta.');
      const controls=[...document.querySelectorAll('#auth-gate button,#auth-gate input')].filter(x=>x!==button).map(x=>[x,x.disabled]);
      controls.forEach(([x])=>x.disabled=true);
      try{
        const begin=await api('login/options',{});
        const credential=await navigator.credentials.get({publicKey:options(begin.options,false)});
        const session=await api('login/verify',{challengeId:begin.challengeId,credential:serialize(credential,false)});
        if(CLOUD.token)throw Error('Já existe uma sessão aberta.');
        if(typeof session.token!=='string'||!session.token||!session.user||session.user.id==null)throw Error('Sessão não confirmada pelo MCloud.');
        CLOUD.setSession(session.token,session.user);
        await afterMCloudAuth(false);
        const pwd=document.getElementById('mcloud-login-password');if(pwd)pwd.value='';
        status.textContent='Acesso confirmado.';
      }finally{controls.forEach(([x,disabled])=>x.disabled=disabled);}
    }));
  }
  async function refresh(panel,token,status,list) {
    assertSession(token);
    const out=await api('list',{},token);
    assertSession(token);
    if(!panel.isConnected)return;
    if(!Array.isArray(out.keys))throw Error('Resposta inválida do MCloud.');
    list.replaceChildren();
    if(!out.keys.length)list.append(node('p','Nenhuma chave cadastrada.','mc-sub'));
    for(const key of out.keys){
      if(typeof key.id!=='string')continue;
      const row=node('div','');row.style.marginTop='12px';
      const title=node('strong',key.name||'Chave de acesso');row.append(title);
      if(key.createdAt){const d=new Date(key.createdAt);if(!Number.isNaN(d.getTime()))row.append(node('p','Cadastrada em '+d.toLocaleDateString('pt-BR'),'mc-sub'));}
      const pass=node('input','');pass.type='password';pass.autocomplete='current-password';pass.placeholder='Senha atual';pass.setAttribute('aria-label','Senha para revogar esta chave');
      const field=node('label','','fg');field.append(node('span','Confirme a senha para revogar'),pass);
      const revoke=node('button','Revogar chave','btn btn-danger btn-sm');revoke.type='button';
      revoke.addEventListener('click',()=>action(revoke,status,async()=>{
        assertSession(token);
        if(!pass.value)throw Error('Informe sua senha atual.');
        if(!confirm('Revogar esta chave? O login por senha continuará disponível.'))return;
        const password=pass.value;pass.value='';
        await api('revoke',{credentialId:key.id,password},token);
        assertSession(token);await refresh(panel,token,status,list);status.textContent='Chave revogada.';
      }));
      row.append(field,revoke);list.append(row);
    }
  }
  function securityUI(){
    const panel=document.querySelector('[data-mc-passkeys-panel]');
    if(!panel||seen.has(panel))return;
    seen.add(panel);
    if(!enabled){panel.textContent='Chaves de acesso ainda não ativadas neste MCloud ou navegador.';return;}
    if(!CLOUD.token)return;
    const token=CLOUD.token;
    const status=node('p','Cadastre uma chave após confirmar sua senha.','mc-sub');status.setAttribute('role','status');
    const list=node('div','');
    const pass=node('input','');pass.type='password';pass.autocomplete='current-password';pass.placeholder='Senha atual';pass.setAttribute('aria-label','Senha atual para cadastrar chave');
    const field=node('label','','fg');field.append(node('span','Senha atual'),pass);
    const name=node('input','');name.type='text';name.maxLength=80;name.placeholder='Ex.: Meu celular';name.setAttribute('aria-label','Nome da chave');
    const nameField=node('label','','fg');nameField.append(node('span','Nome da chave (opcional)'),name);
    const add=node('button','Cadastrar chave de acesso','btn btn-primary');add.type='button';
    panel.replaceChildren(status,field,nameField,add,list);
    add.addEventListener('click',()=>action(add,status,async()=>{
      assertSession(token);if(!pass.value)throw Error('Informe sua senha atual.');
      const password=pass.value;pass.value='';
      const begin=await api('register/options',{password,name:name.value.trim()||'Meu dispositivo'},token);
      assertSession(token);
      const c=await navigator.credentials.create({publicKey:options(begin.options,true)});
      assertSession(token);
      await api('register/verify',{challengeId:begin.challengeId,credential:serialize(c,true)},token);
      assertSession(token);await refresh(panel,token,status,list);status.textContent='Chave de acesso cadastrada.';
    }));
    refresh(panel,token,status,list).catch(e=>msg(status,e));
  }
  async function init(){
    if(!support)return;
    try{const capability=await api('capabilities');enabled=capability.enabled===true&&capability.version===1;}catch{return;}
    if(!enabled)return;
    loginUI();securityUI();
    new MutationObserver(()=>{loginUI();securityUI();}).observe(document.body,{childList:true,subtree:true});
  }
  init();
})();
