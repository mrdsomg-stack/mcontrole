import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const file=path.join(root,'index.html');
let html=fs.readFileSync(file,'utf8');
if(!html.includes('function valorDevidoMes(')||!html.includes('const CLOUD ='))throw new Error('Unexpected application source; refusing to patch.');
if(!html.includes('href="mcontrole-pages.css"'))html=html.replace('</head>','<link rel="stylesheet" href="mcontrole-pages.css">\n</head>');
if(!html.includes('src="mcontrole-v2.js"'))html=html.replace('</body>','<script src="mcontrole-v2.js"></script>\n</body>');
html=html.replace('<title>FinanceFlow</title>','<title>MCONTROLE 2.0</title>');
// Escape legacy display fields as well as the new UI. No financial formula changes.
html=html.replace(/\$\{([a-zA-Z]+\.(?:desc|nome|cat|emoji))\}/g,(_,field)=>'${escapeHTML('+field+')}');
fs.writeFileSync(file,html);
console.log('Integrated redesign assets; financial engine retained.');
