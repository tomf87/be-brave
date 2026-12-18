const assert=require('node:assert/strict');
const {runInThisContext}=require('node:vm'), fs=require('node:fs'), path=require('node:path');
for(const file of ['cards','board','game','effects','ai'])
  runInThisContext(fs.readFileSync(path.join(__dirname,'../src/'+file+'.js'),'utf8'),{filename:file+'.js'});
function invariants(g){
  const inventory=[...g.deck,...g.discard,...g.pool,...g.p.flatMap(p=>p.hand.concat(p.played))];
  assert.equal(inventory.length,52);assert.equal(new Set(inventory).size,52);
  const occupied=g.p.filter(a=>a.hp&&a.pos>=0).map(p=>p.pos);
  if(g.ghoul>=0)occupied.push(g.ghoul);
  assert.equal(occupied.length,new Set(occupied).size);
  for(const p of g.p){
    assert(p.hp>=0&&p.hp<=5);
    if(!p.hp)assert(!p.hand.length&&p.pos===-1);
  }
}
let counts={},cards=new Set(),inv={},max=0,rounds=0,last,steps=0,byCount={},draws=0;
const N=Number(process.argv[2]||200);
for(let n=0;n<N;n++){
  const count=1+n%4,level=Math.floor(n/4)%3;
  const g=new Crypt({count,seed:1+n*137,level,token:n%5}),run=g.run();
  let v,t=0;
  try{
    while(true){
      const r=run.next(v);assert(!r.done);
      const q=r.value;
      last=q;invariants(g);
      if(q.kind==='end')break;
      v=q.kind==='beat'?undefined:ai(g,q);
      if(q.play)cards.add(card(q.face).face);
      if(q.glyph!=null)inv[q.glyph]=(inv[q.glyph]||0)+1;
      counts[q.kind]=(counts[q.kind]||0)+1;
      if(++t>20000||g.round>500)throw Error('Possible loop');
    }
  }catch(e){console.error(n,g.config,g.round,g.p,g.log.slice(-10),last);throw e}
  steps+=t;
  assert(g.living.length<=1);
  if(g.outcome<0)draws++;
  max=Math.max(max,g.round);rounds+=g.round;
  const a=byCount[count]??={n:0,rounds:0};a.n++;a.rounds+=g.round;
}
console.log({games:N,steps,avg:rounds/N,max,draws,byCount,counts,inv,faced:cards.size,missing:FACES.filter(x=>!cards.has(x[0])).map(x=>x[3])});
