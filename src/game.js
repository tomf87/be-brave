// Rules are generators. Every choice (human or computer) goes through ask().
// A saved game is the original seed plus choices, so even a nested reaction
// can be restored without re-rolling dice or serialising executable code.
class Game {
  constructor({count=3,token=0,level=1,seed=1}={}){
    this.config={count,token,level,seed};
    this.random=randomStream(seed);
    this.think=randomStream(seed^0xBADFB);
    const other=this.shuffle(SUITS.filter(t=>t!==token));
    this.p=[token,...other.slice(0,count)].map((t,id)=>({
      id,t,name:id?names[t]:'You',hp:5,pos:-1,hand:[],played:[],brave:false,
      immune:false,portal:false,second:false,mirror:false,noDraw:false
    }));
    this.round=0;this.phase=0;this.ghoul=-1;this.effect=0;this.turn=-1;
    this.discard=[];this.deck=this.shuffle(DECK.slice());this.log=[];
    this.whispers=[];this.grips=[];this.pacts=[];this.last=null;this.dice=[];
    this.outcome=null;this.revealed=[];this.table=[];this.frame=[];this.pool=[];
    this.trail=null;this.attackList=[];this.roundStart=[];
  }
  shuffle(a) {
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(this.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  die(){return 1+Math.floor(this.random()*6)}
  roll(n=1){this.dice=range(n).map(()=>this.die());return this.dice.reduce((a,b)=>a+b,0)}
  get living(){return this.p.filter(p=>p.hp>0).map(p=>p.id)}
  get over(){return this.living.length<2}
  alive(i){return !!(this.p[i]&&this.p[i].hp)}
  order(i=0){return clockwise(this.p.length,i).filter(j=>this.alive(j))}
  eligible(i,other=false){return this.order(i).filter(j=>!this.p[j].brave&&(!other||i!==j))}
  occupied(){return new Set([this.ghoul,...this.living.map(i=>this.p[i].pos)].filter(t=>t>=0))}
  name(i){return i<0?'The Ghoul':this.p[i].name}
  owner(i){return i===0?'Your':this.name(i)+'’s'}
  danger(i){return hazard(this,this.p[i].pos,i)}
  add(i,msg,face=null,dice=null){
    this.log.push({r:this.round,i,msg,face,dice});
  }
  *beat(i,msg,face=null,dice=null,extra={}){
    this.add(i,msg,face,dice);
    yield {kind:'beat',i,msg,face,dice,...extra};
  }
  *ask(i,kind,msg,opts,extra={}){
    if(!opts.length) throw Error('No choices in '+kind);
    const q={i,kind,msg,opts,source:this.frame.length?this.frame[this.frame.length-1]:null,...extra};
    const k=yield q;
    if(!Number.isInteger(k)||k<0||k>=opts.length) throw Error('Invalid '+kind+' choice '+k);
    return opts[k];
  }
  *pause(msg,button,extra={}){
    if(this.alive(0))yield* this.ask(0,'go',msg,[button],extra);
  }
  draw(i,n=1){
    const p=this.p[i], drawn=[];
    if(!p.hp||p.noDraw){
      if(p.hp)this.add(i,this.name(i)+' cannot draw this round.');
      return drawn;
    }
    while(n-->0){
      if(!this.deck.length&&this.discard.length){
        this.deck=this.shuffle(this.discard.splice(0));this.add(-1,'The discard pile was shuffled into the deck.');
      }
      if(!this.deck.length){this.add(i,'There are no cards left to draw.');break}
      const c=this.deck.pop();drawn.push(c);p.hand.push(c);
    }
    return drawn;
  }
  take(i,c){
    const hand=this.p[i].hand, j=hand.indexOf(c);
    if(j<0)throw Error('Card '+c+' missing from hand '+i);
    return hand.splice(j,1)[0];
  }
  *discardCards(i,n,reason){
    const p=this.p[i],count=Math.min(p.hand.length,n);
    for(let a=0;a<count;a++){
      const c=p.hand.length===(count-a)?p.hand[0]:yield* this.ask(i,'chooseCard','Choose a card to discard',p.hand.slice(),
        {purpose:'discard',detail:reason+' · '+(a+1)+' of '+count,owner:i});
      this.discard.push(this.take(i,c));this.add(i,this.name(i)+' discarded '+title(c)+'.',c);
    }
  }
  heal(i,n=1){
    const p=this.p[i];if(!p.hp)return;
    let actual=Math.min(n,5-p.hp);p.hp+=actual;
    this.add(i,actual?this.name(i)+' regained '+actual+(actual===1?' life.':' lives.'):this.name(i)+' already '+(i?'has':'have')+' five lives.');
  }
  // Resolve a whole simultaneous group before testing for victory. Propagate
  // an actual loss along each pact at most once per source loss.
  *damage(hits,reason,ghoul=false){
    const queue=hits.filter(i=>this.alive(i)).map(i=>({i,reason,ghoul,used:[]}));
    while(queue.length){
      const hit=queue.shift(), {i,used}=hit, p=this.p[i];
      if(!p.hp)continue;
      if(!hit.ghoul&&!p.brave&&p.hand.includes(49)){
        const stop=yield* this.ask(i,'net','Prevent losing a life?',[true,false],
          {detail:hit.reason+' would cost you a life.',source:49});
        if(stop){yield* this.play(i,49,{net:true});continue}
      }
      p.hp--;
      for(let k=0;k<this.pacts.length;k++){
        const [a,b]=this.pacts[k];
        if(a===i&&this.alive(b)&&!used.includes(k)){
          queue.push({i:b,reason:'Blood Pact',ghoul:false,used:[...used,k]});
        }
      }
      if(!p.hp){this.discard.push(...p.hand.splice(0));p.pos=-1;p.brave=true}
      yield* this.beat(i,this.name(i)+' lost a life to '+hit.reason+'.'+(p.hp?'':i?' '+p.name+' is out.':' You are out.'),null,null,{hurt:true});
    }
  }
  *move(i,who,n,opts={}){
    if(!this.alive(i)||this.over||who>=0&&!this.alive(who))return;
    const {exact=false,optional=false,reason='Movement'}=opts;
    const start=who<0?this.ghoul:this.p[who].pos;
    const paths=routes(this,who,n,exact), choices=[...paths.keys()];
    if(optional&&!choices.includes(start))choices.push(start);
    if(!choices.length||choices.length===1&&choices[0]===start){
      this.add(i,reason+' · No different space is reachable.');return;
    }
    const label=who<0?'Move the Ghoul':who===i?'Move your token':'Move '+this.name(who);
    const end=yield* this.ask(i,'move',label,choices,{
      who,n,start,reason,paths,exact,optional,detail:reason+' · '+(exact?'Exactly ':'Up to ')+n+(n===1?' space':' spaces')+'.'
    });
    if(end===start){this.add(i,this.name(i)+' stayed put for '+reason+'.');return}
    this.trail={from:start,path:paths.get(end),who};
    if(who<0)this.ghoul=end;else this.p[who].pos=end;
    yield* this.beat(i,(who<0?'The Ghoul':this.name(who))+' moved to '+coord(end)+'.',null,null,{move:true});
    this.trail=null;
  }
  *chooseTarget(i,ids,detail){
    if(!ids.length){this.add(i,'No eligible player for '+detail+'.');return null}
    return yield* this.ask(i,'target','Choose a player',ids,{detail});
  }
  *guess(i,reason){
    const g=yield* this.ask(i,'guess','Guess the die roll',DICE,{detail:reason});
    const d=this.roll();
    yield* this.beat(i,this.name(i)+' guessed '+g+' and rolled '+d+'. '+(d===g?'Correct!':'No match.'),null,[d]);
    return d===g?d:0;
  }
  *reveal(ids,reason){
    // Store all decisions off the public board until the final commit.
    const choices=[];
    for(const i of ids){
      if(!this.p[i].hand.length)continue;
      const c=yield* this.ask(i,'chooseCard','Choose a card to reveal',this.p[i].hand.slice(),
        {owner:i,detail:reason+' · Everyone reveals together',purpose:reason==='Reaper’s Toll'?'reaper':'match',casting:this.caster});
      choices.push({i,c});
    }
    this.revealed=choices;
    if(choices.length)this.add(-1,choices.map(a=>this.name(a.i)+' · '+title(a.c)).join(' / '));
    yield* this.beat(-1,choices.map(({i,c})=>this.name(i)+' · '+card(c).glyph).join('  /  ')||'No cards to reveal.',null,null,{reveal:true});
    this.revealed=[];
    return choices;
  }
  *brave(i){
    const p=this.p[i];
    if(!p.hp||p.brave||this.over)return;
    p.brave=true;
    yield* this.beat(i,this.name(i)+' chose to Be Brave.');
    for(const j of this.order(i)){
      if(!this.alive(j)||this.p[j].brave||!this.p[j].mirror||!p.hand.length||this.over)continue;
      const k=yield* this.ask(j,'borrow','Play a face-down card from '+(i?this.owner(i):'your')+' pile?',[-1,...range(p.hand.length)],
        {detail:'Myndraeth · Choose a card by its back.',victim:i});
      if(k<0)continue;
      const c=this.take(i,p.hand[k]);this.p[j].hand.push(c);
      yield* this.play(j,c,{forced:true});
    }
  }
  *applyEffect(n){
    this.effect=n;
    if(n===1)for(const i of this.order(Math.max(this.turn,0)))yield* this.discardCards(i,2,'Ghoul effect');
  }
  *startRound(){
    this.round++;this.phase=1;this.ghoul=-1;this.effect=0;this.turn=-1;this.dice=[];this.last=null;
    this.whispers=[];this.grips=[];this.pacts=[];this.attackList=[];
    this.roundStart=this.p.map(p=>p.hp);
    for(const p of this.p) Object.assign(p,{brave:false,noDraw:false,second:false,immune:false,portal:false,mirror:false});
    yield* this.pause('Summon the Ghoul','Roll both dice',{detail:'The first die sets the column. The second sets the row.',roll:2});
    while(true){
      this.roll(2);const [a,b]=this.dice;
      const n=(a-1)+6*(b-1);
      if(!this.occupied().has(n)){this.ghoul=n;break}
      yield* this.beat(-1,coord(n)+' is occupied. Roll again.',null,[a,b]);
    }
    yield* this.beat(-1,'The Ghoul appeared at '+coord(this.ghoul)+'.',null,this.dice);
    this.phase=2;
    yield* this.pause('Roll the Ghoul effect','Roll for effect',{detail:'The eight surrounding spaces are always dangerous.',roll:1});
    const d=this.roll();this.effect=d;
    yield* this.beat(-1,EFFECTS[d]+'. '+EXPLAIN[d],null,[d]);
    yield* this.applyEffect(d);
    this.phase=3;
    const min=Math.min(...this.living.map(i=>this.p[i].hp));
    let tied=this.living.filter(i=>this.p[i].hp===min);
    while(tied.length>1){
      const r=tied.map(()=>this.die()), high=Math.max(...r);
      const s=tied.map((i,j)=>this.name(i)+' '+r[j]).join('  ·  ');
      tied=tied.filter((i,j)=>r[j]===high);
      yield* this.beat(-1,'First player roll — '+s+(tied.length>1?'. Tie, roll again.':'.'),null,r);
    }
    this.turn=tied[0];this.add(this.turn,this.name(this.turn)+(this.turn?' goes':' go')+' first.');
  }
  *attack(){
    this.phase=4;this.turn=-1;
    this.attackList=this.living.filter(i=>this.danger(i));
    const hits=[];
    if(!this.attackList.length){yield* this.beat(-1,'Everyone is out of reach.');return}
    for(const i of this.attackList){
      if(!i)yield* this.pause('Survive the Ghoul','Roll to survive',{detail:'Roll a six to escape. Any other result costs you one life.',roll:1});
      const n=this.roll();if(n!==6)hits.push(i);
      yield* this.beat(i,this.name(i)+' rolled '+n+(n===6?' and escaped!':' and took a hit.'),null,[n]);
    }
    yield* this.damage(hits,'the Ghoul',true);
  }
  *prepare(){
    this.phase=5;
    this.discard.push(...this.table.splice(0).map(x=>x.c));
    for(const p of this.p)p.played=[];
    for(const i of this.living)this.draw(i,5-this.p[i].hand.length);
    this.add(-1,'Played cards discarded. Hands replenished where allowed.');
    yield* this.pause('Round '+this.round+' complete','Next round',{detail:'The Ghoul will appear in a new location.',summary:true});
  }
  *run(){
    for(let n=0;n<5;n++)for(const i of this.living)this.draw(i);
    for(const i of this.living){
      const tiles=TILES.filter(t=>!this.occupied().has(t));
      const pos=yield* this.ask(i,'place','Choose your starting space',tiles,{detail:'Select an empty tile in the crypt. You can check your cards first.'});
      this.p[i].pos=pos;this.add(i,this.name(i)+' started at '+coord(pos)+'.');
    }
    while(!this.over){
      yield* this.startRound();
      while(!this.over){
        const i=this.turn;
        for(const owner of this.grips.slice()){
          if(!this.alive(i)||this.over)break;
          const n=this.roll();
          yield* this.beat(i,'Puppet Grip · '+this.name(i)+' rolled '+n+'.',12,[n]);
          if(n===1)yield* this.damage([i],'Puppet Grip');
        }
        if(this.alive(i)&&!this.over&&!this.p[i].brave)yield* this.action(i);
        const next=this.order(i+1).find(j=>!this.p[j].brave);
        if(next===undefined)break;
        this.turn=next;
      }
      if(!this.over)yield* this.attack();
      if(!this.over)yield* this.prepare();
    }
    this.phase=6;this.turn=-1;this.outcome=this.living.length?this.living[0]:-1;
    this.add(-1,this.outcome===-1?'No one survived.':this.name(this.outcome)+' won the game.');
    yield {kind:'end',i:-1};
  }
}
