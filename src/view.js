const app=document.getElementById('app'),modal=document.getElementById('modal');
// Reuse both static vectors when returning to setup.
const officialCover=document.getElementById('cover');
const B=(op,content,cls='',value='',other='')=>'<button type="button" class="'+cls+'" data-do="'+op+'" data-v="'+value+'" '+other+'>'+content+'</button>';
const sym=(op,what,label,cls='')=>B(op,icon(what),'square '+cls,'','aria-label="'+label+'" title="'+label+'"');
const nav=(op,what,label)=>B(op,icon(what)+'<span>'+label+'</span>','nav','','aria-label="'+label+'" title="'+label+'"');
const div=(cls,body)=>'<div class="'+cls+'">'+body+'</div>';
const heading=(a,b)=>'<h2>'+a+'</h2>'+(b?'<p>'+b+'</p>':'');
const badge=(t)=>'<span class="metadata">'+t+'</span>';
const ornament=()=>'<span class="ornament">'+icon('star',14)+'</span>';
const primary=(label,v=0,op='choose')=>B(op,label,'primary',v);
const badgeDice=(d)=>'<span class="dice">'+d.map(dice).join('')+'</span>';
const human=()=>q&&q.i===0&&!['beat','end'].includes(q.kind);
const isOption=()=>human()&&q.kind==='action';
const findPlay=c=>isOption()?q.opts.findIndex(a=>a.c===c):-1;
const availInv=()=>isOption()?q.opts.filter(a=>a.inv).map(a=>a.inv):[];
const seeHand=()=>human()&&q.kind==='chooseCard'&&q.owner===0;
const asCard=c=>'<span style="color:'+COLOURS[card(c).g]+'">'+title(c)+'</span>';
const pileButton=(label,list)=>B('pile',icon('cards',18)+' '+label+' · '+list.length,'quiet',label);
function header(playing=false){
  if(!playing)return '<header>'+offlineControl()+'<nav>'+nav('cards','cards','Cards')+nav('guide','book','How to play')+sym('sound',prefs.sound?'sound':'mute',prefs.sound?'Mute sound':'Turn sound on')+'</nav></header>';
  return '<header><div class="brand"><img class="mark" src="'+A.logo+'" alt="Be... Brave?">'+
    (playing?'<div class="round"><b>'+(game.round?'Round '+game.round:'Set up')+'</b><span>'+['Place tokens','The Ghoul appears','Ghoul effect','Play cards','Survival','Prepare','Game over'][game.phase]+'</span></div>':'')+
    '</div><nav>'+ (playing?nav('history','log','Game log'):'')+nav('cards','cards','Cards')+
    nav('guide','book','How to play')+sym('sound',prefs.sound?'sound':'mute',prefs.sound?'Mute sound':'Turn sound on')+
    (playing?sym('menu','menu','Game menu'):'')+'</nav></header>';
}
function lobbyInner(){
  const opts=range(4).map(k=>B('count',k+1,'count',k+1,'aria-pressed="'+(k+1===setup.count)+'" aria-label="'+(k+1)+' computer opponent'+(k?'s':'')+'"')).join('');
  const levels=['Relaxed','Tactical','Ruthless'].map((label,i)=>'<option value="'+i+'" '+(setup.level===i?'selected':'')+'>'+label+'</option>').join('');
  const faces=SUITS.map(t=>B('token',piece(t)+'<i aria-hidden="true">'+icon('check',12)+'</i>','pick',t,
    'style="--ink:'+inks[t]+'" aria-label="'+tokens[t]+'" title="'+tokens[t]+'" aria-pressed="'+(t===setup.token)+'"')).join('');
  return '<div class="welcome">'+
    '<div class="orn"> '+ornament()+'<span>Solo game</span>'+ornament()+'</div>'+
    '<h1>Enter the crypt</h1><p>Stay out of the Ghoul’s reach and be the last player alive.</p></div>'+
    '<fieldset><legend>Choose your token</legend><div class="pickrow">'+faces+'</div></fieldset>'+
    '<div class="options"><fieldset><legend>AI opponents</legend><div class="counts">'+opts+'</div></fieldset>'+
    '<label class="lev">Difficulty<div class="select"><select id="difficulty" aria-label="AI difficulty">'+levels+'</select>'+icon('chevron',18)+'</div></label></div>'+
    (resume?B('resume',icon('play')+' Resume game · Round '+Math.max(1,resume.round),'primary big')+B('deal','Deal a new game','tall neutral'):
    B('deal',icon('cards',23)+' Deal cards','primary big'))+
    '<div class="footnote">5 lives each <i></i> 5 cards each <i></i> 30–40 min</div>';
}
function lobby(){
  document.body.className='entrance';
  app.innerHTML=header()+'<div class="lobby"><section class="preferences" aria-label="Game setup">'+lobbyInner()+'</section></div>'+
    '<footer>© 2025 Furtherworld</footer>';
  app.querySelector('.lobby').prepend(officialCover);
}
function seats(){
  return game.p.map(p=>{
    const isActive=game.turn===p.id&&p.hp&&!p.brave, risk=p.hp&&game.danger(p.id), pick=human()&&q.kind==='target'&&q.opts.includes(p.id);
    const tag=!p.hp?'Out':p.immune?'Immune':p.second?'Second Ghoul':p.brave?'Brave':isActive?'Playing':'';
    const hearts=SUITS.map(k=>'<i class="'+(k<p.hp?'live':'lost')+'">'+icon('heart',16)+'</i>').join('');
    return B(pick?'choose':'player',piece(p.t)+'<span class="seatinfo"><span class="who">'+p.name+
      (risk?'<span class="risk" aria-label="In danger">'+icon('skull',16)+'</span>':'')+'</span>'+
      '<span class="hearts" aria-label="'+p.hp+' lives">'+hearts+'</span></span>'+
      '<span class="status"><span>'+tag+'</span><small>'+icon('cards',15)+' '+p.hand.length+'</small></span>',
      'seat '+(isActive?'active ':'')+(p.hp?'':'dead ')+(pick?'targetable':''),pick?q.opts.indexOf(p.id):p.id,
      'style="--ink:'+inks[p.t]+'" aria-label="'+p.name+', '+p.hp+' lives, '+p.hand.length+' cards, '+tag+(risk?', in danger':'')+'"');
  }).join('');
}
const tileMode=()=>human()&&['place','move','lure'].includes(q.kind);
function board(){
  const sel=tileMode(),target=human()&&q.kind==='target';
  const routesNow=sel&&q.paths&&selected!==null?q.paths.get(selected):[];
  const previewGhoul=sel&&q.who===-1&&selected!==null?selected:game.ghoul;
  let html='';
  for(let row=5;row>=0;row--)for(let x=0;x<6;x++){
    const t=x+6*row, p=game.p.find(a=>a.pos===t&&a.hp);
    const gh=game.ghoul===t, who=p?p.id:-1;
    const k=sel?q.opts.indexOf(t):target&&p?q.opts.indexOf(who):-1;
    const can=k>=0,here=sel&&selected===t,trace=routesNow?routesNow.indexOf(t):-1;
    const risk=hazard(game,t,-1,previewGhoul);
    const desc=(gh?'Ghoul':p?p.name:'Empty')+' · '+coord(t)+(risk?' · danger':'');
    const token=gh?piece(5,'enemy'):p?piece(p.t,(p.id===0?'mine ':'')+(p.second?'second':'')):'';
    const mark=p&&p.id===0?'<span class="youtag">YOU</span>':'';
    let body=(risk?'<i class="threat"></i>':'')+token+mark;
    if(p&&(p.brave||p.immune))body+='<span class="protected">'+icon('shield',14)+'</span>';
    if(can&&!token&&!here)body+='<i class="dot"></i>';
    if(trace>=0&&!here)body+='<span class="step">'+(trace+1)+'</span>';
    if(here)body+='<span class="lock">'+icon('check',22)+'</span>';
    const cls='tile '+(can?'can ':'')+(risk?'danger ':'')+(here?'selected ':'')+
      (game.trail&&game.trail.path[game.trail.path.length-1]===t?'arrived ':'')+(sel&&q.kind==='place'?'setupTile ':'');
    const atr='aria-label="'+desc+'" title="'+desc+'"';
    html+=can?B(sel?'tile':'choose',body,cls,sel?t:k,atr):'<div role="img" class="'+cls+'" '+atr+'>'+body+'</div>';
  }
  return '<div class="boardwrap"><div class="board" style="background-image:url('+A.board+')"><div class="grid">'+html+'</div></div></div>';
}
function ghoulBar(){
  const e=game.effect;
  return B('effects',(e?dice(e):piece(5))+'<span><small>Ghoul effect</small><b>'+(e?EFFECTS[e]:'Not rolled')+'</b></span>'+icon('info',18),'ghoulBar');
}
function recent(){
  const items=game.log.slice(-3).reverse();
  if(!items.length)return '';
  return '<div class="recent">'+B('history','Recent events '+icon('log',17),'sectionTitle')+
    items.map(x=>div('line',div('pip',piece(game.p[x.i]?game.p[x.i].t:5))+'<span>'+x.msg+'</span>')).join('')+'</div>';
}
function currentPower(){
  const effects=[];
  game.p.forEach(p=>{
    if(!p.hp)return;
    const a=activeEffects(p);
    if(a.length)effects.push([p.id,a]);
  });
  return effects.length?B('ongoing',icon('spark',16)+' Active effects · '+effects.reduce((n,[,a])=>n+a.length,0),'quiet'):'';
}
function cardMini(c,op='inspect',v=c,extra='',disabled=false){
  const a=card(c),mv=a.m?' · Move '+a.m:'';
  return B(op,'<span class="art"><img draggable="false" alt="" src="'+artwork(c)+'"></span>'+
    '<span class="mininame">'+a.name+'</span><span class="meta">'+(a.m?'Move '+a.m:a.g===5?'2 glyphs':a.face===49?'Reaction':a.glyph)+'</span>',
    'minicard '+extra,v,'style="--suit:'+COLOURS[a.g]+'" title="'+a.name+mv+'" aria-label="'+a.name+', '+a.glyph+mv+'" '+(disabled?'disabled':''));
}
function hand(){
  const p=game.p[0],pick=seeHand(),inv=availInv();
  const down=p.brave&&p.hp&&(game.phase===3||game.phase===4)&&!pick;
  const items=down?p.hand.map((c,n)=>B('inspect','<img src="'+A.back+'" alt="Face-down card '+(n+1)+'">','minicard facedown',c)).join(''):p.hand.map(c=>cardMini(c,'inspect',c,pick&&q.opts.includes(c)?'highlight':(isOption()&&c===49?'react':''))).join('');
  return '<section class="hand"><div class="handtop"><h2>Your hand <small>'+p.hand.length+'</small></h2>'+
    (down?badge('Face down'):'')+
    B(inv.length?'invoke':'invguide',icon('spark',16)+(inv.length?' Invoke':' Invocations'),inv.length?'magic ready':'magic')+
    '</div><div class="handscroll">'+(items||'<p class="empty">'+(p.hp?'No cards left in hand.':'Your cards have been discarded.')+'</p>')+'</div></section>';
}
function movePrompt(){
  const isMove=q.kind==='move',gh=q.who===-1,stay=isMove&&q.opts.includes(q.start);
  const choose=selected!==null,skip=stay&&(!choose||selected===q.start);
  let txt=q.detail;
  if(choose&&isMove&&selected!==q.start){
    const n=q.paths.get(selected).length;
    txt=n+(n===1?' step':' steps')+' to '+coord(selected)+' · '+(gh?game.living.filter(i=>hazard(game,game.p[i].pos,i,selected)).length+' threatened':hazard(game,selected,q.who)?'In danger':'Out of reach');
  }
  const btn=skip&&q.kind==='move'&&q.reason==='Ghoulish Whispers'?'Skip movement':skip?'Stay here':q.kind==='place'?'Place token':gh?'Move Ghoul':'Confirm move';
  return heading(q.msg,txt)+div('choices',
    (choose||stay?B('choose',btn+(q.kind==='place'&&choose?' '+coord(selected):''),skip?'secondary':'primary',q.opts.indexOf(choose?selected:q.start)):'')+
    (choose&&stay&&selected!==q.start?B('choose','Stay here','secondary',q.opts.indexOf(q.start)):''));
}
function choiceCardList(){
  return div('picklist',q.opts.map((c,j)=>B('choose',glyphOrStar(c)+'<span>'+title(c)+'</span>'+(card(c).m?'<b>+'+card(c).m+'</b>':''),'compact',j,'style="--suit:'+COLOURS[card(c).g]+'"')).join(''));
}
const glyphOrStar=c=>isWild(c)?icon('spark'):glyph(card(c).g);
function promptBody(){
  const k=q.kind,inv=availInv();
  if(k==='end'){
    const w=game.outcome;
    return div('winner',w<0?icon('skull',48):piece(game.p[w].t))+
      heading(w===0?'You survived!':w<0?'No survivors':game.name(w)+' won',w===0?'You are the last player alive.':w<0?'The last lives were lost together.':'The crypt has claimed you.')+
      div('choices',primary('Play again',0,'new')+B('history','Review game','secondary'));
  }
  if(!human()){
    const aiTurn=k!=='beat';
    const who=game.p[q.i];
    const msg=aiTurn?game.name(q.i)+' is deciding…':q.msg;
    return (q.play?B('inspect',cardFace(q.face),'latest',q.face):q.dice?badgeDice(q.dice):q.glyph!=null?glyph(q.glyph):'')+
      '<div class="event">'+(q.i===0?'Your action':q.i<0?'The crypt':game.name(q.i))+'</div>'+
      '<div class="actiontext">'+msg+'</div>'+
      (q.reveal?div('reveal',game.revealed.map(a=>game.name(a.i)+' · '+asCard(a.c)).join('<br>')):'')+
      (paused?primary('Resume',0,'pause'):!game.alive(0)?B('finish','Finish game','secondary'):'');
  }
  if(tileMode())return movePrompt();
  let msg=q.msg,detail=q.detail||'',body='';
  if(k==='action'){
    if(!q.extra){
      const risk=game.danger(0);
      if(q.opts.length===1)detail='You have no playable cards. Choose Be Brave to finish your round.';
      else detail='Select a card from your hand or finish your round.';
      body=(inv.length?primary('Invoke a glyph',0,'invoke'):'')+
        B('confirmBrave',icon('shield',19)+' Be Brave',q.opts.length===1?'primary':'secondary')+
        '<small>Bravery stops other players choosing you as a target this round.</small>';
      return div('statusline '+(risk?'red':'safe'),icon(risk?'skull':'shield',17)+(risk?'In danger':'Out of reach'))+heading(msg,detail)+div('choices',body);
    }
    body=B('choose','Skip extra play','secondary',q.opts.length-1);
  }
  if(k==='go'){
    if(q.summary)body+=div('summary',game.p.filter(p=>game.roundStart[p.id]).map(p=>{
      const delta=p.hp-game.roundStart[p.id];
      return '<div>'+piece(p.t)+' '+p.name+'<b>'+(!p.hp?'Out':delta===0?'No change':(delta>0?'+':'')+delta+' '+(Math.abs(delta)===1?'life':'lives'))+'</b></div>';
    }).join(''));
    body+=primary((q.roll?icon('dice'):'')+q.opts[0]);
  }
  if(k==='chooseCard'){
    if(seeHand())detail+='. Select from your hand.';
    else body=choiceCardList();
  }
  if(k==='target')body=div('picklist',q.opts.map((j,n)=>B('choose',piece(game.p[j].t)+game.name(j)+'<b>'+game.p[j].hp+icon('heart',14)+'</b>','compact',n)).join(''));
  if(k==='timing')body=B('choose','Move first','primary',0)+B('choose','Use effect first','secondary',1);
  if(k==='repeat'||k==='net')body=primary(k==='repeat'?'Repeat effect':'Play Safety Net')+B('choose','Decline','secondary',1);
  if(k==='higher')body=badgeDice([q.value])+div('row',q.opts.map((s,n)=>B('choose',s,'secondary',n)).join(''));
  if(k==='guess'||k==='effect'||k==='glyph')body=div(k==='guess'?'guess':'picklist',q.opts.map((s,n)=>B('choose',
    (k==='glyph'?glyph(s):dice(s))+(k==='effect'?EFFECTS[s]:k==='glyph'?GLYPHS[s]:''),'compact',n)).join(''));
  if(k==='borrow')body=div('backs',q.opts.slice(1).map((v,n)=>B('choose','<img alt="Card '+(n+1)+'" src="'+A.back+'">','back',n+1)).join(''))+B('choose','Pass','secondary',0);
  return (q.source!=null?B('inspect',glyphOrStar(q.source)+title(q.source),'source',q.source):'')+heading(msg,detail)+div('choices',body);
}
function render(){
  if(!game)return lobby();
  document.body.className='ingame';
  const handScroll=(app.querySelector('.handscroll')||{}).scrollLeft||0;
  const oldFocus=document.activeElement&&document.activeElement.dataset;
  const pausedControls=q.kind!=='end'?sym('speed',prefs.fast?'play':'fast',prefs.fast?'Normal speed':'Fast play',prefs.fast?'on':'')+
    sym('pause',paused?'play':'pause',paused?'Resume':'Pause computer turns',paused?'on':''):'';
  app.innerHTML=header(true)+'<div class="table"><aside class="left"><div class="participants">'+
    '<div class="sectionTitle">Players '+badge(game.living.length+' left')+'</div><div class="seats">'+seats()+'</div></div>'+
    '<div class="stack">'+ghoulBar()+currentPower()+'</div><div class="piles">'+pileButton('Deck',game.deck)+pileButton('Discard',game.discard)+'</div></aside>'+
    '<section class="centre" aria-label="The crypt">'+board()+'</section>'+
    '<aside class="right"><section class="decision"><div class="tools">'+(pausedControls||'')+'</div>'+promptBody()+'</section>'+recent()+'</aside>'+hand()+'</div>';
  app.querySelector('.handscroll').scrollLeft=handScroll;
  document.getElementById('announce').textContent=human()?q.msg+(/[?.!]$/.test(q.msg)?' ':'. ')+(q.detail||''):q.kind==='beat'?q.msg:'';
  if(oldFocus&&oldFocus.do&&document.activeElement===document.body){
    const button=app.querySelector('[data-do="'+oldFocus.do+'"][data-v="'+oldFocus.v+'"]');
    if(button)button.focus({preventScroll:true});
  }
}
