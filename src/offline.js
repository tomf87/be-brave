// Only the hosted edition needs a worker. The local game is self-contained.
let accessLabel=releaseMode==='file'?'Standalone file':releaseMode==='cached'?'Playing offline':'Offline play';
function offlineControl(){
  const ready=['Ready offline','Playing offline','Standalone file'].includes(accessLabel);
  return B('offline',icon(ready?'check':'info',16)+'<span>'+accessLabel+'</span>','offline'+(ready?' available':''),'','aria-label="'+accessLabel+' · How to play offline"');
}
function setAccess(label){
  accessLabel=label;
  const control=document.querySelector('.offline');
  if(control)control.outerHTML=offlineControl();
}
async function prepareOffline(){
  if(releaseMode!=='web'||!['http:','https:'].includes(location.protocol))return;
  try{
    if(!('serviceWorker' in navigator))return;
    await navigator.serviceWorker.register('./be-brave-sw.js',{scope:'./',updateViaCache:'none'});
    const reg=await navigator.serviceWorker.ready;
    const port=new MessageChannel();
    port.port1.onmessage=e=>{
      if(e.data==='game-installed')setAccess('Ready offline');
      port.port1.close();
    };
    reg.active.postMessage('check-game',[port.port2]);
  }catch{
    // Registration is optional. Storage restrictions must never block play.
    setAccess('Offline play');
  }
}
function offlineGuide(){
  let status='<p>This browser has not confirmed offline storage. Stay connected while opening the game or use the standalone file in a JavaScript-enabled viewer.</p>';
  if(releaseMode==='file')status='<p>This file contains the entire game. Keep it on your device and open it with a browser or a local HTML viewer that runs JavaScript. The Files preview can only show the cover and instructions.</p>';
  if(accessLabel==='Ready offline'||accessLabel==='Playing offline')status='<p>This copy is available offline in the current browser or Home Screen app. Clearing website data removes the offline copy and saved games.</p>';
  show('Offline play',status+'<h3>On iPhone or iPad</h3><ol class="install"><li>Open <a href="'+playURL+'">Be... Brave?</a> in Safari while online. Sign in if asked.</li><li>Tap <b>Share</b>, then <b>Add to Home Screen</b>. Turn on <b>Open as Web App</b> and tap <b>Add</b>.</li><li>Launch the new icon once while online. Wait for <b>Ready offline</b> on this screen.</li></ol><p>Start your game from the icon. Safari, a Home Screen app and a downloaded file can each have separate saves.</p>');
}
