// MCONTROLE Telegram bridge: multi-user, scoped MCloud server API.
const API = 'https://mcloud-api.mrdsomg.workers.dev';
const fmt = n => n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const normalize = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const money = s => Number(s.includes(',') ? s.replace(/\./g,'').replace(',','.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g,'') : s);
const monthNow = () => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit'}).formatToParts(new Date()).reduce((o,p)=>(o[p.type]=p.value,o),{});
function parse(text){
  const t=text.trim();
  // Explicit amounts only: avoid interpreting installment counts as currency.
  const m=/(?:R\$\s*(\d[\d.,]*?)\b(?=\s|$|;)|(\d[\d.,]*)\s+reais?\b)/i.exec(t);
  if(!m)return null;
  const v=money(m[1]||m[2]);
  if(!Number.isFinite(v)||v<=0||v>100000000||Math.abs(v*100-Math.round(v*100))>1e-5)return null;
  let desc=t.replace(m[0],' ').replace(/^(?:gastei|paguei|comprei|adicione|registre)\s*/i,'').trim();
  // Semicolon syntax keeps card name, date and description unambiguous.
  const fields=desc.split(';').map(x=>x.trim());desc=fields.shift().replace(/^(?:de|no|na|em|com)\s+/i,'').trim();
  let card='',parts=1,repeat=1,month='',category='';
  for(const field of fields){
    let a;
    if((a=/^cart[aã]o\s*:\s*(.+)$/i.exec(field)))card=a[1].trim();
    else if((a=/^(\d+)\s*(?:x|parcelas|vezes)$/i.exec(field)))parts=Number(a[1]);
    else if(/^mensal$/i.test(field))repeat=-1;
    else if((a=/^(\d+)\s*meses$/i.exec(field)))repeat=Number(a[1]);
    else if((a=/^m[eê]s\s*:\s*(\d{4}-(?:0[1-9]|1[0-2]))$/i.exec(field)))month=a[1];
    else if((a=/^categoria\s*:\s*(.+)$/i.exec(field)))category=a[1].trim();
    else return null;
  }
  if(/\b(?:cart[aã]o|cr[eé]dito|parcelas?|vezes)\b/i.test(desc))return null;
  if(!desc||desc.length>160||card.length>100||parts<1||parts>120||repeat===0||repeat>120||(parts>1&&!card)||(card&&repeat!==1))return null;
  if(!month){const p=monthNow();month=p.year+'-'+p.month;}
  return {desc,valor:Math.round(v*100)/100,card,parts,repeat,month,category};
}
const guide='Envie uma despesa com valor em reais.\nExemplos:\nGastei 80 reais de gasolina\nR$ 450 Supermercado; cartão: Nubank; 3x\nR$ 120 Internet; mensal\nR$ 90 Farmácia; mês: 2026-12\nCampos opcionais separados por ponto e vírgula: cartão: nome, 3x, mensal, 6 meses, mês: AAAA-MM, categoria: nome.\nNão envie senhas ou dados de cartão.';
async function tg(env,method,body){
  const r=await fetch('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json();
  if(!r.ok||!j.ok)throw new Error('telegram');
  return j.result;
}
async function mc(path,token,options={}){
  const r=await fetch(API+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})}});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const e=new Error('mcloud');e.status=r.status;throw e;}
  return j;
}
async function service(env,path,body){
  return mc('/v1/integrations/telegram/'+path,env.MCLOUD_TELEGRAM_SERVICE_SECRET,{method:'POST',body:JSON.stringify(body)});
}
async function saveExpense(env,p,id,chat,linkId){
  return service(env,'expense',{telegramUserId:String(chat),linkId,requestId:'tg:'+id,expense:p});
}
function summary(p){
  return 'Revise a despesa:\nDescrição: '+p.desc+'\nValor: '+fmt(p.valor)+'\nTipo: '+(p.card?'Cartão '+p.card:'Avulsa')+'\nCompetência: '+p.month+'\n'+(p.card?'Parcelas: '+p.parts+'x':p.repeat===-1?'Recorrência: mensal':'Meses: '+p.repeat)+(p.category?'\nCategoria: '+p.category:'\nCategoria: automática')+'\nConfirme para gravar no MCloud.';
}
const send=(env,chat_id,text,extra={})=>tg(env,'sendMessage',{chat_id,text,...extra});
export default {
 async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname!=='/telegram/webhook'||req.method!=='POST')return new Response('Not found',{status:404});
  if(!env.TELEGRAM_WEBHOOK_SECRET||req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==env.TELEGRAM_WEBHOOK_SECRET)return new Response('Forbidden',{status:403});
  if(!env.TELEGRAM_BOT_TOKEN||!env.MCLOUD_TELEGRAM_SERVICE_SECRET||!env.DB)return new Response('Not configured',{status:503});
  let u;try{u=await req.json();}catch{return new Response('Bad request',{status:400});}
  const q=u.callback_query,m=q?q.message:u.message,from=q?q.from:m?.from;
  if(!m||m.chat?.type!=='private'||!from?.id||String(m.chat.id)!==String(from.id))return new Response('OK');
  const chat=m.chat.id;
  try{
    const pair=!q&&/^\/start\s+([A-Za-z0-9_-]{32,64})$/.exec(m.text||'');
    if(pair){try{await service(env,'redeem',{telegramUserId:String(chat),code:pair[1]});await send(env,chat,'✅ Conta vinculada. '+guide);}catch{await send(env,chat,'Não foi possível vincular. Gere um novo link no MCONTROLE.');}return new Response('OK');}
    if(!q&&/^\/desvincular$/.test(m.text||'')){await service(env,'unlink',{telegramUserId:String(chat)});await send(env,chat,'Conta desvinculada.');return new Response('OK');}
    const link=await service(env,'status',{telegramUserId:String(chat)});
    if(!link.linkId){await send(env,chat,'Abra sua conta no MCONTROLE e gere um link de vinculação do Telegram.');return new Response('OK');}
    if(q){
      const match=/^(yes|no):(\d+)$/.exec(q.data||'');
      if(!match)return new Response('OK');
      await tg(env,'answerCallbackQuery',{callback_query_id:q.id}).catch(()=>{});
      const key=Number(match[2]);
      const row=await env.DB.prepare('SELECT payload,status,expires FROM telegram_pending WHERE id=? AND telegram_user_id=? AND link_id=?').bind(key,String(chat),link.linkId).first();
      if(!row||row.expires<Date.now()){await send(env,chat,'Solicitação expirada. Envie novamente.');return new Response('OK');}
      if(row.status==='done'){await send(env,chat,'Esta despesa já foi registrada.');return new Response('OK');}
      if(row.status==='cancelled'){await send(env,chat,'Solicitação cancelada.');return new Response('OK');}
      if(match[1]==='no'){
        const result=await env.DB.prepare("UPDATE telegram_pending SET status='cancelled' WHERE id=? AND telegram_user_id=? AND link_id=? AND status='pending'").bind(key,String(chat),link.linkId).run();
        await send(env,chat,result.meta.changes?'Lançamento cancelado.':'O lançamento já está sendo processado.');
        return new Response('OK');
      }
      // A conditional claim prevents concurrent confirmations and cancel/confirm races.
      const claim=await env.DB.prepare("UPDATE telegram_pending SET status='saving' WHERE id=? AND telegram_user_id=? AND link_id=? AND status='pending'").bind(key,String(chat),link.linkId).run();
      if(!claim.meta.changes){await send(env,chat,'Lançamento em processamento.');return new Response('OK');}
      try{
        await saveExpense(env,JSON.parse(row.payload),key,chat,link.linkId);
        await env.DB.prepare("UPDATE telegram_pending SET status='done' WHERE id=? AND telegram_user_id=? AND link_id=?").bind(key,String(chat),link.linkId).run();
        await send(env,chat,'✅ Despesa registrada no MCloud.');
      }catch(e){
        await env.DB.prepare("UPDATE telegram_pending SET status='pending' WHERE id=? AND telegram_user_id=? AND link_id=? AND status='saving'").bind(key,String(chat),link.linkId).run();
        await send(env,chat,e.message==='card'?'Cartão não encontrado ou ambíguo. Cancele e envie o nome exato.':e.message==='category'?'Categoria não encontrada. Cancele e envie novamente.':'Não foi possível confirmar a gravação. Tente confirmar novamente; o identificador evita duplicidade.');
      }
    }else{
      if(!m.text||/^\/(?:start|help|ajuda)(?:\s|$)/i.test(m.text)){await send(env,chat,guide);return new Response('OK');}
      const p=parse(m.text);
      if(!p){await send(env,chat,'Não consegui interpretar com segurança.\n\n'+guide);return new Response('OK');}
      const key=Number(u.update_id);
      if(!Number.isSafeInteger(key)||key<0)return new Response('OK');
      await env.DB.prepare('DELETE FROM telegram_pending WHERE expires<? AND status!=?').bind(Date.now(),'saving').run();
      const inserted=await env.DB.prepare("INSERT OR IGNORE INTO telegram_pending (id,telegram_user_id,link_id,payload,status,expires) VALUES (?,?,?,?,'pending',?)").bind(key,String(chat),link.linkId,JSON.stringify(p),Date.now()+86400000).run();
      const pending=inserted.meta.changes?true:(await env.DB.prepare('SELECT status FROM telegram_pending WHERE id=? AND telegram_user_id=? AND link_id=?').bind(key,String(chat),link.linkId).first())?.status==='pending';
      if(pending)await send(env,chat,summary(p),{reply_markup:{inline_keyboard:[[{text:'✅ Confirmar',callback_data:'yes:'+key},{text:'Cancelar',callback_data:'no:'+key}]]}});
    }
    return new Response('OK');
  }catch{return new Response('Temporary failure',{status:503});}
 }
};
