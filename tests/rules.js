const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
for(const file of ['cards','board','game','effects','ai'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../src/'+file+'.js'),'utf8'),{filename:file+'.js'});
let checks=0;
function check(name,fn){fn();console.log('ok',++checks,name)}
const fresh=(count=2)=>{
  const g=new Crypt({seed:44,count});
  g.p.forEach((a,j)=>a.pos=[0,7,13,20,31][j]);
  g.ghoul=21;g.effect=6;g.phase=3;g.turn=0;g.round=1;
  return g;
};
function resolve(gen,select=()=>0){
  let n=0,v;
  for(;;){
    const r=gen.next(v);if(r.done)return r.value;
    const q=r.value;v=q.kind==='beat'?undefined:select(q);
    if(++n>1500)throw Error('Repeated effect');
  }
}
function hand(g,i,list){
  for(const c of list){
    assert(g.deck.includes(c));g.deck.splice(g.deck.indexOf(c),1);
  }
  g.p[i].hand.push(...list);
}
function fixed(g,...sequence){
  g.die=()=>{assert(sequence.length,'Unexpected die roll');return sequence.shift()};
}
check('52 physical cards, 10 per glyph and two Wild Magic',()=>{
  assert.equal(FACES.length,26);assert.equal(DECK.length,52);
  for(const g of SUITS)assert.equal(CARDS.filter(a=>a.g===g).length,10);
  assert.equal(DECK.filter(isWild).length,2);
  for(const f of FACES)assert(fs.existsSync(path.join(__dirname,'../assets/face'+f[0]+'.webp')));
});
check('Correct setup for every table size',()=>{
  for(let count=1;count<=4;count++){
    const g=new Crypt({seed:540,count,token:2}),it=g.run();
    let r=it.next();assert.equal(r.value.kind,'place');
    for(const p of g.p){assert.equal(p.hp,5);assert.equal(p.hand.length,5)}
    while(r.value.kind==='place')r=it.next(0);
    assert.equal(g.occupied().size,count+1);
    assert.equal(g.deck.length,52-5*(count+1));assert.equal(g.p[0].t,2);
  }
});
check('Printed danger templates cover diagonals, a five-by-five area and edges',()=>{
  const count=(gh,e)=>TILES.filter(t=>attacks(t,gh,e)).length;
  assert.deepEqual(DICE.map(e=>count(14,e)),[8,24,28,11,11,8]);
  assert.equal(count(0,2),8);assert.equal(count(35,6),3);
  assert(attacks(7,14,6));assert(!attacks(0,14,6));
  assert(attacks(32,14,4));assert(!attacks(32,14,5));assert(attacks(17,14,5));
});
check('Movement blocks every occupied intermediate tile and diagonal steps',()=>{
  const g=fresh();g.p[1].pos=1;g.p[2].pos=6;
  assert.deepEqual([...routes(g,0,8).keys()],[0]);
  assert.equal(routes(g,0,3,true).size,0);
  g.p[2].pos=33;
  assert(!routes(g,0,1).has(7));assert(!routes(g,0,2).has(2));
  assert.deepEqual(routes(g,0,4).get(2),[6,7,8,2]);
  assert(!routes(g,-1,12).has(33));assert(!routes(g,0,12).has(21));
});
check('Portal Walls and exact distances',()=>{
  const g=fresh();g.p[0].portal=true;
  assert.deepEqual(new Set(routes(g,0,1,true).keys()),new Set([5,1,6,30]));
  assert(routes(g,0,2,true).has(0));assert(!routes(g,0,2,true).has(1));
});
check('A failed spawn rerolls both dice and only tied leaders roll again',()=>{
  const g=fresh();g.p[2].hp=5;g.p[1].hp=g.p[0].hp=4;
  fixed(g,1,1, 2,4, 3, 2,2, 4,6);
  resolve(g.startRound());
  assert.equal(g.ghoul,19);assert.equal(g.effect,3);assert.equal(g.turn,1);
});
check('Immediate discard two and reshuffle on demand',()=>{
  const g=fresh();g.p.forEach(a=>g.draw(a.id,5));resolve(g.applyEffect(1));
  for(const a of g.p)assert.equal(a.hand.length,3);
  assert.equal(g.discard.length,6);g.draw(0,38);assert.equal(g.deck.length,5);assert.equal(g.discard.length,0);
});
check('Wild Magic matches every glyph and contributes exactly two units',()=>{
  assert.equal(invocations([0,1]).length,5);
  assert.equal(invocations([0,2,3,4]).length,3);
  assert.equal(invocations([0,2,22]).length,0);
  assert.equal(invocations([2,3,4,5]).length,1);
  assert(DECK.every(c=>matches(c,1)&&matches(0,c)));
});
check('Invocation cards stay out of individual card play and copy history',()=>{
  const g=fresh();hand(g,0,[2,3,4,5]);g.last={id:6,effect:6};
  resolve(g.invoke(0,invocations(g.p[0].hand)[0]));
  assert.equal(g.last,null);assert.equal(g.p[0].hand.length,4);
  assert(g.p[0].second);assert.equal(g.whispers.length,0);
  assert(g.danger(1));assert(!g.danger(0));assert(g.table.every(a=>a.inv));
});
check('Planar Crest stops every other draw until the next round',()=>{
  const g=fresh();hand(g,0,[22,23,24,25]);hand(g,1,[0,6]);hand(g,2,[9]);
  resolve(g.invoke(0,invocations(g.p[0].hand)[0]));
  assert.deepEqual(g.p[0].hand,[0,9]);assert.equal(g.draw(1,2).length,0);
  resolve(g.prepare());assert.equal(g.p[1].hand.length,1);assert.equal(g.p[0].hand.length,5);
  fixed(g,4,4,6,1,2,3);resolve(g.startRound());assert.equal(g.draw(1).length,1);
});
check('Sombra uses pre-effect life totals, Lycaon heals to five and protects',()=>{
  const g=fresh();g.p[0].hp=3;g.p[2].hp=3;
  hand(g,0,[32,33,34,35]);resolve(g.invoke(0,invocations(g.p[0].hand)[0]));
  assert.deepEqual(g.p.map(p=>p.hp),[3,3,2]);
  hand(g,0,[42,43,44,45]);resolve(g.invoke(0,invocations(g.p[0].hand)[0]));
  g.ghoul=1;g.heal(0);assert.equal(g.p[0].hp,5);assert(!g.danger(0));
});
check('Myndraeth repeats a card once, then can play a face-down card',()=>{
  const g=fresh();hand(g,0,[12,13,14,15]);hand(g,1,[3,12+4]);
  resolve(g.invoke(0,invocations(g.p[0].hand)[0]));assert(g.p[0].mirror);
  resolve(g.play(1,3));assert.deepEqual(g.whispers,[1,0]);
  resolve(g.brave(1),q=>q.kind==='borrow'?1:0);
  assert.equal(g.p[1].hand.length,0);assert(g.p[0].played.includes(16));
});
check('Bravery prevents direct targeting, but Whispers remains active',()=>{
  const g=fresh();hand(g,1,[3]);hand(g,0,[0]);
  resolve(g.play(1,3));resolve(g.brave(1));
  assert.deepEqual(g.eligible(0),[0,2]);
  resolve(g.play(0,0),q=>{assert.equal(q.i,1);assert(q.exact&&q.optional);return q.opts.indexOf(23)});
  assert.equal(g.ghoul,23);
});
check('Both movement timings work for Ghoul Step',()=>{
  const outcomes=[];
  for(const timing of [0,1]){
    const g=fresh();hand(g,0,[9]);
    resolve(g.play(0,9),q=>q.kind==='timing'?timing:q.kind==='target'?q.opts.indexOf(0):q.opts.indexOf(timing?22:1));
    outcomes.push([g.ghoul,g.p[0].pos]);
  }
  assert.deepEqual(outcomes,[[1,21],[0,22]]);
});
check('Safety Net prevents a card loss and does not trigger a pact',()=>{
  const g=fresh();hand(g,0,[49]);g.pacts.push([0,1]);
  resolve(g.damage([0],'Fate’s Gambit'));assert.equal(g.p[0].hp,5);
  assert.equal(g.p[1].hp,5);assert.deepEqual(g.p[0].played,[49]);
});
check('Overlapping Ghoul areas mean one roll. Safety Net cannot save a hit',()=>{
  const g=fresh();g.ghoul=1;g.p[1].second=true;g.effect=3;hand(g,0,[49]);g.p[2].immune=true;
  fixed(g,5,6);resolve(g.attack());assert.deepEqual(g.attackList,[0,1]);
  assert.deepEqual(g.p.map(a=>a.hp),[4,5,5]);assert(g.p[0].hand.includes(49));
});
check('A tie in roulette is a failed call and the latest die carries forward',()=>{
  const g=fresh();fixed(g,4,4,6);resolve(g.effectOf(0,39));
  assert.deepEqual(g.p.map(a=>a.hp),[5,4,5]);
});
check('A matching Reaper’s Toll discards before dealing damage',()=>{
  const g=fresh();hand(g,0,[49]);hand(g,1,[43]);hand(g,2,[35]);
  resolve(g.effectOf(0,32));assert.deepEqual(g.discard,[49,43]);
  assert.deepEqual(g.p.map(a=>a.hp),[4,4,5]);
});
check('Blood Pact chain stops, last life removes the token and discards the hand',()=>{
  const g=fresh();g.pacts=[[0,1],[1,0]];g.p[1].hp=1;hand(g,1,[9,46]);
  resolve(g.damage([0],'test'));assert.deepEqual(g.p.map(p=>p.hp),[3,0,5]);
  assert.equal(g.p[1].pos,-1);assert.deepEqual(g.discard,[9,46]);
});
check('A round can end with no survivors',()=>{
  const g=fresh(1);g.ghoul=1;g.p[0].hp=1;g.p[1].hp=1;fixed(g,1,4);
  resolve(g.attack());assert.deepEqual(g.living,[]);
});
check('Computer view excludes the deck, random generator and all other hands',()=>{
  const g=fresh();hand(g,0,[0,4]);hand(g,1,[5,12]);
  const v=publicView(g,1);assert(!('deck' in v));assert(!('random' in v));
  assert.equal(v.p[0].hand,null);assert.deepEqual(v.p[1].hand,[5,12]);
});
check('Replay restores the complete mid-turn state including RNG sequence',()=>{
  const config={seed:98765,count:4};
  const run=()=>{const g=new Crypt(config);const it=g.run(),history=[];let x;
    for(let j=0;j<248;j++){
      const q=it.next(x).value;history.push(q.kind);
      if(q.kind==='end')break;
      x=q.opts?ai(g,q):undefined;
    }
    return JSON.stringify([g,history,g.random(),g.think()]);
  };
  assert.equal(run(),run());
});
console.log(checks+' rules checks passed.');
