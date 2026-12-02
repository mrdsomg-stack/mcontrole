(()=>{'use strict';let pending=null;const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();pending=e;});
addEventListener('appinstalled',()=>{pending=null;});
function help(){return standalone()?'O MCONTROLE já está aberto como aplicativo.':/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'No Safari, toque em Compartilhar > Adicionar à Tela de Início. Ative Abrir como App, se disponível.':'No Chrome, abra o menu e selecione Instalar aplicativo ou Adicionar à tela inicial.';}
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-mc-install]');if(!b)return;if(standalone()||!pending){alert(help());return;}const p=pending;pending=null;b.disabled=true;try{await p.prompt();await p.userChoice;}catch(e){alert(help());}finally{b.disabled=false;}});
if(isSecureContext&&'serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(e=>console.warn('MCONTROLE PWA',e)));
})();