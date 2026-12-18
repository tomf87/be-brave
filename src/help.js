// In-game reference and the digital rulings for cases the sheets leave open.
const NOTES=[
  ['Bravery and targeting','A brave player cannot be chosen by another player’s card. Effects that say “all” or “each” apply to everyone specified, including brave players. Existing pacts and ongoing effects persist. A face-down card can be taken by Myndraeth as stated on the guide.'],
  ['Choosing players','“A player” can include yourself. Giving a card to someone or comparing two hands requires another player. Resolve as much as possible if an effect has no available target, no hand or too few cards. Ghoul’s Bargain takes a life instead of a partial discard.'],
  ['Moving','“Up to” includes zero. An exact distance allows retracing steps. If no route exists, stay in place. Lure of Death places a token directly in one of the eight neighbouring spaces. A swap changes both positions at once. Effects naming “the Ghoul” move the original piece.'],
  ['Reactions','Ghoulish Whispers applies to subsequent card plays, including your own. Each copy of Whispers or Puppet Grip can trigger. Resolve the card and its movement, then existing Whispers in play order, then Myndraeth in clockwise order. A repeated effect does not trigger a new play.'],
  ['Copies and forced plays','Dark Echoes copies the previous playable card, including movement. An intervening invocation cannot be copied. Myndraeth repeats only the effect and can play a blind card from a newly brave player’s pile. Safety Net is a reaction to one non-Ghoul life loss. A randomly forced Safety Net has no loss to prevent.'],
  ['Invoking','Pay exactly four glyphs. Each Wild Magic contributes two to every suit. Choose a single invocation. Planar Crest blocks all further draws by opponents, including preparation. Sombra costs opponents above your life total two lives and the other opponents one.'],
  ['Overlapping effects','A second Ghoul projects the same danger pattern without threatening its own player. Each threatened player rolls once even if areas overlap. An existing Blood Pact passes on each life lost. Each link fires at most once per original loss to prevent loops.'],
  ['Dice and reveals','Tied highest rollers reroll. In Crimson Roulette the latest roll becomes the next target. An equal roll is neither higher nor lower. In Crypt’s Blessing only other matching reveals count, with a revealed Wild Magic contributing two.'],
  ['End of the game','Resolve simultaneous losses together, including the end-of-round attacks. If nobody survives, the result is a draw. If you are out first you can watch the rest or finish the computer turns immediately.']
];
const FIVESTEPS=[
  ['The Ghoul appears','Roll the column and row. An occupied space means a reroll. The eight spaces touching the Ghoul are always dangerous.'],
  ['Determine the effect','Roll one die. The effect can change which spaces are dangerous, or make everyone discard.'],
  ['Play or be brave','The player with the fewest lives starts. Ties are broken by the highest roll. In clockwise order, play one card, invoke four matching glyphs or be brave. Turns continue until everyone is brave.'],
  ['Survive','Each threatened player rolls once. A six is safe. Anything else costs a life. Losing your last life eliminates you immediately.'],
  ['Prepare','Discard played cards and draw back up to five. Shuffle the discard pile whenever the deck runs out.']
];
function activeEffects(p){
  if(!p.hp)return [];
  const powers=[];
  if(p.immune)powers.push('Immune to the Ghoul');
  if(p.second)powers.push('Second Ghoul');
  if(p.noDraw)powers.push('Cannot draw cards');
  if(p.portal)powers.push('Portal Walls');
  if(p.mirror)powers.push('Myndraeth');
  game.whispers.filter(i=>i===p.id).forEach(()=>powers.push('Ghoulish Whispers'));
  game.grips.filter(i=>i===p.id).forEach(()=>powers.push('Puppet Grip'));
  game.pacts.filter(([a,b])=>a===p.id&&game.alive(b)).forEach(([a,b])=>powers.push('Blood Pact with '+(b?game.name(b):'you')));
  return powers;
}
function guide(tab='guide'){
  const tabs=[['guide','How to play'],['effects','Ghoul effects'],['invguide','Invocations'],['rulings','Table rulings'],['official','Rulebook']];
  const links=div('tabs',tabs.map(([k,n])=>B(k,n,k===tab?'selected':'')).join(''));
  let html='';
  if(tab==='guide')html='<p>Be the last survivor in the crypt. Choose a token, take five lives and five cards, then claim a free space.</p>'+
    FIVESTEPS.map(([h,t],k)=>div('guideitem','<b>'+(k+1)+'</b><div><h3>'+h+'</h3><p>'+t+'</p></div>')).join('')+
    '<h3>Reading the board</h3><p>Red hatching marks danger. Select a card to read and play it. Pick a highlighted destination to preview your path. No diagonal steps or moving through occupied spaces. You may take a card’s movement bonus before or after its effect.</p>'+
    '<h3>Being brave</h3><p>Turn your remaining hand face down until the round ends. You cannot play more cards or be chosen by another player’s card. Ghoulish Whispers and Puppet Grip already in play still work. The Ghoul can still attack you.</p>'+
    '<h3>Computer players</h3><p>Relaxed opponents take more risks. Tactical opponents weigh safe spaces, threats and useful cards. Ruthless opponents make more consistent choices. All play with the same lives, cards and dice.</p>';
  if(tab==='effects')html='<p>Always include the eight surrounding spaces, even diagonals. Overlapping areas still mean one survival roll.</p>'+
    DICE.map(n=>div('guideitem '+(game&&game.effect===n?'current':''),dice(n)+'<div><h3>'+EFFECTS[n]+'</h3><p>'+EXPLAIN[n]+'</p></div>')).join('');
  if(tab==='invguide')html='<p>Play four matching glyphs together instead of playing a single card. Wild Magic counts as two of every glyph at once. These cards have no individual effects or movement and cannot be targeted or copied.</p>'+
    SUITS.map(n=>div('guideitem',glyph(n)+'<div><h3 style="color:'+COLOURS[n]+'">'+GLYPHS[n]+'</h3><p>'+INVOCATIONS[n]+'</p></div>')).join('');
  if(tab==='rulings')html='<p>These conventions settle interactions that the printed rules leave open.</p>'+NOTES.map(([h,t])=>'<h3>'+h+'</h3><p>'+t+'</p>').join('');
  if(tab==='official')html='<p>Original rules · © 2025 Furtherworld</p>'+[1,2].map(n=>'<img class="page" alt="Original rulebook page '+n+'" src="'+A['rules'+n]+'">').join('');
  show('Game guide',links+div('reading',html),'wide');
}
function cardFace(c){return '<img class="face" draggable="false" src="'+artwork(c)+'" alt="'+title(c)+'">'}
function library(suit=-1){
  const tabs=[-1,...SUITS,5].map(g=>B('filter',g===-1?'All':g===5?'Wild':GLYPHS[g],g===suit?'selected':'',g)).join('');
  const cards=FACES.filter(([,g])=>suit<0||suit===g).map(([c])=>{
    const d=card(c),n=CARDS.filter(a=>a.face===c).length;
    return B('read',cardFace(c)+'<span>'+asCard(c)+'<small> ×'+n+'</small></span>','catalogCard',c);
  }).join('');
  show('Cards',div('tabs',tabs)+'<p>52 cards · 26 designs. Select a card to read its effect.</p>'+div('catalog',cards),'wide');
}
function inspect(c,action=false,back=''){
  const a=card(c),g=a.g,ability=a.desc||'Use the movement bonus to move up to eight spaces.';
  const button=action?findPlay(c):-1;
  const pick=action&&seeHand()?q.opts.indexOf(c):-1;
  let text='<h3 style="color:'+COLOURS[g]+'">'+a.glyph+'</h3><p>'+ability+'</p>';
  if(a.m&&a.face!==44)text+='<p><b>Move up to '+a.m+'</b> spaces before or after the effect.</p>';
  if(a.face===0)text+='<p>Use this towards an invocation or a glyph match. Played on its own, it has no further effect.</p>';
  if(a.face===49)text+='<p>You will be prompted when you can use it, unless you are already brave.</p>';
  if(a.face===15&&action)text+='<p>'+(game.last&&game.last.effect!=null?'Currently copies '+asCard(game.last.effect)+'.':'No card can be copied yet.')+'</p>';
  if(button>=0)text+=primary('Play card',button);
  if(pick>=0)text+=primary(({discard:'Discard',reaper:'Reveal',match:'Reveal',give:'Give',bind:'Give'})[q.purpose]+' this card',pick);
  if(action&&availInv().some(inv=>inv.cards.includes(c)))text+=B('invoke','Invoke a glyph','secondary');
  if(back)text+=B(back,back==='cards'?'All cards':'Back','secondary');
  show(a.name,div('zoom',cardFace(c)+div('reading',text)),'zoomBox');
}
function invoke(){
  const options=availInv();if(!options.length)return;
  const suits=SUITS.filter(g=>options.some(a=>a.glyph===g));
  if(!suits.includes(invSuit)){invSuit=suits[0];payment=[]}
  const valid=options.filter(a=>a.glyph===invSuit);
  if(valid.length===1)payment=valid[0].cards.slice();
  const pick=game.p[0].hand.filter(c=>valid.some(v=>v.cards.includes(c)));
  const selected=valid.find(a=>a.cards.length===payment.length&&payment.every(c=>a.cards.includes(c)));
  const paid=payment.reduce((n,c)=>n+(isWild(c)?2:1),0);
  const tabs=div('tabs',suits.map(g=>B('invSuit',GLYPHS[g],g===invSuit?'selected':'',g)).join(''));
  const list=pick.map(c=>cardMini(c,'pay',c,payment.includes(c)?'highlight':'',
    !payment.includes(c)&&!valid.some(a=>[...payment,c].every(id=>a.cards.includes(id))))).join('');
  const help='<p>'+INVOCATIONS[invSuit]+'</p><p>Spend four glyphs. You will not use the individual effects or movement bonuses.</p>';
  show('Invoke a glyph',tabs+help+div('handscroll',list)+'<p>'+paid+' of 4 glyphs selected</p>'+
    (selected?primary('Invoke '+GLYPHS[invSuit],q.opts.findIndex(a=>a.inv===selected)):'')+
    (valid.length>1?B('clearPay','Clear selection','secondary'):''),'wide');
}
function gameLog(){
  let r=-1,html='';
  for(const line of game.log.slice().reverse()){
    if(line.r!==r){r=line.r;html+='<h3>'+(r?'Round '+r:'Set up')+'</h3>'}
    html+=div('logline',piece(game.p[line.i]?game.p[line.i].t:5)+'<span>'+line.msg+'</span>'+(line.face!=null?B('readLog',icon('cards',18),'square',line.face,'aria-label="Read card"'):''));
  }
  show('Game log',html||'<p>Choose your starting space to begin.</p>');
}
function playerInfo(i){
  const p=game.p[i];
  show(p.name,div('playerinfo',piece(p.t)+'<p>'+p.hp+' lives · '+p.hand.length+' cards · '+(!p.hp?'Out':p.brave?'Brave':'Playing')+'</p>')+
    '<p>'+activeEffects(p).join(' · ')+'</p><h3>Played this round</h3>'+cardList(p.played));
}
function cardList(lst){
  return lst.length?div('catalog',lst.map(c=>B('readPile',cardFace(c)+'<span>'+title(c)+'</span>','catalogCard',c)).join('')):'<p>No cards here yet.</p>';
}
