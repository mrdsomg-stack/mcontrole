'use strict';
// Online-only financial data: no CacheStorage and no API interception.
const scope=new URL(self.registration.scope);
const paths=new Set([scope.pathname,new URL('index.html',scope).pathname]);
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||r.mode!=='navigate'||u.origin!==scope.origin||!paths.has(u.pathname))return;
e.respondWith(fetch(r,{cache:'no-store'}).catch(()=>new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MCONTROLE - Sem conexão</title><style>body{background:#0b0f1a;color:#fff;font:16px system-ui;padding:2rem}a{color:#00e5a0}</style><h1>mcontrole.</h1><h2>Sem conexão</h2><p>Conecte-se à internet para acessar seus dados no MCloud.</p><a href="./">Tentar novamente</a></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));});