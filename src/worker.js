// Only handle the game's own start page. A real server response, including
// sign-in, permission and redirect responses, always takes precedence.
// The installed worker holds a build-time copy of the static game only.
'use strict';
const root=new URL('./',self.location.href);
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
  if(event.data==='check-game'&&event.ports[0])event.ports[0].postMessage('game-installed');
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.mode!=='navigate')return;
  const url=new URL(request.url);
  if(url.origin!==root.origin||url.search||![root.pathname,root.pathname+'index.html'].includes(url.pathname))return;
  event.respondWith(fetch(request).catch(()=>new Response(offlineGame(),{
    headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}
  })));
});
function offlineGame(){return @@OFFLINE@@;}
