/* MCONTROLE 2.0: progressive UI over the existing financial engine.
 * No production demo records. All mutations use S and the existing MCloud save.
 * Telegram and advanced authentication remain unavailable without a server API.
 */
(function () {
  'use strict';
  if (window.MC2 || typeof S === 'undefined' || typeof CLOUD === 'undefined') return;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const clone = x => JSON.parse(JSON.stringify(x));
  const num = x => Number.isFinite(Number(x)) ? Number(x) : 0;
  const validMonth = k => /^\d{4}-(0[1-9]|1[0-2])$/.test(k || '');
  const current = () => mk(new Date().getFullYear(), new Date().getMonth());
  const shift = (k, n) => { const [y,m] = k.split('-').map(Number); const d = new Date(y,m-1+n,1); return mk(d.getFullYear(),d.getMonth()); };
  const label = k => validMonth(k) ? lbl(k) : 'Per\u00edodo';
  const titles = {home:'In\u00edcio',cartoes:'Cart\u00f5es de cr\u00e9dito',cc:'Conta corrente',panorama:'Panorama geral',despesas:'Despesas',receitas:'Receitas',historico:'Hist\u00f3rico mensal',analises:'An\u00e1lises financeiras',categorias:'Categorias',cloud:'MCloud e integra\u00e7\u00f5es',sync:'Sincroniza\u00e7\u00e3o',telegram:'Telegram',voz:'Comandos de voz',backup:'Backup e restaura\u00e7\u00e3o',perfil:'Meu perfil',preferences:'Prefer\u00eancias',security:'Seguran\u00e7a',activity:'Atividade nesta sess\u00e3o'};
  const icons = {
    home:'M3 10l9-7 9 7v10H3z M9 20v-7h6v7',card:'M3 5h18v14H3z M3 10h18 M6 15h4',wallet:'M3 5h16v15H3z M16 11h6v5h-6z M3 5l12-3v3',chart:'M4 20V4 M4 20h17 M8 16v-5 M13 16V7 M18 16V3',calendar:'M4 5h16v16H4z M8 2v6 M16 2v6 M4 10h16',out:'M5 19L19 5 M8 5h11v11',income:'M19 5L5 19 M5 8v11h11',tag:'M3 3h9l9 9-9 9-9-9z M7 7h.01',cloud:'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13-2 6 6 0 0 1 0 12z',voice:'M9 3h6v11H9z M5 11v2a7 7 0 0 0 14 0v-2 M12 20v3',backup:'M4 4h16v16H4z M8 4v6h8V4 M8 20v-6h8v6',user:'M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M3 22a9 9 0 0 1 18 0',plus:'M12 4v16 M4 12h16',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',gear:'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5 5l3 3 M16 16l3 3 M5 19l3-3 M16 8l3-3 M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0',send:'M2 11l20-9-6 20-5-8z M11 14L22 2',lock:'M6 10h12v11H6z M8 10V6a4 4 0 0 1 8 0v4',arrow:'M14 5l-7 7 7 7',edit:'M4 20l1-6L16 3l5 5-11 11z M13 6l5 5',trash:'M3 6h18 M8 6V3h8v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',check:'M4 12l5 5L20 6',refresh:'M20 8a8 8 0 0 0-14-3L3 8 M3 3v5h5 M4 16a8 8 0 0 0 14 3l3-3 M21 21v-5h-5',info:'M12 10v7 M12 6h.01 M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0',bag:'M4 7h16v14H4z M8 7V5a4 4 0 0 1 8 0v2',food:'M4 2v8h6V2 M7 10v12 M17 2v20 M17 2c-4 6-4 10 0 10',heart:'M12 21L3 12C-2 4 8-2 12 6c4-8 14-2 9 6z',book:'M3 3h7l2 2 2-2h7v17h-7l-2 2-2-2H3z M12 5v17',car:'M3 9l3-6h12l3 6v10H3z M3 10h18 M6 15h2 M16 15h2',work:'M3 7h18v14H3z M8 7V3h8v4 M3 12h18',gift:'M2 8h20v5H2z M4 13v9h16v-9 M12 8v14 M12 8C0 8 6-5 12 8c6-13 12 0 0 0',star:'M12 2l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',phone:'M6 2h12v20H6z M10 18h4',leaf:'M4 20C-2 8 6 1 21 3c1 13-5 21-17 17 M4 20L17 7',music:'M9 18V5l11-3v14 M4 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M15 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0'};
  const icon = name => `<svg class="mc-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name] || icons.tag}"/></svg>`;
  const palette = ['#102540','#234e94','#7652aa','#a75b24','#a34168','#22756a','#576e29','#a34242','#33687e','#6c647f','#425772','#615a4b'];
  const cardColors = {green:'#18745c',blue:'#234e94',purple:'#7043a4',orange:'#a95c20',pink:'#a23f70',red:'#a53c47'};
  const ui = {route:'home',tab:'resumo',filter:'all',query:'',historyTab:'past',start:shift(current(),-6),end:shift(current(),-1),analysis:null,analysisStart:shift(current(),-5),analysisEnd:current(),base:shift(current(),-1),compare:current(),events:[],status:'unknown',dirty:false,revision:0,owner:null,focus:null,renderQueued:false};
  const prefs = () => S.uiV2 || {};
  const money = v => prefs().hideValues ? '\u2022\u2022\u2022\u2022' : fmt(v);
  const percent = v => v === null ? '\u2014' : `${v.toLocaleString('pt-BR',{maximumFractionDigits:1})}%`;
  const btn = (text, action, data='', kind='secondary') => `<button type="button" class="btn btn-${kind}" data-action="${action}" ${data}>${text}</button>`;
  const empty = text => `<div class="v2-empty">${icon('info')}<p>${esc(text)}</p></div>`;
  const box = (title,body) => `<section class="mc-box">${title?`<h2 class="v2-h2">${title}</h2>`:''}${body}</section>`;
  const note = text => `<p class="mc-note">${esc(text)}</p>`;
  const hero = (title,value,sub='') => `<section class="mc-hero"><small>${esc(title)}</small><strong class="v2-value">${money(value)}</strong>${sub?`<p class="v2-hero-sub">${esc(sub)}</p>`:''}</section>`;
  const metric = (title,value,cls='') => `<div class="v2-metric ${cls}"><small>${esc(title)}</small><strong class="v2-value">${money(value)}</strong></div>`;
  const tile = (name,ico,action,data='',sub='',cls='') => `<button type="button" class="mc-tile ${cls}" data-action="${action}" ${data}><span class="mc-circle">${icon(ico)}</span><strong>${esc(name)}</strong>${sub?`<small>${esc(sub)}</small>`:''}</button>`;
  const row = (name,sub,value,ico='tag',action='',data='') => `<div class="mc-row"><span class="v2-row-icon">${icon(ico)}</span><div class="mc-grow"><strong>${esc(name)}</strong><small>${esc(sub)}</small></div><span class="v2-value">${money(value)}</span>${action?btn(icon('arrow'),action,`${data} aria-label="Detalhes de ${esc(name)}"`):''}</div>`;
  const tabs = (items,selected,action) => `<div class="mc-tabs" role="group" aria-label="Filtros">${items.map(([v,t])=>`<button type="button" class="${v===selected?'active':''}" aria-pressed="${v===selected}" data-action="${action}" data-value="${v}">${esc(t)}</button>`).join('')}</div>`;
  const shortcuts = entries => `<div class="mc-menu">${entries.map(([name,ico,path])=>`<button type="button" data-action="go" data-value="${path}"><span class="mc-circle">${icon(ico)}</span>${esc(name)}</button>`).join('')}</div>`;
  const monthSelector = () => `<div class="mc-controls v2-month"><button type="button" class="btn btn-secondary" data-action="month" data-step="-1" aria-label="M\u00eas anterior">${icon('arrow')}</button><label class="v2-sr" for="v2-month">M\u00eas de refer\u00eancia</label><input id="v2-month" type="month" data-change="month" value="${ck()}"><button type="button" class="btn btn-secondary" data-action="month" data-step="1" aria-label="Pr\u00f3ximo m\u00eas"><span class="v2-flip">${icon('arrow')}</span></button></div>`;
  const originalCats = allCats;
  function categories() {
    const overrides = prefs().categories || {};
    return originalCats().filter(c=>!(prefs().hiddenCategories||[]).includes(c.id)).map((c,i)=>({...c,...overrides[c.id],id:c.id,emoji:c.emoji,builtin:c.builtin,color:palette.includes(overrides[c.id]?.color)?overrides[c.id].color:palette[i%palette.length],uiIcon:icons[overrides[c.id]?.uiIcon]?overrides[c.id].uiIcon:'tag'}));
  }
  function category(val) { return categories().find(c=>c.id===val || c.emoji===val) || {id:val,nome:val||'Sem categoria',uiIcon:'tag',color:palette[0]}; }
  // Read-only reporting deliberately avoids cur()/mdata(), which create months.
  function totals(k=ck()) {
    const [y,m]=k.split('-').map(Number), data=S.months?.[k]||{}, salary=num(data.salario), extras=(data.outraRendas||[]).reduce((a,r)=>a+num(r.valor),0);
    const cards=(S.cartoes||[]).reduce((a,c)=>a+valorDevidoMes(c,y,m-1),0);
    const grossCards=(S.cartoes||[]).reduce((a,c)=>a+usadoMes(c,y,m-1),0);
    const others=odAtivas(y,m-1).reduce((a,d)=>a+num(dValMesOD(d,y,m-1)),0);
    const income=salary+extras, expense=cards+others;
    return {salary,extras,income,cards,grossCards,others,expense,gross:grossCards+others,abatements:grossCards-cards,result:income-expense,ratio:income>0?expense/income*100:null};
  }
  function expenses(k=ck()) {
    const [y,m]=k.split('-').map(Number), list=[];
    S.cartoes.forEach(c=>despesasAtivas(c,y,m-1).forEach(d=>{const e=getDespExibicao(d,y,m-1);list.push({id:d.id,card:c.id,name:d.desc,cat:d.cat,value:num(e.valor),type:'card',source:c.nome,detail:d.parcelas>1?`Parcela ${e.parNum}/${d.parcelas}${e.antecipada?' antecipada':''}`:'Compra \u00fanica'});}));
    odAtivas(y,m-1).forEach(d=>list.push({id:d.id,name:d.desc,cat:d.cat,value:num(dValMesOD(d,y,m-1)),type:d.repeticoes===1?'single':'recurring',detail:d.repeticoes===-1?'Todos os meses':d.repeticoes>1?`${d.repeticoes} meses`:'Somente este m\u00eas',source:'Despesa fora do cart\u00e3o'}));
    return list;
  }
  function range(start,end) {
    if(!validMonth(start)||!validMonth(end)||start>end)return [];
    const out=[];let k=start;
    for(let i=0;i<120&&k<=end;i++,k=shift(k,1))out.push(k);
    return out.at(-1)===end?out:[];
  }
  function categoryTotals(keys=[ck()],include=()=>true) {
    const map=new Map();keys.forEach(k=>expenses(k).filter(include).forEach(d=>{const c=category(d.cat);if(!map.has(c.id))map.set(c.id,{...c,value:0});map.get(c.id).value+=d.value;}));
    return [...map.values()].sort((a,b)=>b.value-a.value);
  }
  const catRows = keys => {const list=categoryTotals(keys),sum=list.reduce((a,c)=>a+c.value,0);return (list.map(c=>row(c.nome,percent(sum?c.value/sum*100:null),c.value,c.uiIcon)).join('')||empty('Nenhum gasto cadastrado neste per\u00edodo.'))+note('Gastos brutos por categoria, antes dos abatimentos das faturas.');};
  function home() {
    const name=prefs().displayName||CLOUD.user?.name||'bem-vindo';
    return `<p class="v2-eyebrow">SEU ESPA\u00c7O FINANCEIRO</p><h1 class="v2-greeting">Ol\u00e1, ${esc(name.split(' ')[0])}.</h1><p class="mc-sub">O que voc\u00ea deseja acessar hoje?</p>${box('Minha vida financeira',shortcuts([['Cart\u00f5es','card','cartoes'],['Conta corrente','wallet','cc'],['Panorama','chart','panorama'],['Despesas','out','despesas'],['Receitas','income','receitas'],['Hist\u00f3rico','calendar','historico'],['An\u00e1lises','chart','analises'],['Categorias','tag','categorias']]))}<div class="mc-grid v2-space">${tile('Novo lan\u00e7amento','plus','launch','','Despesas, compras e receitas','navy')}${tile('Comando de voz','voice','voice','','Fale, revise e confirme')}</div>${box('Ferramentas e servi\u00e7os',shortcuts([['MCloud','cloud','cloud'],['Backup','backup','backup'],['Telegram','send','telegram'],['Meu perfil','user','perfil']]))}`;
  }
  // Card-only analysis reuses the monthly statement engine and never writes data.
  function cardCategoryBody(scope='') {
    const list=categoryTotals([ck()],d=>d.type==='card'&&(scope===''||String(d.card)===scope));
    if(!list.length)return empty('Nenhuma compra nos cartões selecionados neste mês.');
    if(prefs().hideValues)return list.map(c=>row(c.nome,'Valor oculto',c.value,c.uiIcon)).join('');
    return donut(list.map(c=>({name:c.nome,value:c.value})));
  }
  function showCardCategories() {
    const options=S.cartoes.map(c=>`<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('');
    modal('Gastos por categoria',`<p class="mc-sub">Compras nos cartões · ${esc(label(ck()))}</p><label class="fg" for="v2-card-category-scope">Cartão<select id="v2-card-category-scope" data-change="card-category-scope"><option value="">Todos os cartões</option>${options}</select></label><div id="v2-card-category-results" aria-live="polite">${cardCategoryBody()}</div>${note('Somente compras dos cartões no mês de referência, incluindo as parcelas da fatura. Valores brutos, antes dos abatimentos. Despesas fora dos cartões não entram neste resumo.')}`);
  }
  function cards() {
    const t=totals(),limit=S.cartoes.reduce((a,c)=>a+num(c.limite),0),committed=S.cartoes.reduce((a,c)=>a+limiteComprometido(c),0);
    const c=S.cartoes.find(x=>String(x.id)===String(S.selCartao))||S.cartoes[0];
    if(c)S.selCartao=c.id;
    let out=hero('Total das faturas do m\u00eas',t.cards,label(ck()))+`<div class="v2-metrics">${metric('Limite total',limit)}${metric('Comprometido',committed)}${metric('Dispon\u00edvel',limit-committed)}</div><div class="v2-section"><h2>Minha carteira</h2><div class="v2-actions">${btn('Gastos por categoria','card-categories','aria-haspopup="dialog"')}${btn('Novo cart\u00e3o','modal','data-id="m-nc"','primary')}</div></div>`;
    out+=`<div class="v2-wallet">${S.cartoes.map(x=>`<button type="button" class="v2-bank-card ${c===x?'selected':''}" style="--bank:${cardColors[x.color]||cardColors.blue}" data-action="select-card" data-id="${esc(x.id)}" aria-pressed="${c===x}"><span class="v2-bank-top">${icon('card')}<strong>${esc(x.nome)}</strong></span><small>Fatura de ${esc(label(ck()))}</small><span class="v2-bank-value v2-value">${money(valorDevidoMes(x))}</span><small>Limite dispon\u00edvel</small><strong class="v2-value">${money(num(x.limite)-limiteComprometido(x))}</strong></button>`).join('')}</div>`;
    if(!c)return out+empty('Cadastre seu primeiro cart\u00e3o para consultar limites e faturas.');
    out+=box(`Fatura ${esc(c.nome)}`,`<div class="v2-metrics">${metric('Compras',usadoMes(c))}${metric('Abatimentos',abatimentosAplicadosMes(c))}${metric('Total l\u00edquido',valorDevidoMes(c))}</div><div class="v2-actions">${btn('Nova compra','card-buy',`data-id="${esc(c.id)}"`,'primary')}${btn('Abatimento','abatement',`data-card="${esc(c.id)}"`)}${btn('Editar cart\u00e3o','edit-card')}${btn('Excluir cart\u00e3o','delete-card',`data-id="${esc(c.id)}"`,'danger')}</div>`);
    out+=box('Lan\u00e7amentos da fatura',expenses().filter(d=>d.type==='card'&&String(d.card)===String(c.id)).map(d=>row(d.name,`${category(d.cat).nome} \u00b7 ${d.detail}`,d.value,category(d.cat).uiIcon,'expense-detail',`data-id="${esc(d.id)}" data-card="${esc(c.id)}"`)).join('')||empty('Nenhuma compra neste m\u00eas.'));
    const abat=abatimentosMes(c);
    if(abat.length)out+=box('Abatimentos da fatura',abat.map(a=>`<div class="mc-row"><div class="mc-grow"><strong>${esc(a.desc||a.descricao||'Abatimento')}</strong><small>Somente ${esc(label(ck()))}</small></div><span class="v2-value mc-positive">\u2212 ${money(a.valor)}</span>${btn('Editar','abatement',`data-card="${esc(c.id)}" data-id="${esc(a.id)}"`)}${btn(icon('trash'),'delete-abatement',`data-card="${esc(c.id)}" data-id="${esc(a.id)}" aria-label="Excluir abatimento"`,'danger')}</div>`).join(''));
    return out;
  }
  function accountItem(data) {
  const account=getCCAccount(data.account??S.selCCConta);
  return {account,item:account?.items.find(x=>String(x.id)===String(data.id))};
}
  function ccItemData(account,item) {
  return `data-account="${esc(account.id)}" data-id="${esc(item.id)}"`;
}
  function ccHistoryBody(item) {
  const entries=Array.isArray(item.movimentacoes)?item.movimentacoes:[];
  const list=entries.filter(m=>m&&['abertura','entrada','saida','ajuste'].includes(m.tipo)&&Number.isSafeInteger(m.valorCentavos)&&Number.isSafeInteger(m.saldoAnteriorCentavos)&&Number.isSafeInteger(m.saldoPosteriorCentavos)&&Number.isFinite(Date.parse(m.data)));
  if(!list.length)return empty('Nenhuma movimentação registrada nesta caixinha.')+note('O saldo existente foi preservado. O extrato registra as movimentações a partir desta atualização.');
  const types={abertura:'Saldo inicial',entrada:'Entrada',saida:'Retirada',ajuste:'Ajuste manual'};
  const start=list[0].tipo==='abertura'?'':note('Saldo antes do primeiro registro: '+money(list[0].saldoAnteriorCentavos/100)+'. Não há histórico anterior à atualização.');
  const lines=[...list].reverse().map(m=>{
    const date=new Date(m.data).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
    const amount=m.valorCentavos,sign=amount>0?'+ ':amount<0?'− ':'';
    const detail=esc(m.descricao||'');
    return `<div class="mc-row" style="align-items:flex-start"><span class="v2-row-icon">${icon(amount<0?'out':amount>0?'income':'wallet')}</span><div class="mc-grow" style="min-width:0;overflow-wrap:anywhere"><strong>${types[m.tipo]}</strong><small>${esc(date)}</small>${detail?`<small style="white-space:normal">${detail}</small>`:''}<small style="white-space:normal">Saldo após: ${money(m.saldoPosteriorCentavos/100)}</small></div><span class="v2-value ${amount>0?'mc-positive':amount<0?'mc-negative':''}" style="white-space:nowrap">${sign}${money(Math.abs(amount)/100)}</span></div>`;
  }).join('');
  return start+`<div aria-label="Movimentações mais recentes primeiro">${lines}</div>`+(entries.length!==list.length?note('Alguns registros antigos não puderam ser exibidos. Os dados originais foram mantidos.'):'');
}
  function showCCItem(account,item) {
  const data=ccItemData(account,item);
  modal(item.desc,hero('Saldo atual da caixinha',item.valor,account.nome)+`<div class="v2-actions">${btn('+ Adicionar valor','item-add',data,'primary')}${btn('− Retirar valor','item-withdraw',data,'secondary')}</div>${box('Extrato da caixinha',ccHistoryBody(item))}<div class="v2-actions">${btn('Editar caixinha','edit-item',data)}${btn('Excluir caixinha','delete-item',data,'danger')}</div>`);
}
  function ccMovementForm(data,type) {
  const {account,item}=accountItem(data);
  if(!account||!item)return;
  const balance=ccAmountCents(item.valor);
  if(balance===null){toast('Saldo inválido. Revise a caixinha antes de movimentar.');return;}
  const adding=type==='entrada',title=adding?'Adicionar valor':'Retirar valor';
  const body=hero('Saldo atual',item.valor,item.desc+' · '+account.nome)+`<form id="v2-cc-movement"><label class="fg">Valor (R$)<input name="amount" inputmode="decimal" type="text" autocomplete="off" maxlength="25" placeholder="0,00" required></label><label class="fg">Descrição (opcional)<input name="description" type="text" maxlength="160" placeholder="${adding?'Ex.: aporte mensal':'Ex.: pagamento de uma conta'}"></label><p id="v2-cc-movement-preview" class="mc-sub" aria-live="polite">Saldo após a movimentação: ${money(item.valor)}</p>${note('Esta movimentação altera o saldo registrado da caixinha e da conta. Não cria receita ou despesa e não movimenta dinheiro no banco.') }<div class="v2-actions"><button type="submit" class="btn btn-${adding?'primary':'danger'}">${title}</button>${btn('Cancelar','item-detail',ccItemData(account,item))}</div></form>`;
  modal(title,body,{kind:'cc-movement',accountId:account.id,itemId:item.id,type,balance,owner:owner()});
  setTimeout(()=>$('v2-cc-movement')?.elements.amount.focus(),25);
}
  function ccMovementPreview(form) {
  const ctx=dialogContext,target=$('v2-cc-movement-preview');
  if(!target||ctx?.kind!=='cc-movement')return;
  const amount=ccAmountCents(form.elements.amount.value);
  if(amount===null||amount===0){target.textContent='Informe um valor maior que zero.';return;}
  const next=ctx.balance+(ctx.type==='entrada'?amount:-amount);
  target.textContent=next<0?'Saldo insuficiente para esta retirada.':!Number.isSafeInteger(next)?'Valor acima do limite permitido.':'Saldo após a movimentação: '+money(next/100);
}
  function submitCCMovement(form) {
  const ctx=dialogContext;
  if(ctx?.kind!=='cc-movement'||ctx.owner!==owner())return;
  const {account,item}=accountItem({account:ctx.accountId,id:ctx.itemId});
  if(!account||!item){closeDialog();toast('Caixinha não encontrada.');return;}
  const current=ccAmountCents(item.valor);
  if(current!==ctx.balance){ccMovementForm({account:account.id,id:item.id},ctx.type);toast('O saldo mudou. Revise a movimentação antes de confirmar.');return;}
  const amount=ccAmountCents(form.elements.amount.value);
  if(amount===null||amount<=0){toast('Informe um valor válido, maior que zero e com até duas casas decimais.');form.elements.amount.focus();return;}
  if(ctx.type==='saida'&&amount>current){toast('Saldo insuficiente na caixinha.');form.elements.amount.focus();return;}
  if(!ccMoveItem(item,ctx.type,amount,form.elements.description.value)){toast('Não foi possível registrar a movimentação. Confira o valor.');return;}
  changed('Movimentação registrada. Confira o status da sincronização.');
  showCCItem(account,item);
}
  function accounts() {
    const list=S.ccContas||[],c=list.find(x=>String(x.id)===String(S.selCCConta))||list[0],total=list.reduce((a,x)=>a+ccAccountTotal(x),0),free=list.reduce((a,x)=>a+x.items.filter(i=>i.icon==='\ud83d\udcb0').reduce((b,i)=>b+num(i.valor),0),0);
    if(c)S.selCCConta=c.id;
    return hero('Saldo total nas contas',total,`${list.length} contas cadastradas`)+`<div class="v2-metrics">${metric('Saldo livre identificado',free)}${metric('Demais caixinhas',total-free)}</div><div class="v2-section"><h2>Minhas contas</h2>${btn('Nova conta','new-account','','primary')}</div><div class="v2-wallet">${list.map(x=>`<button type="button" class="v2-bank-card ${x===c?'selected':''}" style="--bank:${cardColors[x.color]||cardColors.blue}" data-action="select-account" data-id="${esc(x.id)}" aria-pressed="${x===c}"><span class="v2-bank-top">${icon('wallet')}<strong>${esc(x.nome)}</strong></span><small>${esc(x.banco||'Conta corrente')}</small><span class="v2-bank-value v2-value">${money(ccAccountTotal(x))}</span><small>${x.items.length} caixinhas na composi\u00e7\u00e3o</small></button>`).join('')}</div>`+(c?`<div class="v2-section"><h2>Caixinhas \u00b7 ${esc(c.nome)}</h2><div class="v2-actions">${btn('Nova caixinha','new-item','','primary')}${btn('Editar conta','edit-account',`data-id="${esc(c.id)}"`)}${btn('Excluir conta','delete-account',`data-id="${esc(c.id)}"`,'danger')}</div></div><div class="mc-grid">${c.items.map(i=>`<button class="mc-tile" type="button" data-action="item-detail" data-account="${esc(c.id)}" data-id="${esc(i.id)}" aria-haspopup="dialog"><span class="mc-circle">${icon(i.icon==='\ud83d\udcb0'?'wallet':'star')}</span><strong>${esc(i.desc)}</strong><span class="mc-money v2-value">${money(i.valor)}</span><small>Movimentar · Ver extrato</small></button>`).join('')}</div>${!c.items.length?empty('Adicione caixinhas para compor o saldo desta conta.'):''}`:'')+note('O saldo da conta \u00e9 a soma das caixinhas. "Saldo livre identificado" considera os itens com o \u00edcone original Saldo livre. N\u00e3o representa consulta ao banco.');
  }
  function incomeRows() {
    const d=S.months?.[ck()]||{},all=[...(num(d.salario)!==0?[{id:'salary',desc:'Sal\u00e1rio',valor:d.salario,type:'salary'}]:[]),...(d.outraRendas||[]).map(r=>({...r,type:'extra'}))];
    const filtered=all.filter(r=>(ui.filter==='all'||ui.filter===r.type)&&norm(r.desc).includes(norm(ui.query)));
    return `<div class="mc-controls"><input id="v2-income-query" data-search="income" type="search" aria-label="Pesquisar receita" placeholder="Buscar receita" value="${esc(ui.query)}"></div>${tabs([['all','Todas'],['salary','Sal\u00e1rio'],['extra','Ganhos extras']],ui.filter,'filter')}${filtered.map(r=>row(r.desc,r.type==='salary'?'Renda principal':'Ganho extra',r.valor,r.type==='salary'?'work':'income','income-detail',`data-id="${esc(r.id)}"`)).join('')||empty('Nenhuma receita encontrada.')}<div class="mc-row"><strong class="mc-grow">Total exibido</strong><span class="v2-value mc-positive">${money(filtered.reduce((a,r)=>a+num(r.valor),0))}</span></div>`;
  }
  function income() {return hero('Total das receitas do m\u00eas',totals().income,label(ck()))+`<div class="v2-actions v2-space">${btn(`${icon('plus')} Novo ganho`,'modal','data-id="m-renda"','primary')}${btn('Meu sal\u00e1rio','salary')}</div>`+box('Extrato de receitas',incomeRows());}
  function expenseRows() {
    const filtered=expenses().filter(d=>(ui.filter==='all'||ui.filter===d.type)&&norm(`${d.name} ${category(d.cat).nome} ${d.source}`).includes(norm(ui.query)));
    return `<div class="mc-controls"><input id="v2-expense-query" type="search" data-search="expense" aria-label="Pesquisar despesa" placeholder="Buscar despesa, categoria ou cart\u00e3o" value="${esc(ui.query)}"></div>${tabs([['all','Todas'],['card','Cart\u00f5es'],['recurring','Recorrentes'],['single','Avulsas']],ui.filter,'filter')}${filtered.map(d=>row(d.name,`${category(d.cat).nome} \u00b7 ${d.source} \u00b7 ${d.detail}`,d.value,category(d.cat).uiIcon,'expense-detail',`data-id="${esc(d.id)}" ${d.card!==undefined?`data-card="${esc(d.card)}"`:''}`)).join('')||empty('Nenhuma despesa encontrada.')}<div class="mc-row"><strong class="mc-grow">Total bruto exibido</strong><span class="v2-value">${money(filtered.reduce((a,d)=>a+d.value,0))}</span></div>${note('O extrato exibe compras antes dos abatimentos. O cabe\u00e7alho considera as faturas l\u00edquidas, sem duplicar os gastos.')}`;
  }
  function expensePage() {
    const t=totals(),list=expenses(),rec=list.filter(x=>x.type==='recurring').reduce((a,x)=>a+x.value,0),single=list.filter(x=>x.type==='single').reduce((a,x)=>a+x.value,0);
    return hero('Total l\u00edquido das despesas',t.expense,label(ck()))+`<div class="mc-grid v2-space">${[['Cart\u00f5es','card',t.cards,'navy'],['Recorrentes','recurring',rec,'blue'],['Avulsas','single',single,'']].map(([n,k,v,c])=>tile(n,k==='card'?'card':'out','filter',`data-value="${k}"`,money(v),c)).join('')}${tile('Nova despesa','plus','modal','data-id="m-od"','Adicionar lan\u00e7amento')}</div>${box('Distribui\u00e7\u00e3o das despesas',`<div class="v2-segments" role="img" aria-label="Distribui\u00e7\u00e3o por tipo"><span style="width:${t.expense?t.cards/t.expense*100:0}%;background:#102540"></span><span style="width:${t.expense?rec/t.expense*100:0}%;background:#527db6"></span><span style="width:${t.expense?single/t.expense*100:0}%;background:#a6bbd6"></span></div><p class="mc-sub">Cart\u00f5es \u00b7 Recorrentes \u00b7 Avulsas</p>`)}${box('Extrato de despesas',expenseRows())}`;
  }
  function overview() {
    const t=totals();
    let body;
    if(ui.tab==='receitas')body=box('Receitas',`<div class="v2-actions">${btn('Gerenciar receitas','go','data-value="receitas"','primary')}</div>`+row('Sal\u00e1rio','Renda principal',t.salary,'work')+row('Ganhos extras','Receitas adicionais',t.extras,'income'));
    else if(ui.tab==='despesas')body=box('Despesas',row('Cart\u00f5es','Faturas l\u00edquidas',t.cards,'card')+row('Outras despesas','Recorrentes e avulsas',t.others,'out')+btn('Gerenciar despesas','go','data-value="despesas"','primary'));
    else if(ui.tab==='categorias')body=box('Gastos por categoria',catRows([ck()]));
    else body=`<div class="mc-grid v2-space">${tile('Sal\u00e1rio','work','tab','data-value="receitas"',money(t.salary),'navy')}${tile('Ganhos extras','income','tab','data-value="receitas"',money(t.extras),'blue')}${tile('Cart\u00f5es','card','go','data-value="cartoes"',money(t.cards))}${tile('Outras despesas','out','go','data-value="despesas"',money(t.others))}</div>${box('Comprometimento da renda',`<div class="v2-section"><strong>${percent(t.ratio)}</strong><span class="v2-value">${money(t.expense)} de ${money(t.income)}</span></div><div class="mc-bar"><span style="width:${Math.max(0,Math.min(100,t.ratio||0))}%;background:${t.ratio>100?'var(--accent3)':'#234e94'}"></span></div><p class="mc-sub">${t.ratio===null?'Sem receitas cadastradas para calcular a propor\u00e7\u00e3o.':t.ratio>100?'As despesas cadastradas superam as receitas.':'Propor\u00e7\u00e3o das receitas comprometida com despesas cadastradas.'}</p>`)}${note('Resultado mensal n\u00e3o \u00e9 saldo banc\u00e1rio. Receitas e despesas n\u00e3o movimentam automaticamente a Conta Corrente.')}`;
    return hero('Resultado financeiro do m\u00eas',t.result,label(ck()))+tabs([['resumo','Resumo'],['receitas','Receitas'],['despesas','Despesas'],['categorias','Categorias']],ui.tab,'tab')+body;
  }
  function historyPage() {
    let keys;
    if(ui.historyTab==='now')keys=[current()];
    else if(ui.historyTab==='future')keys=range(shift(current(),1),shift(current(),12));
    else keys=range(ui.start,ui.end).filter(k=>k<current());
    const known=new Set(allMonthKeys());
    if(ui.historyTab!=='now')keys=keys.filter(k=>known.has(k)||expenses(k).length);
    const list=keys.map(k=>({k,...totals(k)}));
    const sum=list.reduce((a,t)=>a+(ui.historyTab==='future'?t.expense:t.result),0);
    return hero(ui.historyTab==='future'?'Compromissos futuros cadastrados':ui.historyTab==='now'?'Resultado do m\u00eas atual':'Resultado acumulado do per\u00edodo',sum,`${list.length} meses com registros`)+tabs([['past','Hist\u00f3rico'],['now','M\u00eas atual'],['future','Futuros']],ui.historyTab,'history-tab')+(ui.historyTab==='past'?`<div class="mc-controls"><label>De <input type="month" data-change="history-start" value="${ui.start}"></label><label>At\u00e9 <input type="month" data-change="history-end" value="${ui.end}"></label>${btn('6 meses','history-range','data-value="6"')}${btn('12 meses','history-range','data-value="12"')}</div>`:'')+(ui.start>ui.end&&ui.historyTab==='past'?note('O m\u00eas inicial deve ser anterior ou igual ao final.'):'')+`<div class="v2-month-grid">${[...list].reverse().map(t=>`<button class="mc-tile ${t.k===current()?'navy':''}" type="button" data-action="month-detail" data-value="${t.k}"><span class="v2-eyebrow">${ui.historyTab==='future'?'COMPROMISSOS CADASTRADOS':t.k===current()?'M\u00caS ATUAL':'RESULTADO MENSAL'}</span><strong>${esc(label(t.k))}</strong><span class="mc-money v2-value ${ui.historyTab!=='future'?(t.result<0?'mc-negative':'mc-positive'):''}">${money(ui.historyTab==='future'?t.expense:t.result)}</span><small>Receitas: ${money(t.income)}</small><small>Despesas: ${money(t.expense)}</small>${t.income===0?'<small>Sem receitas informadas</small>':''}</button>`).join('')}</div>`+(!list.length?empty('Nenhum registro no intervalo selecionado.'):'' )+note(ui.historyTab==='future'?'Proje\u00e7\u00e3o dos pr\u00f3ximos 12 meses com os compromissos conhecidos, n\u00e3o um resultado definitivo.':'O resultado acumulado n\u00e3o representa o saldo das contas. Intervalos personalizados: at\u00e9 120 meses.');
  }
  const analysisTypes=[['categories','Gastos por categoria','tag'],['evolution','Receitas e despesas','chart'],['results','Resultado mensal','chart'],['income','Origem da renda','income'],['cards','Cart\u00f5es','card'],['compare','Comparar meses','calendar'],['future','Compromissos futuros','calendar'],['accounts','Saldos atuais','wallet']];
  function bars(data) {
    const max=Math.max(1,...data.map(x=>Math.max(Math.abs(x.a),Math.abs(x.b||0))));
    return `<div class="v2-chart-bars">${data.map(x=>`<div class="v2-chart-column"><div class="v2-chart-pair"><span style="height:${Math.abs(x.a)/max*160}px;background:${x.a<0?'var(--accent3)':'#234e94'}" title="${esc(money(x.a))}"></span>${x.b!==undefined?`<span style="height:${Math.abs(x.b)/max*160}px;background:#93afcf" title="${esc(money(x.b))}"></span>`:''}</div><small>${esc(x.name)}</small></div>`).join('')}</div>`;
  }
  function donut(list) {
    const sum=list.reduce((a,x)=>a+x.value,0);if(sum<=0)return empty('Sem valores para compor o gr\u00e1fico.');
    let position=0;
    const colors=list.map((x,i)=>{const start=position;position+=x.value/sum*100;return `${palette[i%palette.length]} ${start}% ${position}%`;}).join(',');
    return `<div class="mc-donut" style="background:conic-gradient(${colors})" role="img" aria-label="Distribui\u00e7\u00e3o dos valores descritos abaixo"><div><small>Total</small><strong class="v2-value">${money(sum)}</strong></div></div>`+list.map((x,i)=>`<div class="mc-row"><span class="v2-dot" style="background:${palette[i%palette.length]}"></span><div class="mc-grow"><strong>${esc(x.name)}</strong><small>${percent(x.value/sum*100)}</small></div><span class="v2-value">${money(x.value)}</span></div>`).join('');
  }
  function analyses() {
    if(!ui.analysis)return `<p class="mc-sub">Entenda os seus registros, sem alterar os lan\u00e7amentos.</p><div class="mc-grid v2-space">${analysisTypes.map(([id,n,i])=>tile(n,i,'analysis',`data-value="${id}"`,'Abrir an\u00e1lise')).join('')}</div>${box('Destaque do m\u00eas',catRows([ck()]))}`;
    const name=analysisTypes.find(a=>a[0]===ui.analysis)?.[1]||'An\u00e1lise';
    const keys=range(ui.analysisStart,ui.analysisEnd),series=keys.map(k=>({k,...totals(k)})),sum=series.reduce((a,t)=>({income:a.income+t.income,expense:a.expense+t.expense}),{income:0,expense:0});
    let filters=ui.analysis==='accounts'?note('Saldos informados atualmente nas contas. N\u00e3o h\u00e1 hist\u00f3rico patrimonial armazenado.'):ui.analysis==='future'?note('Horizonte: pr\u00f3ximos seis meses. Apenas compromissos cadastrados.'):ui.analysis==='compare'?`<div class="mc-controls"><label>Base <input type="month" data-change="compare-base" value="${ui.base}"></label><label>Comparar <input type="month" data-change="compare-month" value="${ui.compare}"></label></div>`:`<div class="mc-controls"><label>De <input type="month" data-change="analysis-start" value="${ui.analysisStart}"></label><label>At\u00e9 <input type="month" data-change="analysis-end" value="${ui.analysisEnd}"></label>${btn('Este m\u00eas','analysis-range','data-value="1"')}${btn('6 meses','analysis-range','data-value="6"')}</div>`;
    let content='',insight='';
    if(ui.analysis==='categories') {
      const list=categoryTotals(keys);content=donut(list.map(c=>({name:c.nome,value:c.value})))+note('Gastos brutos, antes dos abatimentos.');
      insight=list.length?`${list[0].nome} concentra ${percent(list[0].value/list.reduce((a,c)=>a+c.value,0)*100)} dos gastos brutos deste per\u00edodo.`:'Adicione despesas para visualizar a distribui\u00e7\u00e3o.';
    } else if(ui.analysis==='income') {
      const salary=series.reduce((a,t)=>a+t.salary,0),extras=series.reduce((a,t)=>a+t.extras,0);content=donut([{name:'Sal\u00e1rio',value:salary},{name:'Ganhos extras',value:extras}]);insight=sum.income?`Os ganhos extras representam ${percent(extras/sum.income*100)} das receitas selecionadas.`:'N\u00e3o h\u00e1 receitas no per\u00edodo.';
    } else if(ui.analysis==='evolution'||ui.analysis==='results') {
      const data=series.slice(-24).map(t=>({name:t.k.slice(2),a:ui.analysis==='results'?t.result:t.income,...(ui.analysis==='results'?{}:{b:t.expense})}));
      if(ui.analysis==='results'&&data.length>1){const max=Math.max(1,...data.map(x=>Math.abs(x.a)));const points=data.map((x,i)=>`${30+i*540/(data.length-1)},${110-x.a/max*85}`).join(' ');content=`<svg class="mc-chart" viewBox="0 0 600 220" role="img" aria-label="Evolu\u00e7\u00e3o do resultado. Valores na lista abaixo."><path d="M30 110H570" stroke="var(--border)"/><polyline points="${points}" fill="none" stroke="var(--accent2)" stroke-width="3"/></svg>`;}else content=bars(data);
      content+=ui.analysis==='evolution'?'<p class="mc-sub">Azul escuro: receitas. Azul claro: despesas l\u00edquidas.</p>':'';
      content+=series.map(t=>row(label(t.k),ui.analysis==='results'?'Resultado mensal':`Receitas: ${money(t.income)} \u00b7 Despesas: ${money(t.expense)}`,t.result,'calendar','month-detail',`data-value="${t.k}"`)).join('');
      insight=`Resultado do intervalo: ${money(sum.income-sum.expense)}. O gr\u00e1fico mostra at\u00e9 os 24 meses finais; a lista e o total incluem todo o intervalo.`;
    } else if(ui.analysis==='cards') {
      const list=S.cartoes.map(c=>({name:c.nome,value:keys.reduce((a,k)=>{const[y,m]=k.split('-').map(Number);return a+valorDevidoMes(c,y,m-1);},0)}));content=donut(list);insight='As faturas consideram os abatimentos mensais. Limite do cart\u00e3o n\u00e3o \u00e9 renda.';
    } else if(ui.analysis==='compare') {
      const a=totals(ui.base),b=totals(ui.compare),delta=b.result-a.result;content=`<div class="mc-grid">${box(esc(label(ui.base)),metric('Receitas',a.income)+metric('Despesas',a.expense)+metric('Resultado',a.result))}${box(esc(label(ui.compare)),metric('Receitas',b.income)+metric('Despesas',b.expense)+metric('Resultado',b.result))}</div>`;
      insight=`Varia\u00e7\u00e3o do resultado: ${money(delta)}. ${a.income>0?`Varia\u00e7\u00e3o da renda: ${percent((b.income-a.income)/a.income*100)}.`:'Sem renda no per\u00edodo-base para calcular a varia\u00e7\u00e3o percentual.'}`;
    } else if(ui.analysis==='future') {
      const ts=range(shift(current(),1),shift(current(),6)).map(k=>({k,...totals(k)}));content=bars(ts.map(t=>({name:t.k.slice(2),a:t.expense})))+ts.map(t=>row(label(t.k),'Compromissos conhecidos',t.expense,'calendar','month-detail',`data-value="${t.k}"`)).join('');insight=`Compromissos cadastrados nos pr\u00f3ximos seis meses: ${money(ts.reduce((a,t)=>a+t.expense,0))}. N\u00e3o s\u00e3o pagamentos confirmados.`;
    } else if(ui.analysis==='accounts') {content=donut((S.ccContas||[]).map(c=>({name:c.nome,value:ccAccountTotal(c)})));insight='Distribui\u00e7\u00e3o dos saldos informados, n\u00e3o do patrim\u00f4nio l\u00edquido completo.';}
    if(!keys.length&&!['accounts','future','compare'].includes(ui.analysis))content=empty('Selecione um intervalo v\u00e1lido de at\u00e9 120 meses.');
    return `<div class="v2-section"><h2>${esc(name)}</h2>${btn('Todas as an\u00e1lises','analysis','data-value=""')}</div>${filters}${box('',content)}${box('Observa\u00e7\u00e3o autom\u00e1tica',`<p class="v2-readable">${esc(insight)}</p><small class="mc-sub">Calculada a partir dos registros selecionados.</small>`)}`;
  }
  function categoryPage() {
    const list=categories().filter(c=>norm(c.nome).includes(norm(ui.query))).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
    return `<div class="v2-section"><p class="mc-sub">Organize seus lan\u00e7amentos do seu jeito.</p>${btn('Nova categoria','category-form','','primary')}</div><div class="mc-controls"><input id="v2-category-query" type="search" data-search="category" placeholder="Buscar categoria" aria-label="Pesquisar categoria" value="${esc(ui.query)}"></div><div class="v2-category-grid">${list.map(c=>`<button type="button" class="mc-tile v2-category-tile" data-action="category-form" data-id="${esc(c.id)}"><span class="mc-circle" style="background:${c.color}">${icon(c.uiIcon)}</span><strong>${esc(c.nome)}</strong></button>`).join('')}</div>${!list.length?empty('Nenhuma categoria encontrada.'):''}`;
  }
  const statusLabel = () => !CLOUD.isConfigured()?'Entre na sua conta':CLOUD.conflict?'Conflito: revis\u00e3o necess\u00e1ria':CLOUD.syncing?'Sincronizando':ui.dirty?'Altera\u00e7\u00f5es pendentes':ui.status==='ok'?'Sincronizado':ui.status==='error'?'Falha na sincroniza\u00e7\u00e3o':'Aguardando verifica\u00e7\u00e3o';
  const lastSync = () => CLOUD.updatedAt?new Date(CLOUD.updatedAt).toLocaleString('pt-BR'):'Ainda n\u00e3o informada pelo servidor';
  function activity() { return ui.events.length?ui.events.slice(0,ui.route==='activity'?50:4).map(e=>`<div class="mc-row"><span class="v2-row-icon">${icon(e.icon)}</span><div class="mc-grow"><strong>${esc(e.text)}</strong><small>${new Date(e.time).toLocaleString('pt-BR')}</small></div></div>`).join(''):empty('Nenhuma opera\u00e7\u00e3o observada nesta sess\u00e3o.'); }
  function cloudPage() {
    if(ui.route==='activity')return box('Atividades observadas',activity())+note('Este registro existe apenas nesta sess\u00e3o. N\u00e3o \u00e9 um hist\u00f3rico de auditoria do servidor.');
    if(ui.route==='telegram')return box('Telegram multiusu\u00e1rio',`${icon('send')}<h2>Integra\u00e7\u00e3o n\u00e3o configurada nesta vers\u00e3o</h2><p class="v2-readable">O reposit\u00f3rio atual n\u00e3o fornece os endpoints de vincula\u00e7\u00e3o e desvincula\u00e7\u00e3o. Esta tela n\u00e3o gera c\u00f3digos fict\u00edcios nem solicita o token do bot.</p>${note('A ativa\u00e7\u00e3o depende de valida\u00e7\u00e3o no servidor, identifica\u00e7\u00e3o por usu\u00e1rio, isolamento das contas e prote\u00e7\u00e3o contra mensagens duplicadas.')}`);
    if(ui.route==='voz')return box('Registre uma despesa falando',`<div class="v2-voice-circle">${icon('voice')}</div><h2>Fale. Revise. Confirme.</h2><p class="v2-readable">Exemplo: \u201cGastei 85 reais no supermercado\u201d. O reconhecimento existente preenche o formul\u00e1rio; nada \u00e9 salvo antes da sua confirma\u00e7\u00e3o.</p>${btn('Abrir comando de voz','voice','','primary')}${note(window.SpeechRecognition||window.webkitSpeechRecognition?'O navegador pode processar o \u00e1udio em um servi\u00e7o externo. A permiss\u00e3o do microfone ser\u00e1 solicitada somente ao iniciar a grava\u00e7\u00e3o.':'Reconhecimento de \u00e1udio indispon\u00edvel neste navegador. A entrada de texto continua dispon\u00edvel.')}`);
    if(ui.route==='backup')return box('C\u00f3pias de seguran\u00e7a',`<div class="mc-grid">${tile('Exportar meus dados','backup','export','','Arquivo JSON, sem senhas ou tokens','navy')}${tile('Restaurar backup','backup','restore','','Validar e confirmar o arquivo')}</div>${note('A importa\u00e7\u00e3o original substitui os dados da conta MCloud conectada ap\u00f3s sua confirma\u00e7\u00e3o. Exporte uma c\u00f3pia antes de continuar.')}<p class="v2-readable">O backup \u00e9 independente da sincroniza\u00e7\u00e3o. Guarde os arquivos financeiros em local privado.</p>`);
    if(ui.route==='sync')return `<div class="mc-hero"><small>mcloud.</small><strong>${esc(statusLabel())}</strong><p class="v2-hero-sub">\u00daltima vers\u00e3o informada: ${esc(lastSync())}</p></div>${box('Gerenciar dados',`<p class="v2-readable">${ui.dirty?'Existem altera\u00e7\u00f5es em mem\u00f3ria ainda n\u00e3o confirmadas pelo servidor.':'Os dados s\u00e3o associados \u00e0 conta autenticada.'}</p><div class="v2-actions">${btn('Sincronizar agora','sync','','primary')}${btn('Receber da nuvem','pull')}${btn('Exportar backup','export')}${btn('Op\u00e7\u00f5es avan\u00e7adas','legacy-cloud')}</div>${CLOUD.conflict?note('O envio autom\u00e1tico est\u00e1 bloqueado por conflito. Exporte seus dados antes de escolher qual vers\u00e3o manter nas op\u00e7\u00f5es avan\u00e7adas. N\u00e3o h\u00e1 concilia\u00e7\u00e3o autom\u00e1tica nesta etapa.'):''}`)}`;
    return `<div class="mc-hero v2-cloud-hero">${icon('cloud')}<strong>mcloud.</strong><p>${esc(CLOUD.isConfigured()?'Conta autenticada':'Conta desconectada')}</p><span class="v2-status">${esc(statusLabel())}</span></div><div class="mc-grid v2-space">${tile('MCloud','cloud','go','data-value="sync"',statusLabel(),'navy')}${tile('Telegram','send','go','data-value="telegram"','Servidor pendente de integra\u00e7\u00e3o','blue')}${tile('Comandos de voz','voice','go','data-value="voz"',window.SpeechRecognition||window.webkitSpeechRecognition?'Dispon\u00edvel conforme permiss\u00e3o':'Entrada por texto dispon\u00edvel')}${tile('Backup','backup','go','data-value="backup"','Exportar e restaurar')}</div>${box('Atividade recente',activity()+btn('Ver atividades desta sess\u00e3o','go','data-value="activity"'))}`;
  }
  function profile() {
    const name=prefs().displayName||CLOUD.user?.name||'Usu\u00e1rio',initials=name.trim().split(/\s+/).slice(0,2).map(n=>n[0]||'').join('').toUpperCase();
    if(ui.route==='preferences')return box('Apar\u00eancia e privacidade',`<form id="v2-preferences"><label class="fg">Tema<select name="theme">${[['light','Claro'],['dark','Escuro'],['auto','Acompanhar dispositivo']].map(([v,n])=>`<option value="${v}" ${(prefs().theme||'light')===v?'selected':''}>${n}</option>`).join('')}</select></label><label class="v2-check"><input name="hide" type="checkbox" ${prefs().hideValues?'checked':''}> Ocultar valores nos resumos</label><label class="fg">Nome de exibi\u00e7\u00e3o<input name="name" maxlength="100" value="${esc(name)}" required></label><p class="mc-sub">O nome de exibi\u00e7\u00e3o \u00e9 uma prefer\u00eancia do MCONTROLE, n\u00e3o altera o e-mail de autentica\u00e7\u00e3o.</p><button class="btn btn-primary" type="submit">Salvar prefer\u00eancias</button></form>`);
    if(ui.route==='security')return box('Prote\u00e7\u00e3o da conta',`${btn('Alterar senha','password','','primary')}<p class="v2-readable">A altera\u00e7\u00e3o utiliza a autentica\u00e7\u00e3o existente do MCloud.</p><h3>Expans\u00f5es planejadas</h3><p class="mc-sub">Autentica\u00e7\u00e3o em duas etapas e gerenciamento remoto de dispositivos n\u00e3o est\u00e3o dispon\u00edveis.</p><h3>Chaves de acesso (biometria)</h3><div data-mc-passkeys-panel class="v2-readable">Chaves de acesso ainda n\u00e3o ativadas neste MCloud ou navegador.</div>${btn('Sair da conta','logout','','danger')}`);
    return `<section class="mc-box v2-profile"><div class="v2-avatar">${esc(initials)}</div><h2>${esc(name)}</h2><p class="mc-sub">${esc(CLOUD.user?.email||'')}</p><span class="v2-status">${esc(statusLabel())}</span></section>${box('Minha conta',shortcuts([['Prefer\u00eancias','gear','preferences'],['Seguran\u00e7a','lock','security'],['MCloud','cloud','cloud'],['Meus dados','backup','backup']]))}${box('Aplicativo para celular',`<p class="mc-sub">Instale gratuitamente na tela inicial. Use a mesma conta MCloud.</p><button type="button" class="btn btn-secondary" data-mc-install>Instalar aplicativo</button>`)}${box('Acesso',`<p class="mc-sub">Ao sair, os dados em mem\u00f3ria s\u00e3o descartados. Altera\u00e7\u00f5es pendentes devem ser sincronizadas ou exportadas antes.</p>${btn('Sair da minha conta','logout','','danger')}`)}`;
  }
  const root=document.createElement('main');root.id='v2-content';root.tabIndex=-1;document.body.insertBefore(root,$('mc-home'));
  const dialog=document.createElement('div');dialog.id='v2-dialog';dialog.className='mo';dialog.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-labelledby="v2-dialog-title" tabindex="-1"></div>';document.body.appendChild(dialog);
  let dialogContext=null;
  const initialState=()=>({cartoes:[],months:{},outrasDespesas:[],ccItems:[],ccContas:[],categorias:[],selCartao:null,selCCConta:null,cy:new Date().getFullYear(),cm:new Date().getMonth(),ncColor:'green',ecColor:'green',antParSels:[]});
  function modal(title,body,context=null) {
    dialogContext=context;ui.focus=document.activeElement;
    dialog.firstElementChild.innerHTML=`<div class="v2-section"><h2 id="v2-dialog-title" class="m-title">${esc(title)}</h2>${btn('\u00d7','close-dialog','aria-label="Fechar"')}</div>${body}`;
    dialog.classList.add('open');setTimeout(()=>dialog.querySelector('input,select,textarea,button')?.focus(),0);
  }
  function closeDialog(){dialog.classList.remove('open');dialogContext=null;if(ui.focus?.isConnected)ui.focus.focus();}
  function record(text,ico='cloud'){if(!CLOUD.isConfigured())return;ui.events.unshift({text,icon:ico,time:Date.now()});ui.events=ui.events.slice(0,50);scheduleRender();}
  function categoryForm(id) {
    const c=categories().find(x=>String(x.id)===String(id));
    modal(c?'Editar categoria':'Nova categoria',`<form id="v2-category-form"><label class="fg">Nome<input name="name" maxlength="60" required value="${esc(c?.nome||'')}"></label><label class="fg">\u00cdcone<select name="icon">${Object.keys(icons).map(k=>`<option value="${k}" ${k===(c?.uiIcon||'tag')?'selected':''}>${esc(({food:'Alimenta\u00e7\u00e3o',home:'Moradia',car:'Transporte',heart:'Sa\u00fade',book:'Educa\u00e7\u00e3o',work:'Trabalho',gift:'Presente',phone:'Tecnologia',leaf:'Natureza',tag:'Etiqueta',wallet:'Carteira',music:'M\u00fasica'})[k]||k)}</option>`).join('')}</select></label><fieldset class="v2-color-options"><legend>Cor</legend>${palette.map((color,i)=>`<label style="--swatch:${color}"><input type="radio" name="color" value="${color}" ${(c?.color||palette[0])===color?'checked':''}><span class="v2-sr">Cor ${i+1}</span></label>`).join('')}</fieldset><div id="v2-category-preview" class="v2-category-preview"></div><p class="mc-sub">A apar\u00eancia muda sem alterar valores, datas, parcelas ou recorr\u00eancias.</p><div class="v2-actions"><button type="submit" class="btn btn-primary">Salvar categoria</button>${c&&c.id!=='b-outros'?btn('Excluir com seguran\u00e7a','category-delete',`data-id="${esc(c.id)}"`,'danger'):''}</div></form>`,{kind:'category',id:c?.id});
    previewCategory();
  }
  function previewCategory(){const f=$('v2-category-form');if(!f)return;const d=new FormData(f);$('v2-category-preview').innerHTML=`<span class="mc-circle" style="background:${palette.includes(d.get('color'))?d.get('color'):palette[0]}">${icon(d.get('icon'))}</span><strong>${esc(d.get('name')||'Sua categoria')}</strong>`;}
  function categoryDelete(id) {
    const c=categories().find(x=>x.id===id);if(!c||id==='b-outros')return;
    const records=[...S.outrasDespesas,...S.cartoes.flatMap(x=>x.despesas||[])];
    const ambiguous=categories().filter(x=>x.emoji===c.emoji).length>1;
    if(ambiguous&&records.some(d=>d.cat===c.emoji))return modal('Reclassifica\u00e7\u00e3o necess\u00e1ria',note('Esta categoria compartilha o identificador antigo com outra categoria. Reclassifique os lan\u00e7amentos antigos individualmente antes de exclu\u00ed-la. Nenhum registro foi modificado.'));
    const count=records.filter(d=>d.cat===id||d.cat===c.emoji).length;
    modal('Excluir categoria com seguran\u00e7a',`<p class="v2-readable">${esc(c.nome)} possui ${count} registros vinculados, considerando todos os meses.</p><form id="v2-category-delete"><label class="fg">Transferir lan\u00e7amentos para<select name="target" required>${categories().filter(x=>x.id!==id).map(x=>`<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select></label>${note('Apenas a classifica\u00e7\u00e3o ser\u00e1 alterada. Valores, parcelas, recorr\u00eancias e abatimentos ser\u00e3o preservados.')}<button type="submit" class="btn btn-danger">Reclassificar e excluir</button></form>`,{kind:'delete-category',id});
  }
  function expenseDetail(id,cid) {
    const c=cid!==undefined?S.cartoes.find(x=>String(x.id)===String(cid)):null,d=c?(c.despesas||[]).find(x=>String(x.id)===String(id)):S.outrasDespesas.find(x=>String(x.id)===String(id));if(!d)return;
    const value=c?getDespExibicao(d,S.cy,S.cm).valor:dValMesOD(d,S.cy,S.cm);
    modal(d.desc,`${hero(c?'Compra no cart\u00e3o':'Despesa do m\u00eas',value,label(ck()))}<p class="v2-readable">${esc(category(d.cat).nome)} \u00b7 ${esc(c?c.nome:d.repeticoes===-1?'Recorrente':d.repeticoes>1?`${d.repeticoes} meses`:'Avulsa')}</p><div class="v2-actions">${btn('Editar','edit-expense',`data-id="${esc(d.id)}" ${c?`data-card="${esc(c.id)}"`:''}`,'primary')}${c&&d.parcelas>1?btn('Antecipar parcelas','anticipate',`data-id="${esc(d.id)}" data-card="${esc(c.id)}"`):''}${btn(c?'Excluir compra':'Excluir neste m\u00eas','delete-expense',`data-id="${esc(d.id)}" ${c?`data-card="${esc(c.id)}"`:''}`,'danger')}${!c&&d.repeticoes!==1?btn('Excluir de todos os meses','delete-recurring',`data-id="${esc(d.id)}"`,'danger'):''}</div>`);
  }
  function incomeDetail(id) {
    if(id==='salary'){salaryForm();return;}
    const r=(S.months?.[ck()]?.outraRendas||[]).find(x=>String(x.id)===String(id));if(!r)return;
    modal('Editar ganho extra',`<form id="v2-income-form"><label class="fg">Descri\u00e7\u00e3o<input name="description" maxlength="160" value="${esc(r.desc)}" required></label><label class="fg">Valor (R$)<input name="amount" type="number" min="0.01" step="0.01" value="${num(r.valor)}" required></label><p class="mc-sub">${esc(label(ck()))}. O valor ser\u00e1 substitu\u00eddo, n\u00e3o duplicado.</p><div class="v2-actions"><button type="submit" class="btn btn-primary">Salvar altera\u00e7\u00f5es</button>${btn('Excluir ganho','delete-income',`data-id="${esc(r.id)}"`,'danger')}</div></form>`,{kind:'income',id:r.id,month:ck()});
  }
  function salaryForm() {
    modal('Meu sal\u00e1rio',`<form id="v2-salary-form"><p class="mc-sub">${esc(label(ck()))}</p><label class="fg">Sal\u00e1rio l\u00edquido (R$)<input name="amount" type="number" min="0" step="0.01" value="${num(S.months?.[ck()]?.salario)}" required></label>${note('Atualiza somente o sal\u00e1rio deste m\u00eas, preservando os ganhos extras. Para remover o sal\u00e1rio, informe zero.')}<button type="submit" class="btn btn-primary">Salvar sal\u00e1rio</button></form>`,{kind:'salary',month:ck()});
  }
  function monthDetail(k) {const t=totals(k),future=k>current();modal(label(k),hero(future?'Compromissos cadastrados':'Resultado financeiro',future?t.expense:t.result)+`<div class="v2-metrics">${metric('Receitas',t.income)}${metric('Despesas l\u00edquidas',t.expense)}</div>`+row('Sal\u00e1rio','Renda principal',t.salary,'work')+row('Ganhos extras','Renda adicional',t.extras,'income')+row('Cart\u00f5es','Faturas ap\u00f3s abatimentos',t.cards,'card')+row('Outras despesas','Recorrentes e avulsas',t.others,'out')+(future?note('Compromissos conhecidos. Aus\u00eancia de receitas cadastradas n\u00e3o significa preju\u00edzo realizado.'):'')+btn('Abrir Panorama deste m\u00eas','open-month',`data-value="${k}"`,'primary'));}
  function launch() {modal('Novo lan\u00e7amento',`<div class="mc-grid">${tile('Despesa','out','modal','data-id="m-od"')}${tile('Compra no cart\u00e3o','card','choose-card')}${tile('Ganho extra','income','modal','data-id="m-renda"')}${tile('Por voz','voice','voice')}</div>`);}
  function openLegacy(id) {
    if(!CLOUD.isConfigured()){updateAuthGate();return;}
    closeDialog();populateCatSelects();
    const ns={'m-od':'od','m-nd':'nd'}[id];if(ns){$(ns+'-mes').value=ck();$(ns+'-desc').value='';$(ns+'-val').value='';$(ns+'-repete').value='0';toggleRepeat(ns);}
    if(id==='m-renda'){$('renda-desc').value='';$('renda-val').value='';$('m-renda-sub').textContent='M\u00eas: '+label(ck());}
    openModal(id);
  }
  function applyTheme() {
    const p=prefs(),theme=p.theme||'light';document.documentElement.dataset.mcTheme=theme==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):theme;
    document.body.classList.toggle('v2-hide-values',!!p.hideValues);
  }
  function refreshHeader() {
    const name=prefs().displayName||CLOUD.user?.name||'Usu\u00e1rio',initials=name.trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase();
    $('mc-header').innerHTML=`<button id="mc-brand" data-action="go" data-value="home" aria-label="P\u00e1gina inicial">mcontrole.</button><span id="mc-section">${esc(titles[ui.route]||titles.analises)}</span><button type="button" data-action="toggle-values" aria-label="${prefs().hideValues?'Mostrar':'Ocultar'} valores">${icon('eye')}</button><button type="button" class="mc-avatar" data-action="go" data-value="perfil" aria-label="Meu perfil">${esc(initials)}</button>`;
    $('mc-bottom').innerHTML=[['home','home','In\u00edcio'],['cartoes','card','Cart\u00f5es'],['launch','plus','Novo'],['cc','wallet','Contas'],['perfil','user','Perfil']].map(([id,i,n])=>`<button type="button" data-action="${id==='launch'?'launch':'go'}" data-value="${id}" ${ui.route===id?'aria-current="page"':''}><span class="${id==='launch'?'mc-new':''}">${icon(i)}</span><span>${n}</span></button>`).join('');
  }
  function render(force=false) {
    ui.renderQueued=false;applyTheme();refreshHeader();
    if(!CLOUD.isConfigured()){root.innerHTML='';$('auth-gate').style.display='flex';return;}
    $('auth-gate').style.display='none';
    if(!ui.owner&&owner())ui.owner=owner();
    const active=document.activeElement,form=active?.closest('form');
    if(!force&&form&&root.contains(form))return;
    const focusId=root.contains(active)?active.id:null,pos=focusId&&active.selectionStart;
    const financial=['cartoes','cc','panorama','despesas','receitas'].includes(ui.route);
    let body=ui.route==='home'?home():ui.route==='cartoes'?cards():ui.route==='cc'?accounts():ui.route==='panorama'?overview():ui.route==='despesas'?expensePage():ui.route==='receitas'?income():ui.route==='historico'?historyPage():ui.route==='analises'?analyses():ui.route==='categorias'?categoryPage():['perfil','preferences','security'].includes(ui.route)?profile():cloudPage();
    root.innerHTML=(ui.route==='home'?'':`<div class="v2-page-heading"><div><button class="v2-back" type="button" data-action="go" data-value="${['sync','telegram','voz','backup','activity'].includes(ui.route)?'cloud':['preferences','security'].includes(ui.route)?'perfil':'home'}">${icon('arrow')} Voltar</button><h1 class="mc-heading">${esc(titles[ui.route])}</h1></div>${financial&&ui.route!=='cc'?monthSelector():''}</div>`)+body;
    if(focusId&&$(focusId)){$(focusId).focus({preventScroll:true});try{if(pos!==null)$(focusId).setSelectionRange(pos,pos);}catch(e){/* number inputs do not support selections */}}
  }
  function scheduleRender(){if(ui.renderQueued)return;ui.renderQueued=true;queueMicrotask(()=>render());}
  function go(route,push=true) {
    if(!titles[route])route='home';
    if(!CLOUD.isConfigured()){$('auth-gate').style.display='flex';return;}
    ui.route=route;ui.query='';ui.filter='all';ui.tab='resumo';ui.analysis=null;closeDialog();
    document.querySelectorAll('.module').forEach(m=>m.classList.remove('active'));
    if(push&&location.hash!==`#/${route}`)history.pushState(null,'',`#/${route}`);
    render(true);window.scrollTo({top:0});root.focus({preventScroll:true});
  }
  window.mcGo=go;
  function authenticated(){if(CLOUD.isConfigured())return true;updateAuthGate();return false;}
  function changed(message){save();renderAll();renderCC();scheduleRender();if(message)toast(message);}
  function findCard(id){return S.cartoes.find(c=>String(c.id)===String(id));}
  function logoutDialog() {
    const pending=ui.dirty||CLOUD.syncing||CLOUD.conflict;
    modal('Sair da conta',`<p class="v2-readable">${pending?'H\u00e1 dados pendentes, em envio ou em conflito. Sincronize ou exporte uma c\u00f3pia antes de sair.':'Os dados desta sess\u00e3o ser\u00e3o removidos da mem\u00f3ria deste navegador.'}</p><div class="v2-actions">${pending?btn('Sincronizar','sync','','primary')+btn('Exportar backup','export'):''}${btn(pending?'Sair e descartar pendentes':'Confirmar sa\u00edda','logout-confirm','','danger')}${btn('Cancelar','close-dialog')}</div>`);
  }
  const actionHandlers={
    go:d=>go(d.value),launch, 'close-dialog':closeDialog,
    month:d=>{const k=shift(ck(),num(d.step));setMonth(k);},
    modal:d=>openLegacy(d.id),salary:salaryForm,filter:d=>{ui.filter=d.value;render();},tab:d=>{ui.tab=d.value;render();},
    'card-categories':showCardCategories,
    'select-card':d=>{const c=findCard(d.id);if(c){S.selCartao=c.id;render();}},
    'select-account':d=>{const c=S.ccContas.find(c=>String(c.id)===String(d.id));if(c){S.selCCConta=c.id;render();}},
    'card-buy':d=>{const c=findCard(d.id);if(c){S.selCartao=c.id;openLegacy('m-nd');}},
    'choose-card':()=>{if(!S.cartoes.length){closeDialog();go('cartoes');toast('Cadastre um cart\u00e3o primeiro.');return;}modal('Em qual cart\u00e3o?',`<div class="mc-grid">${S.cartoes.map(c=>tile(c.nome,'card','card-buy',`data-id="${esc(c.id)}"`)).join('')}</div>`);},
    'edit-card':()=>openEditCartao(),
    'delete-card':d=>{const c=findCard(d.id);if(c){deleteCartao(c.id);scheduleRender();}},
    abatement:d=>{const c=findCard(d.card);if(c){const a=abatimentosMes(c).find(a=>String(a.id)===String(d.id));openAbatimento(c.id,a?a.id:null);}},
    'delete-abatement':d=>{const c=findCard(d.card),a=c&&abatimentosMes(c).find(x=>String(x.id)===String(d.id));if(a)removerAbatimento(c.id,a.id);},
    'expense-detail':d=>expenseDetail(d.id,d.card),
    'edit-expense':d=>{closeDialog();if(d.card!==undefined){const c=findCard(d.card),x=c?.despesas.find(x=>String(x.id)===String(d.id));if(x){S.selCartao=c.id;openEditDesp(c.id,x.id);}}else{const x=S.outrasDespesas.find(x=>String(x.id)===String(d.id));if(x)openEditOD(x.id);}},
    anticipate:d=>{const c=findCard(d.card),x=c?.despesas.find(x=>String(x.id)===String(d.id));if(x){closeDialog();S.selCartao=c.id;openAntecipar(c.id,x.id);}},
    'delete-expense':d=>{closeDialog();if(d.card!==undefined){const c=findCard(d.card),x=c?.despesas.find(x=>String(x.id)===String(d.id));if(x)delDesp(c.id,x.id);}else{const x=S.outrasDespesas.find(x=>String(x.id)===String(d.id));if(x)delOD(x.id);}},
    'delete-recurring':d=>{const x=S.outrasDespesas.find(x=>String(x.id)===String(d.id));if(x){closeDialog();delODAll(x.id);}},
    'income-detail':d=>incomeDetail(d.id),
    'delete-income':d=>{const r=(S.months?.[ck()]?.outraRendas||[]).find(x=>String(x.id)===String(d.id));if(r&&confirm(`Excluir ${r.desc}? O total de receitas passar\u00e1 para ${fmt(totals().income-num(r.valor))}.`)){closeDialog();delRenda(r.id);scheduleRender();}},
    'new-account':()=>openNewCCAccount(),
    'edit-account':d=>{const c=S.ccContas.find(x=>String(x.id)===String(d.id));if(c)openEditCCAccount(c.id);},
    'delete-account':d=>{const c=S.ccContas.find(x=>String(x.id)===String(d.id));if(c)delCCAccount(c.id);},
    'new-item':()=>openCCItemModal(),
    'item-detail':d=>{const {account,item}=accountItem(d);if(item)showCCItem(account,item);},
    'item-add':d=>ccMovementForm(d,'entrada'),
    'item-withdraw':d=>ccMovementForm(d,'saida'),
    'edit-item':d=>{const {account,item}=accountItem(d);if(item){S.selCCConta=account.id;closeDialog();openEditCCItem(item.id);}},
    'delete-item':d=>{const {account,item}=accountItem(d);if(item&&confirm(`Excluir a caixinha ${item.desc} e todo seu extrato? O saldo da conta passará para ${money(ccAccountTotal(account)-num(item.valor))}.`)){S.selCCConta=account.id;closeDialog();delCCItem(item.id);}},
    'history-tab':d=>{ui.historyTab=d.value;render();},'history-range':d=>{ui.start=shift(current(),-num(d.value));ui.end=shift(current(),-1);render();},
    'month-detail':d=>{if(validMonth(d.value))monthDetail(d.value);},'open-month':d=>{if(validMonth(d.value)){setMonth(d.value);go('panorama');}},
    analysis:d=>{ui.analysis=d.value||null;render();},'analysis-range':d=>{ui.analysisEnd=ck();ui.analysisStart=shift(ck(),1-num(d.value));render();},
    'category-form':d=>categoryForm(d.id),'category-delete':d=>categoryDelete(d.id),
    voice:()=>{closeDialog();$('voice-launch')?.click();},
    export:()=>{exportFinanceFlowData();record('Exporta\u00e7\u00e3o de backup solicitada','backup');},
    restore:()=>{if(ui.dirty||CLOUD.syncing||CLOUD.conflict){toast('Sincronize ou exporte os dados pendentes antes de restaurar.');go('sync');return;}openModal('m-backup');},
    sync:async()=>{if(CLOUD.conflict){go('sync');toast('Resolva o conflito nas op\u00e7\u00f5es avan\u00e7adas.');return;}await manualSync();scheduleRender();},
    pull:async()=>{if(ui.dirty||CLOUD.syncing){toast('Existem dados pendentes. Exporte ou sincronize antes de receber da nuvem.');return;}await pullFromCloud();scheduleRender();},
    'legacy-cloud':()=>openCloudModal(),
    password:async()=>{await openAccountModal();toggleAccountPassword(true);},
    'toggle-values':()=>{S.uiV2={...prefs(),hideValues:!prefs().hideValues};changed();},
    logout:logoutDialog,
    'logout-confirm':async()=>{if(CLOUD.syncing){toast('Uma sincroniza\u00e7\u00e3o est\u00e1 em andamento.');return;}if((ui.dirty||CLOUD.conflict)&&!confirm('Descartar altera\u00e7\u00f5es locais ainda n\u00e3o confirmadas na nuvem? Esta a\u00e7\u00e3o n\u00e3o pode ser desfeita.'))return;clearTimeout(CLOUD.syncTimer);await CLOUD.logout();location.reload();}
  };
  function setMonth(k){if(!validMonth(k))return;const[y,m]=k.split('-').map(Number);S.cy=y;S.cm=m-1;updateMB();render();}
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b||b.disabled||!actionHandlers[b.dataset.action])return;e.preventDefault();if(!authenticated())return;try{await actionHandlers[b.dataset.action](b.dataset);}catch(err){console.error('MCONTROLE UI:',err);toast('N\u00e3o foi poss\u00edvel concluir a opera\u00e7\u00e3o. Seus dados n\u00e3o foram descartados.');}});
  document.addEventListener('input',e=>{if(e.target.matches('[data-search]')){ui.query=e.target.value;render();}if(e.target.closest('#v2-category-form'))previewCategory();const movement=e.target.closest('#v2-cc-movement');if(movement)ccMovementPreview(movement);});
  document.addEventListener('change',e=>{const key=e.target.dataset.change,v=e.target.value;if(!key)return;if(key==='card-category-scope'){if(authenticated()&&dialog.classList.contains('open')&&(v===''||findCard(v))){const result=$('v2-card-category-results');if(result)result.innerHTML=cardCategoryBody(v);}return;}if(!validMonth(v))return;if(key==='month'){setMonth(v);return;}const map={'history-start':'start','history-end':'end','analysis-start':'analysisStart','analysis-end':'analysisEnd','compare-base':'base','compare-month':'compare'};if(map[key]){ui[map[key]]=v;render();}});
  document.addEventListener('submit',e=>{
    if(e.target.id==='v2-cc-movement'){e.preventDefault();if(authenticated()&&e.target.reportValidity())submitCCMovement(e.target);return;}
    if(!['v2-income-form','v2-salary-form','v2-category-form','v2-category-delete','v2-preferences'].includes(e.target.id))return;e.preventDefault();if(!authenticated()||!e.target.reportValidity())return;
    const data=new FormData(e.target),ctx=dialogContext;
    if(e.target.id==='v2-income-form'){const r=S.months?.[ctx.month]?.outraRendas?.find(r=>r.id===ctx.id),value=Number(data.get('amount')),desc=String(data.get('description')).trim();if(!r||!desc||!Number.isFinite(value)||value<=0)return;r.desc=desc;r.valor=value;}
    if(e.target.id==='v2-salary-form'){const value=Number(data.get('amount'));if(!Number.isFinite(value)||value<0)return;if(value===0&&!confirm('Zerar o sal\u00e1rio deste m\u00eas, preservando os ganhos extras?'))return;const[y,m]=ctx.month.split('-').map(Number);mdata(y,m-1).salario=value;}
    if(e.target.id==='v2-preferences'){const theme=data.get('theme'),name=String(data.get('name')||'').trim();if(!name||!['light','dark','auto'].includes(theme))return;S.uiV2={...prefs(),theme,displayName:name,hideValues:data.get('hide')==='on'};}
    if(e.target.id==='v2-category-form'){
      const name=String(data.get('name')||'').trim(),color=data.get('color'),uiIcon=data.get('icon');if(!name||!palette.includes(color)||!icons[uiIcon])return;
      if(categories().some(c=>c.id!==ctx.id&&norm(c.nome)===norm(name))){toast('J\u00e1 existe uma categoria com esse nome.');return;}
      const id=ctx.id||`c-${crypto.randomUUID?crypto.randomUUID():Date.now()}`;
      if(!ctx.id)S.categorias.push({id,nome:name,emoji:'\ud83c\udff7\ufe0f',builtin:false});
      const p=prefs();S.uiV2={...p,categories:{...(p.categories||{}),[id]:{nome:name,color,uiIcon}}};
    }
    if(e.target.id==='v2-category-delete'){
      const c=categories().find(x=>x.id===ctx.id),target=categories().find(x=>x.id===data.get('target'));if(!c||!target||c.id===target.id||c.id==='b-outros')return;
      const list=[...S.outrasDespesas,...S.cartoes.flatMap(x=>x.despesas||[])];
      if(categories().filter(x=>x.emoji===c.emoji).length>1&&list.some(d=>d.cat===c.emoji)){toast('H\u00e1 identificadores antigos amb\u00edguos. Reclassifique manualmente.');return;}
      list.forEach(d=>{if(d.cat===c.id||d.cat===c.emoji)d.cat=target.id;});
      if(c.builtin)S.uiV2={...prefs(),hiddenCategories:[...(prefs().hiddenCategories||[]),c.id]};else S.categorias=S.categorias.filter(x=>x.id!==c.id);
    }
    closeDialog();populateCatSelects();changed('Altera\u00e7\u00f5es salvas; confira o status da sincroniza\u00e7\u00e3o.');render(true);
  });
  // Stable IDs for new category selections; unique legacy emoji values remain
  // accepted so historical records and the existing voice assistant still work.
  allCats=categories;
  populateCatSelects=function(selCCVal,selODVal){
    const cats=categories();
    ['nd-cat','ed-cat','od-cat','ed-od-cat'].forEach(id=>{
      const el=$(id);if(!el)return;const value=(id==='ed-cat'?selCCVal:id==='ed-od-cat'?selODVal:null)??el.value;
      el.replaceChildren();cats.forEach(c=>el.add(new Option(c.nome,c.id)));
      cats.filter(c=>cats.filter(x=>x.emoji===c.emoji).length===1).forEach(c=>{if(c.emoji===c.id)return;const option=new Option(c.nome,c.emoji);option.hidden=true;el.add(option);});
      if(value){if(![...el.options].some(o=>o.value===value)){const option=new Option(category(value).nome,value);option.hidden=true;el.add(option);}el.value=value;}
    });
  };
  // Preserve legacy rendering and refresh the visible shell after real changes.
  ['renderAll','renderPanorama','renderCC','renderCartoes','renderDP','renderCatResumo','renderHistorico','updateMCloudAccountUI','updateAuthGate','replaceStateFromCloud'].forEach(name=>{
    const original=window[name];if(typeof original!=='function')return;
    window[name]=function(...args){const result=original.apply(this,args);scheduleRender();return result;};
  });
  const originalStatus=updateSyncStatus;
  updateSyncStatus=function(status){ui.status=status;originalStatus(status);scheduleRender();};
  const originalPush=CLOUD.push,originalSetSession=CLOUD.setSession,originalClear=CLOUD.clearSession;
  let dirtyOwner=null,baseVersion=CLOUD.version,pendingSnapshot=null;
  const owner=()=>String(CLOUD.user?.id||CLOUD.user?.email||'');
  ui.owner=owner();
  CLOUD.schedulePush=function(data){
    if(!this.isConfigured())return;
    if(!ui.dirty){baseVersion=this.version;dirtyOwner=owner();}
    ui.dirty=true;ui.revision++;pendingSnapshot=clone(data);clearTimeout(this.syncTimer);
    this.syncTimer=setTimeout(()=>{this.syncTimer=null;this.push(pendingSnapshot||clone(S),{silent:true});},1200);
    scheduleRender();
  };
  CLOUD.push=async function(data,options={}){
    if(!this.isConfigured())return null;
    if(this.conflict&&!options.force){ui.status='conflict';scheduleRender();return null;}
    if(this.syncing){pendingSnapshot=clone(S);return null;}
    clearTimeout(this.syncTimer);this.syncTimer=null;
    const revision=ui.revision,account=owner(),snapshot=clone(data);
    ui.dirty=true;dirtyOwner=account;scheduleRender();
    const result=await originalPush.call(this,snapshot,options);
    if(account!==owner())return null;
    if(result){
      baseVersion=this.version;
      if(revision===ui.revision){ui.dirty=false;pendingSnapshot=null;dirtyOwner=null;}else{ui.dirty=true;this.syncTimer=setTimeout(()=>{this.syncTimer=null;this.push(pendingSnapshot||clone(S),{silent:true});},0);}
      record('Sincroniza\u00e7\u00e3o confirmada pelo MCloud','cloud');
    }
    scheduleRender();return result;
  };
  // Do not replace pending edits with a pull that started before those edits.
  CLOUD.syncIfNewer=async function(silent=false){
    if(!this.isConfigured()||ui.dirty||this.syncing||this.conflict)return;
    const revision=ui.revision,account=owner();
    try{
      const remote=await this.pull();
      if(!remote||account!==owner()||ui.dirty||this.syncing||this.conflict||revision!==ui.revision)return;
      if(isEmptyCloudData(remote.data)){this.saveMeta(remote.version,remote.updatedAt);updateSyncStatus('ok');return;}
      const emptyMemory=!hasMeaningfulLocalData();
      if(emptyMemory||!this.updatedAt||(remote.updatedAt&&Number(remote.updatedAt)>Number(this.updatedAt))){
        replaceStateFromCloud(remote.data);populateCatSelects();renderAll();renderCC();this.saveMeta(remote.version,remote.updatedAt);purgeLegacyBrowserData();updateSyncStatus('ok');
        if(!silent&&!emptyMemory)toast('Dados atualizados do MCloud.');
      }else{this.version=Number(remote.version)||this.version;sessionStorage.setItem(MCLOUD_KEYS.version,String(this.version));updateSyncStatus('ok');}
      baseVersion=this.version;
    }catch(e){if(e.status!==401)updateSyncStatus('error');console.error('MCloud sync:',e);}
  };
  CLOUD.setSession=function(token,user){
    const next=String(user?.id||user?.email||'');
    if(ui.owner&&next!==ui.owner){
      clearTimeout(this.syncTimer);pendingSnapshot=null;ui.dirty=false;ui.revision=0;dirtyOwner=null;ui.events=[];
      Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,initialState());normalizeState();
    }
    originalSetSession.call(this,token,user);ui.owner=next;scheduleRender();
  };
  CLOUD.clearSession=function(){clearTimeout(this.syncTimer);this.syncTimer=null;originalClear.call(this);updateAuthGate();root.innerHTML='';closeDialog();scheduleRender();};
  const originalAfterAuth=afterMCloudAuth;
  afterMCloudAuth=async function(isNewAccount=false){
    if(ui.dirty&&dirtyOwner===owner()){
      CLOUD.version=baseVersion;updateMCloudAccountUI();updateAuthGate();updateSyncStatus('error');
      toast('Sess\u00e3o recuperada. Revise e sincronize as altera\u00e7\u00f5es pendentes.');return;
    }
    await originalAfterAuth(isNewAccount);populateCatSelects();go('home',false);scheduleRender();
  };
  mcloudLogoutUI=logoutDialog;
  // The original account and authentication API remains the source of truth.
  const loggedOut=$('mcloud-logged-out'),statusBox=$('cloud-status-box');
  const gateCard=document.querySelector('.auth-gate-card');
  gateCard.innerHTML=`<div class="mc-auth-layout"><section class="mc-auth-brand"><div class="v2-auth-logo">mcontrole.</div><div class="v2-auth-symbol">${icon('wallet')}</div><h1>Suas finan\u00e7as.<br>Seu controle.</h1><p>Organize o presente e planeje seus pr\u00f3ximos passos.</p><div class="v2-auth-cloud">${icon('cloud')} mcloud.</div></section><section class="mc-auth-form"><p class="v2-eyebrow">BEM-VINDO AO SEU ESPA\u00c7O</p><h2>Acesse sua conta</h2><div id="v2-auth-status"></div><div id="v2-auth-slot"></div></section></div>`;
  $('v2-auth-slot').appendChild(loggedOut);$('v2-auth-status').appendChild(statusBox);
  const originalOpenCloud=openCloudModal;
  openCloudModal=async function(){if(CLOUD.isConfigured())return originalOpenCloud();updateMCloudAccountUI();showMCloudAuthTab('login');updateAuthGate();$('mcloud-login-email')?.focus();};
  const authActions={login:mcloudLoginUI,register:mcloudRegisterUI,forgot:mcloudForgotPasswordUI};
  document.querySelectorAll('#v2-auth-slot input').forEach(input=>input.addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const tab=['login','register','forgot'].find(k=>$('mcloud-'+k+'-panel')?.style.display!=='none');if(tab)authActions[tab]();}));
  // Clear password fields when dialogs are closed; focus and keyboard support.
  const focusMemory=new Map();
  const modalObserver=new MutationObserver(changes=>{
    let opened=false;changes.forEach(change=>{
      const el=change.target,isOpen=el.classList.contains('open');
      if(isOpen&&!focusMemory.has(el.id)){focusMemory.set(el.id,document.activeElement);opened=true;setTimeout(()=>el.querySelector('input:not([type=hidden]),select,button')?.focus(),20);}
      else if(!isOpen&&focusMemory.has(el.id)){const focus=focusMemory.get(el.id);focusMemory.delete(el.id);el.querySelectorAll('input[type=password]').forEach(i=>i.value='');if(focus?.isConnected)focus.focus({preventScroll:true});}
    });
    const any=!!document.querySelector('.mo.open');root.inert=any;document.body.classList.toggle('v2-modal-open',any);
    $('auth-gate').inert=!!document.querySelector('#m-reset-password.open');
  });
  document.querySelectorAll('.mo').forEach(el=>{
    modalObserver.observe(el,{attributes:true,attributeFilter:['class']});
    const modalEl=el.querySelector('.modal');if(modalEl){modalEl.setAttribute('role','dialog');modalEl.setAttribute('aria-modal','true');const title=modalEl.querySelector('.m-title');if(title){if(!title.id)title.id='title-'+el.id;modalEl.setAttribute('aria-labelledby',title.id);}}
    el.querySelectorAll('.fg').forEach(f=>{const l=f.querySelector('label'),i=f.querySelector('input,select,textarea');if(l&&i?.id)l.htmlFor=i.id;});
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog();});
  document.addEventListener('keydown',e=>{
    const open=[...document.querySelectorAll('.mo.open')],top=open.sort((a,b)=>num(getComputedStyle(a).zIndex)-num(getComputedStyle(b).zIndex)).at(-1);if(!top)return;
    if(e.key==='Escape'){e.preventDefault();if(top.id==='m-voice')$('voice-cancel').click();else if(top===dialog)closeDialog();else if(top.id==='m-reset-password')cancelPasswordReset();else closeModal(top.id);}
    if(e.key==='Tab'){
      const targets=[...top.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(x=>x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden');if(!targets.length)return;
      if(e.shiftKey&&document.activeElement===targets[0]){e.preventDefault();targets.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===targets.at(-1)){e.preventDefault();targets[0].focus();}
    }
  });
  addEventListener('beforeunload',e=>{if(ui.dirty||CLOUD.syncing){e.preventDefault();e.returnValue='';}});
  addEventListener('popstate',()=>go(location.hash.replace('#/',''),false));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(prefs().theme==='auto')scheduleRender();});
  document.body.classList.add('v2-enabled');$('mc-home').hidden=true;
  populateCatSelects();ui.route=titles[location.hash.replace('#/','')]?location.hash.replace('#/',''):'home';
  window.MC2=Object.freeze({go,totals,expenses,categories,range,status:()=>({state:statusLabel(),pending:ui.dirty}),version:'2.0-review'});
  render(true);updateAuthGate();
})();
