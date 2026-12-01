from harness import *

with sync_playwright() as pw:
 executable=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
 browser=pw.chromium.launch(headless=True,**({'executable_path':executable} if executable else {}),args=['--no-sandbox'])
 def fresh():
  page=browser.new_page(viewport={'width':1280,'height':900},locale='pt-BR')
  page.on('dialog',lambda d:d.accept())
  load_app(page,True);page.wait_for_function('S.cartoes.length===2');return page
 page=fresh()
 check('invalid month range rejected',page.evaluate('MC2.range("2026-02","2026-01").length')==0)
 check('overlong month range rejected',page.evaluate('MC2.range("2000-01","2026-12").length')==0)
 # Check the new aggregation against the unmodified engine in all relevant months.
 check('12 month parity with original calculations',page.evaluate('''()=>{
  for(let m=0;m<12;m++){
   const k=mk(2026,m),t=MC2.totals(k),md=S.months[k]||{};
   const inc=Number(md.salario||0)+(md.outraRendas||[]).reduce((a,r)=>a+r.valor,0);
   const expense=S.cartoes.reduce((a,c)=>a+valorDevidoMes(c,2026,m),0)+odAtivas(2026,m).reduce((a,d)=>a+dValMesOD(d,2026,m),0);
   if(Math.abs(t.result-(inc-expense))>1e-8)return false;
  }return true;
 }'''))
 # Editing recurring values in one month must not rewrite future values.
 page.evaluate("MC2.go('despesas')")
 page.locator('[data-action="expense-detail"][data-id="501"]').click()
 page.locator('[data-action="edit-expense"]').click()
 page.locator('#ed-od-val').fill('1650')
 page.locator('input[name="ed-od-scope"][value="mes"]').check()
 page.locator('[onclick="saveEditOD()"]').click()
 check('recurrence edit retains previous and future months',page.evaluate('''()=>{const d=S.outrasDespesas.find(x=>x.id===501);return dValMesOD(d,2026,11)===1650&&dValMesOD(d,2026,10)===1500&&dValMesOD(d,2027,0)===1500}'''))
 page.wait_for_function('!MC2.status().pending')
 # Actual form entry for a 3-installment purchase.
 page.evaluate("MC2.go('cartoes')")
 page.locator('[data-action="card-buy"]').click()
 page.locator('#nd-desc').fill('Compra parcelada de teste')
 page.locator('#nd-val').fill('300')
 page.locator('#nd-repete').select_option('N')
 page.locator('#nd-par').select_option('3')
 page.locator('#nd-cat').select_option('b-tech')
 page.locator('[onclick="addDespesa()"]').click()
 check('installment form uses original schedule',page.evaluate('''()=>{const c=S.cartoes[0],d=c.despesas.at(-1);return d.valor===300&&d.parcelas===3&&dValMesCC(d,2026,11)===100&&d.anoInicio===2026&&d.mesInicio===11}'''))
 page.wait_for_function('!MC2.status().pending')
 # Original anticipation UI can still be opened and applied.
 page.evaluate('openAntecipar(101,202)')
 check('anticipation dialog remains available',page.locator('#m-ant.open').count()==1)
 page.evaluate("closeModal('m-ant')")
 # Voice uses the genuine parser and a review form, never auto-saves.
 before=page.evaluate('S.outrasDespesas.length')
 page.evaluate("MC2.go('voz')")
 page.locator('#v2-content [data-action="voice"]').click()
 page.locator('#voice-text').fill('Gastei 85 reais no supermercado')
 page.locator('#voice-review').click()
 check('voice parser populates a review form',page.locator('#od-val').input_value()=='85.00')
 check('voice does not save before confirmation',page.evaluate('S.outrasDespesas.length')==before)
 page.evaluate("closeModal('m-od')")
 # Backup schema unchanged; export payload excludes credentials.
 payload=page.evaluate('financeFlowBackupPayload()')
 check('original backup format retained',payload['format']=='FinanceFlowBackup' and payload['backupVersion']==1)
 check('no auth tokens in backup','TEST-ONLY-TOKEN' not in json.dumps(payload))
 page.evaluate("MC2.go('backup')")
 page.locator('[data-action="restore"]').click()
 page.locator('#backup-file-input').set_input_files({'name':'test-backup.json','mimeType':'application/json','buffer':json.dumps({'format':'FinanceFlowBackup','data':FIXTURE}).encode()})
 page.wait_for_function('S.outrasDespesas.length===5 && !CLOUD.syncing && !MC2.status().pending')
 check('backup restoration uses original import path',page.evaluate('S.months["2026-12"].salario')==6000)
 page.close()
 # Concurrent edits are serialized and the last snapshot is not dropped.
 page=fresh()
 page.evaluate('''()=>{
  const fetchOriginal=fetch;
  window.fetch=async (url,opts={})=>{if(opts.method==='PUT')await new Promise(r=>setTimeout(r,180));return fetchOriginal(url,opts);};
  S.months['2026-12'].salario=6100;save();CLOUD.push(S,{silent:true});
  setTimeout(()=>{S.months['2026-12'].salario=6200;save()},30);
 }''')
 page.wait_for_function('!MC2.status().pending && __mockCloud.data.months["2026-12"].salario===6200')
 check('edits during a push are serialized',page.evaluate('__mockCloud.data.months["2026-12"].salario')==6200)
 # A GET started before a local edit may not overwrite that edit.
 page.evaluate('''()=>{
  const fetchOriginal=fetch;
  window.fetch=async(url,opts={})=>{if(String(url).endsWith('/v1/data')&&(!opts.method||opts.method==='GET'))await new Promise(r=>setTimeout(r,160));return fetchOriginal(url,opts);};
  __mockCloud.updatedAt=Date.now()+10000;
  CLOUD.syncIfNewer();
  setTimeout(()=>{S.months['2026-12'].salario=6300;save()},20);
 }''')
 page.wait_for_timeout(220)
 check('late pull does not overwrite unsynced edits',page.evaluate('S.months["2026-12"].salario')==6300)
 page.wait_for_function('!MC2.status().pending')
 # Simulated external update causes version conflict, not a silent overwrite.
 page.evaluate('''()=>{__mockCloud.version+=1;S.months['2026-12'].salario=6400;save();CLOUD.push(S,{silent:true});}''')
 page.wait_for_function('CLOUD.conflict && !CLOUD.syncing')
 count=page.evaluate('__mockCalls.filter(c=>c.method==="PUT").length')
 page.evaluate('CLOUD.push(S,{silent:true})')
 check('conflict blocks unconfirmed overwrite',page.evaluate('__mockCalls.filter(c=>c.method==="PUT").length')==count)
 page.evaluate("MC2.go('perfil')")
 page.locator('#v2-content [data-action="logout"]').click()
 check('logout warns about unsynced changes','pendentes' in page.locator('#v2-dialog').inner_text())
 check('logout has cancel and backup choices',page.locator('#v2-dialog [data-action="export"]').count()==1 and page.locator('#v2-dialog [data-action="close-dialog"]').count()>=1)
 page.locator('#v2-dialog [data-action="close-dialog"]').last.click()
 # Switching identities cannot retain the previous user's financial state.
 page.evaluate("CLOUD.setSession('OTHER-TEST-TOKEN',{id:'user-b',name:'Other User',email:'other@example.test'}); MC2.go('home')")
 check('different user receives empty state',page.evaluate('S.cartoes.length===0&&S.outrasDespesas.length===0&&Object.keys(S.months).length===0'))
 check('previous user preferences removed',page.evaluate('S.uiV2===undefined'))
 page.close()
 # Hostile descriptions render as text, including hidden legacy renderers.
 page=fresh()
 page.evaluate('''()=>{window.__xss=0;S.months['2026-12'].outraRendas[0].desc='<img src=x onerror="window.__xss=1">';renderAll();MC2.go('receitas');}''')
 page.wait_for_timeout(150)
 check('description markup is escaped',page.evaluate('window.__xss')==0 and page.locator('#v2-content img').count()==0)
 check('Telegram is not presented as connected',page.evaluate("MC2.go('telegram'); document.querySelector('#v2-content').innerText.includes('n\u00e3o configurada')"))
 page.close()
 (OUT/'safety-results.json').write_text(json.dumps({'checks':checks,'api':'mocked','storage':'in-memory test doubles','productionNetworkCalls':0},indent=2))
 browser.close()
print('TOTAL SAFETY CHECKS',len(checks))
