"""Browser regression checks. All remote calls are intercepted; never use real data."""
import copy
import json
import os
import pathlib
import shutil
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'test-results'
OUT.mkdir(exist_ok=True)
FIXTURE = {
 'cartoes':[
  {'id':101,'nome':'Nubank','limite':5000,'color':'purple','abatimentos':{'2026-12':[{'id':301,'desc':'Estorno','valor':100}]},'despesas':[
   {'id':201,'desc':'Supermercado','valor':400,'parcelas':1,'anoInicio':2026,'mesInicio':11,'cat':'\U0001f6d2','overrides':{},'antecipadas':{}},
   {'id':202,'desc':'Celular','valor':6600,'parcelas':12,'anoInicio':2026,'mesInicio':9,'cat':'\U0001f4f1','overrides':{},'antecipadas':{}}]},
  {'id':102,'nome':'Inter','limite':3000,'color':'orange','abatimentos':{},'despesas':[
   {'id':203,'desc':'Consulta','valor':420,'parcelas':1,'anoInicio':2026,'mesInicio':11,'cat':'\U0001f48a','overrides':{},'antecipadas':{}}]}],
 'months':{'2026-12':{'salario':6000,'outraRendas':[{'id':401,'desc':'Freelance','valor':800},{'id':402,'desc':'Bonus','valor':400}]},'2026-11':{'salario':6000,'outraRendas':[{'id':403,'desc':'Freelance','valor':800}]},'2026-10':{'salario':6000,'outraRendas':[]}},
 'outrasDespesas':[
  {'id':501,'desc':'Aluguel','valor':1500,'cat':'\U0001f3e0','repeticoes':-1,'anoInicio':2026,'mesInicio':0,'overrides':{},'excluidos':[]},
  {'id':502,'desc':'Internet','valor':180,'cat':'\U0001f4a1','repeticoes':-1,'anoInicio':2026,'mesInicio':0,'overrides':{},'excluidos':[]},
  {'id':503,'desc':'Alimentacao','valor':650,'cat':'\U0001f6d2','repeticoes':-1,'anoInicio':2026,'mesInicio':0,'overrides':{},'excluidos':[]},
  {'id':504,'desc':'Dentista','valor':500,'cat':'\U0001f48a','repeticoes':1,'anoInicio':2026,'mesInicio':11,'overrides':{},'excluidos':[]},
  {'id':505,'desc':'Transporte','valor':250,'cat':'\U0001f697','repeticoes':1,'anoInicio':2026,'mesInicio':11,'overrides':{},'excluidos':[]}],
 'ccContas':[
  {'id':601,'nome':'Minha conta','banco':'Nubank','color':'purple','items':[{'id':701,'desc':'Saldo livre','valor':2200,'icon':'\U0001f4b0'},{'id':702,'desc':'Reserva','valor':3000,'icon':'\U0001f4e6'}]},
  {'id':602,'nome':'Conta do dia a dia','banco':'Inter','color':'orange','items':[{'id':703,'desc':'Saldo livre','valor':1500,'icon':'\U0001f4b0'},{'id':704,'desc':'Objetivo','valor':1000,'icon':'\U0001f3af'}]},
  {'id':603,'nome':'Caixa','banco':'','color':'blue','items':[{'id':705,'desc':'Saldo livre','valor':450,'icon':'\U0001f4b0'},{'id':706,'desc':'Reserva','valor':300,'icon':'\U0001f4e6'}]}],
 'ccItems':[],'categorias':[],'cy':2026,'cm':11,'selCartao':101,'selCCConta':601,'ncColor':'green','ecColor':'green','antParSels':[]
}
USER={'id':'test-user-a','name':'Marina Costa','email':'demo@example.test'}
checks=[]
def check(name,condition=True):
 assert condition,name
 checks.append(name)
 print('PASS',name,flush=True)

def load_app(page,authenticated=False):
 page.emulate_media(reduced_motion="reduce")
 source=(ROOT/'index.html').read_text()
 source=source.replace('<link rel="stylesheet" href="mcontrole-v2.css">','<style>'+(ROOT/'mcontrole-v2.css').read_text()+'</style>')
 source=source.replace('<link rel="stylesheet" href="mcontrole-pages.css">','<style>'+(ROOT/'mcontrole-pages.css').read_text()+'</style>')
 import re
 source,n=re.subn(r'<script src="mcontrole-v2\.js(?:\?v=[a-f0-9]+)?"></script>',lambda _: '<script>'+(ROOT/'mcontrole-v2.js').read_text()+'</script>',source)
 assert n==1,'Expected exactly one MCONTROLE JavaScript asset'
 source=re.sub(r'<link[^>]*fonts.googleapis.com[^>]*>', '', source)
 init="""
 const makeStore=()=>{const data=new Map();return {getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),clear:()=>data.clear()}};
 Object.defineProperty(window,'sessionStorage',{value:makeStore(),configurable:true});
 Object.defineProperty(window,'localStorage',{value:makeStore(),configurable:true});
 window.__mockCloud={data:FIXTURE,version:1,updatedAt:Date.now()};
 window.__mockCalls=[];window.__mockUser=USER;
 window.fetch=async (url,options={})=>{
  if(!String(url).includes('/v1/'))throw new Error('Unexpected remote request: '+url);
  const path=String(url).split('/v1/')[1],method=options.method||'GET',body=JSON.parse(options.body||'{}');
  __mockCalls.push({path,method,body});
  await new Promise(r=>setTimeout(r,15));
  let data={},status=200;
  if(path==='auth/me')data={user:__mockUser};
  else if(path==='auth/login'||path==='auth/register')data={token:'TEST-ONLY-TOKEN',user:__mockUser};
  else if(path==='data'&&method==='GET')data=structuredClone(__mockCloud);
  else if(path==='data'&&method==='PUT'){
   if(body.expectedVersion!==null&&body.expectedVersion!==undefined&&body.expectedVersion!==__mockCloud.version){status=409;data={error:'conflict',currentVersion:__mockCloud.version};}
   else {__mockCloud={data:structuredClone(body.data),version:__mockCloud.version+1,updatedAt:Date.now()};data=__mockCloud;}
  }
  return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
 };
 """.replace('FIXTURE',json.dumps(FIXTURE)).replace('USER',json.dumps(USER))
 if authenticated:init+="sessionStorage.setItem('ff5_mcloud_token','TEST-ONLY-TOKEN');sessionStorage.setItem('ff5_mcloud_user',JSON.stringify(__mockUser));"
 source=source.replace('<head>','<head><script>'+init+'</script>',1)
 page.set_content(source,wait_until='domcontentloaded')
 page.wait_for_function('window.MC2 !== undefined')

