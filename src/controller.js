const SLOT='bb-crypt-v1',SET='bb-options-v1';
let game=null,run=null,q=null,selected=null,paused=false,timer=null,track=[],ticks=0;
let invSuit=-1,payment=[],audioCtx=null,returnFocus=null,soundReady=false;
function get(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
function clear(){try{localStorage.removeItem(SLOT)}catch{} resume=null}
let prefs={fast:false,sound:false,...get(SET)},resume=get(SLOT),setup={count:3,token:0,level:1};
let saved=true;
if(resume&&resume.config)setup={count:resume.config.count,level:resume.config.level,token:resume.config.token};
function checkpoint(){
  if(!game)return;
  if(q.kind==='end'){clear();return}
  resume={config:game.config,round:game.round,ticks,track};saved=save(SLOT,resume);
}
function audioUp(){
  if(!prefs.sound||soundReady)return;
  try{
    if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==='suspended')audioCtx.resume();
    soundReady=true;
  }catch{}
}
function tone(n=350,len=.08,loud=.034,delay=0,shape='sine'){
  if(!prefs.sound||!audioCtx)return;
  try{
    const ac=audioCtx,t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
    o.type=shape;o.frequency.setValueAtTime(n,t);o.frequency.exponentialRampToValueAtTime(n*.89,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(loud,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+len);
  }catch{}
}
function cue(){
  if(!prefs.sound)return;
  if(q.hurt)tone(110,.47,.08,0,'triangle');
  else if(q.play)tone(450,.165);
  else if(q.dice)for(let n=0;n<4;n++)tone(315+72*n,.06,.038,n*.052,'triangle');
  else if(human()){tone(525,.24);tone(790,.32,.022,.09)}
  else if(q.kind==='end')[260,390,520,780].forEach((f,k)=>tone(f,.68,.043,k*.12));
}
function show(name,html,cls=''){
  clearTimeout(timer);
  if(!modal.open)returnFocus=document.activeElement;
  modal.className=cls;
  modal.innerHTML='<div class="modhead"><h2 id="modalTitle">'+name+'</h2>'+sym('close','close','Close')+'</div><div class="modbody">'+html+'</div>';
  if(!modal.open){
    if(typeof modal.showModal==='function')modal.showModal();
    else {modal.setAttribute('open','');modal.open=true;modal.classList.add('compatDialog')}
  }
  modal.querySelector('.modbody').scrollTop=0;
  modal.querySelector('button').focus({preventScroll:true});
}
function close(reschedule=true){
  if(modal.open){
    if(typeof modal.close==='function')modal.close();
    else {modal.removeAttribute('open');modal.open=false}
  }
  if(returnFocus&&returnFocus.isConnected)returnFocus.focus({preventScroll:true});
  returnFocus=null;
  if(reschedule)schedule();
}
function present(){
  // Group each AI decision with its visible result. This keeps short-lived
  // target and timing prompts from flashing over the last public event.
  while(!human()&&q.kind!=='beat'&&q.kind!=='end')advance(null,true);
  selected=null;invSuit=-1;payment=[];
  render();cue();checkpoint();schedule();
}
function newSeed(){
  try{return window.crypto.getRandomValues(new Uint32Array(1))[0]}
  catch{return Math.floor(Math.random()*4294967296)}
}
function start(snapshot=null){
  close(false);clearTimeout(timer);
  const config=snapshot?snapshot.config:{...setup,seed:newSeed()};
  game=new Crypt(config);run=game.run();ticks=0;track=[];paused=false;q=run.next().value;
  if(snapshot){
    let next=0;
    while(ticks<snapshot.ticks&&q.kind!=='end')advance(human()?snapshot.track[next++]:null,true);
  }
  window.scrollTo(0,0);present();
}
function advance(input,silent=false){
  if(!game||q.kind==='end')return;
  const value=human()?input:q.kind==='beat'?undefined:ai(game,q);
  if(human())track.push(input);
  q=run.next(value).value;ticks++;
  if(!silent)present();
}
function schedule(){
  clearTimeout(timer);
  if(!game||human()||q.kind==='end'||modal.open||paused||document.hidden)return;
  const ms=q.kind!=='beat'?100:q.play?1350:q.reveal?1900:q.move?570:q.dice?1100:q.hurt?830:900;
  timer=setTimeout(()=>advance(),prefs.fast?Math.round(ms*.22):ms);
}
function finish(){
  close(false);clearTimeout(timer);
  while(!game.alive(0)&&q.kind!=='end')advance(null,true);
  present();
}
function menu(){
  show('Game menu','<p>'+['Relaxed','Tactical','Ruthless'][game.config.level]+' · '+game.config.count+' computer opponent'+(game.config.count===1?'':'s')+'</p>'+
    (q.kind==='end'?'':'<p>'+(saved?'Progress saves automatically in this browser.':'Browser storage is unavailable. Keep this tab open to continue your game.')+'</p>')+
    div('choices',B('close','Back to game','primary')+B('menuSpeed','Computer turns · '+(prefs.fast?'Fast':'Normal'),'secondary')+
      B('ongoing','Effects in play','secondary')+B('piles','Draw and discard piles','secondary')+
      (!game.alive(0)&&q.kind!=='end'?B('finish','Finish game','secondary'):'')+
      (saved&&q.kind!=='end'?B('home','Save and exit','secondary'):'')+B('new','New game','secondary')));
}
function home(reset=false){
  close(false);clearTimeout(timer);
  if(game)setup={count:game.config.count,token:game.config.token,level:game.config.level};
  if(reset)clear();game=null;run=null;q=null;selected=null;paused=false;window.scrollTo(0,0);lobby();
}
function confirmLeave(op){
  show('Start a new game?','<p>This will replace the game in progress in this browser.</p>'+div('choices',B(op,'Start a new game','primary')+B('close','Cancel','secondary')));
}
function updateSelection(op,v){
  // Keep the focused control and its position in the tab order.
  app.querySelectorAll('.preferences [data-do="'+op+'"]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.v===v));
  });
}
function operations(op,v){
  const n=Number(v);
  switch(op){
    case 'offline':offlineGuide();break;
    case 'sound':
      prefs.sound=!prefs.sound;audioUp();tone(670,.15);save(SET,prefs);
      app.querySelector('header').outerHTML=header(!!game);break;
    case 'token':setup.token=n;updateSelection(op,v);break;
    case 'count':setup.count=n;updateSelection(op,v);break;
    case 'deal':if(resume)confirmLeave('start');else start();break;
    case 'start':start();break;
    case 'resume':
      try{start(resume)}catch{
        game=null;run=null;q=null;lobby();show('Save unavailable','<p>This save could not be restored. You can still deal a new game.</p>'+B('reset','New game','primary'));
      }break;
    case 'home':home(false);break;
    case 'new':if(q.kind==='end')home(true);else confirmLeave('reset');break;
    case 'reset':home(true);break;
    case 'menu':menu();break;
    case 'close':close();break;
    case 'pause':paused=!paused;render();schedule();break;
    case 'speed':case 'menuSpeed':
      prefs.fast=!prefs.fast;save(SET,prefs);render();
      if(op==='menuSpeed')menu();else schedule();
      break;
    case 'finish':finish();break;
    case 'tile':selected=n;tone(455,.1);render();break;
    case 'confirmBrave':{
      const danger=game.danger(0);
      show('Be Brave?',(danger?'<p class="warning">You are currently in danger. If you stay in reach, only a six will save you.</p>':'')+
        '<p>Finish playing cards for the round. Other players can no longer choose you as a target. The Ghoul can still move and global effects still apply.</p>'+
        div('choices',primary('Be Brave',q.opts.findIndex(a=>a.brave))+B('close','Go back','secondary')));break;
    }
    case 'choose':
      if(!human()||!Number.isInteger(n)||n<0||n>=q.opts.length)break;
      close(false);advance(n);break;
    case 'history':gameLog();break;
    case 'cards':library();break;
    case 'filter':library(n);break;
    case 'read':inspect(n,false,'cards');break;
    case 'readLog':inspect(n,false,'history');break;
    case 'readPile':inspect(n,false,'piles');break;
    case 'inspect':inspect(n,game.p[0].hand.includes(n));break;
    case 'invoke':invoke();break;
    case 'invSuit':invSuit=n;payment=[];invoke();break;
    case 'pay':payment=payment.includes(n)?payment.filter(c=>c!==n):payment.concat(n);invoke();break;
    case 'clearPay':payment=[];invoke();break;
    case 'guide':case 'effects':case 'invguide':case 'rulings':case 'official':guide(op);break;
    case 'player':playerInfo(n);break;
    case 'ongoing':
      show('Effects in play',game.p.filter(p=>p.hp).map(p=>div('powerRow',piece(p.t)+'<div><b>'+p.name+'</b><p>'+(activeEffects(p).join(', ')||'No ongoing card effects')+'</p></div>')).join(''));break;
    case 'piles':case 'pile':
      show('Draw and discard piles',div('powerRow','<img class="deck" alt="Card back" src="'+A.back+'"><p>'+game.deck.length+' cards left to draw. The discard pile is shuffled when a draw needs it.</p>')+
        '<h3>Discarded · '+game.discard.length+'</h3>'+cardList([...game.discard].reverse()),'wide');break;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]');
  if(!b||b.disabled)return;
  audioUp();operations(b.dataset.do,b.dataset.v);
});
document.addEventListener('change',e=>{if(e.target.id==='difficulty')setup.level=Number(e.target.value)});
modal.addEventListener('cancel',e=>{e.preventDefault();close()});
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const b=modal.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
});
document.addEventListener('visibilitychange',schedule);
lobby();
prepareOffline();
