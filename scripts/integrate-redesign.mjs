import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..');
const file=path.join(root,'index.html');
let html=fs.readFileSync(file,'utf8');
if(!html.includes('function valorDevidoMes(')||!html.includes('const CLOUD ='))throw new Error('Unexpected application source; refusing to patch.');
if(!html.includes('href="mcontrole-pages.css"'))html=html.replace('</head>','<link rel="stylesheet" href="mcontrole-pages.css">\n</head>');
// Version the script by its Git blob hash so stale browser caches cannot hide new features.
const asset=fs.readFileSync(path.join(root,'mcontrole-v2.js'));
const version=createHash('sha1').update('blob '+asset.length+'\0').update(asset).digest('hex').slice(0,12);
const scriptTag='<script src="mcontrole-v2.js?v='+version+'"></script>';
const scriptPattern=/<script src="mcontrole-v2\.js(?:\?v=[a-f0-9]+)?"><\/script>/g;
if(scriptPattern.test(html))html=html.replace(scriptPattern,scriptTag);
else html=html.replace('</body>',scriptTag+'\n</body>');
html=html.replace('<title>FinanceFlow</title>','<title>MCONTROLE 2.0</title>');
// Escape legacy display fields as well as the new UI. No financial formula changes.
html=html.replace(/\$\{([a-zA-Z]+\.(?:desc|nome|cat|emoji))\}/g,(_,field)=>'${escapeHTML('+field+')}');
fs.writeFileSync(file,html);
console.log('Integrated redesign assets; financial engine retained.');
