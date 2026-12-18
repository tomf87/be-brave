class Crypt extends Game {
  *action(i,extra=false){
    const p=this.p[i];
    if(!p.hp||p.brave||this.over)return;
    const opts=p.hand.filter(c=>c!==49).map(c=>({c}));
    if(!extra)for(const inv of invocations(p.hand))opts.push({inv});
    opts.push(extra?{skip:true}:{brave:true});
    if(extra&&opts.length===1)return;
    const a=yield* this.ask(i,'action',extra?'Play another card?':'Your turn',opts,{extra,
      detail:extra?'Rummage Around matched your glyph.':'Play a card or be brave to finish your round.'});
    if(a.inv)yield* this.invoke(i,a.inv);
    else if(a.brave)yield* this.brave(i);
    else if(!a.skip)yield* this.play(i,a.c);
  }
  commit(i,c,inv=false){
    this.take(i,c);this.p[i].played.push(c);this.table.push({i,c,inv});
  }
  *invoke(i,inv){
    const {cards,glyph}=inv,p=this.p[i];
    for(const c of cards)this.commit(i,c,true);
    this.last=null;
    yield* this.beat(i,this.name(i)+' invoked '+GLYPHS[glyph]+'.',null,null,{glyph});
    switch(glyph){
      case 0:
        for(const j of this.order(i+1).filter(j=>j!==i)){
          this.p[j].noDraw=true;
          if(!this.p[j].hand.length)continue;
          const c=yield* this.ask(i,'chooseCard','Steal a card',this.p[j].hand.slice(),{
            purpose:'steal',detail:'Planar Crest · '+this.owner(j)+' hand',owner:j});
          p.hand.push(this.take(j,c));this.add(i,this.name(i)+' stole a card from '+(j?this.name(j):'you')+'.');
        }
        break;
      case 1:p.mirror=true;break;
      case 2:p.second=true;this.draw(i,4);break;
      case 3:{
        const others=this.order(i+1).filter(j=>j!==i);
        const more=others.filter(j=>this.p[j].hp>p.hp);
        yield* this.damage([...others,...more],'Sombra');break;
      }
      case 4:this.heal(i,5);p.immune=true;break;
    }
  }
  *play(i,c,flags={}){
    if(!this.alive(i)||(this.over&&!flags.net)||this.p[i].brave)return;
    const p=this.p[i], original=card(c), prior=this.last;
    const effect=original.face===15?(prior&&prior.effect!=null?prior.effect:null):c;
    // Capture existing listeners at play time. Repeating an effect is not
    // another physical play. An invocation never enters this path.
    const whispers=this.whispers.slice(), mirrors=this.order(i+1).filter(j=>this.p[j].mirror&&!this.p[j].brave);
    this.commit(i,c);this.last={id:c,effect};
    yield* this.beat(i,this.name(i)+' played '+title(c)+'.',c,null,{play:true});
    if(effect!==null){
      if(original.face===15)yield* this.beat(i,'Dark Echoes copied '+title(effect)+'.',effect);
      this.frame.push(effect);
      let before=false;
      const d=card(effect);
      if(d.m&&d.face!==44){
        before=(yield* this.ask(i,'timing','When will you move?',['before','after'],{
          detail:'Move up to '+d.m+' spaces before or after '+d.name+'.',steps:d.m
        }))==='before';
      }
      if(before)yield* this.move(i,i,d.m,{reason:d.name});
      yield* this.effectOf(i,effect);
      if(!before&&d.m&&p.hp&&!this.over)yield* this.move(i,i,d.m,{reason:d.name});
      this.frame.pop();
    } else this.add(i,'There is no previous card to copy.');
    for(const j of whispers){
      if(this.over)break;
      if(this.alive(j))yield* this.move(j,-1,2,{exact:true,optional:true,reason:'Ghoulish Whispers'});
    }
    for(const j of mirrors){
      if(this.over||effect===null)break;
      if(!this.alive(j)||this.p[j].brave||card(effect).face===49)continue;
      const yes=yield* this.ask(j,'repeat','Repeat '+title(effect)+'?',[true,false],{
        source:effect,detail:'Myndraeth · Repeat the effect without the movement bonus.'});
      if(yes){
        yield* this.beat(j,this.name(j)+' repeated '+title(effect)+'.',effect);
        this.frame.push(effect);yield* this.effectOf(j,effect);this.frame.pop();
      }
    }
  }
  *effectOf(i,c){
    const p=this.p[i],d=card(c),reason=d.name;
    const other=()=>this.order(i+1).filter(j=>j!==i);
    const target=(onlyOther=false,hasCards=false)=>this.chooseTarget(i,
      this.eligible(i,onlyOther).filter(j=>!hasCards||this.p[j].hand.length),reason);
    switch(d.face){
      case 0:case 44:case 49:break;
      case 2:{
        const e=yield* this.ask(i,'effect','Choose a new Ghoul effect',DICE.filter(n=>n!==this.effect),{detail:reason});
        yield* this.beat(i,this.name(i)+' chose '+EFFECTS[e]+'.',c,[e]);
        yield* this.applyEffect(e);break;
      }
      case 3:this.whispers.push(i);break;
      case 6:{
        const n=this.roll(2);yield* this.beat(i,this.name(i)+' rolled '+n+' for Ghoul’s Hunger.',c,this.dice);
        yield* this.move(i,-1,n,{reason});break;
      }
      case 8:{
        const spots=TILES.filter(t=>dist(this.ghoul,t)===1&&!this.occupied().has(t));
        if(!spots.length)break;
        const j=yield* target(true);if(j===null)break;
        const pos=yield* this.ask(i,'lure','Place '+this.name(j)+' beside the Ghoul',spots,
          {who:j,detail:'Choose an empty space touching the Ghoul.'});
        this.p[j].pos=pos;
        yield* this.beat(i,this.name(j)+' moved to '+coord(pos)+'.',c);
        const n=yield* this.guess(j,reason);
        if(n)yield* this.move(j,j,n,{reason,exact:true,optional:true});
        break;
      }
      case 9:{
        const j=yield* target();if(j===null)break;
        [this.ghoul,this.p[j].pos]=[this.p[j].pos,this.ghoul];
        yield* this.beat(i,this.name(j)+' swapped places with the Ghoul.',c);break;
      }
      case 12:this.grips.push(i);break;
      case 16:{
        const pool=this.pool=[];
        for(const j of other()){
          if(!this.p[j].hand.length)continue;
          const k=yield* this.ask(j,'chooseCard','Give a card to '+(i?this.name(i):'yourself'),this.p[j].hand.slice(),
            {owner:j,detail:reason,purpose:'give'});
          pool.push(this.take(j,k));
        }
        if(!pool.length)break;
        const keep=pool.length===1?pool[0]:yield* this.ask(i,'chooseCard','Choose one card to keep',pool.slice(),
          {detail:reason,purpose:'keep'});
        p.hand.push(...pool.splice(pool.indexOf(keep),1));
        const recipients=this.eligible(i,true);
        if(pool.length&&recipients.length){
          const give=pool.length===1?pool[0]:yield* this.ask(i,'chooseCard','Choose a card to give away',pool.slice(),
            {detail:reason,purpose:'give'});
          const j=yield* this.ask(i,'target','Who receives '+title(give)+'?',recipients,{detail:reason,gift:true});
          this.p[j].hand.push(...pool.splice(pool.indexOf(give),1));
        }
        this.discard.push(...pool.splice(0));this.add(i,'Thought Steal resolved.');break;
      }
      case 18:{
        const j=yield* target(true,true);if(j===null)break;
        const gift=yield* this.ask(j,'chooseCard','Give a card to '+this.name(i),this.p[j].hand.slice(),
          {owner:j,detail:'Ritual Bind · '+this.name(i)+' will play it immediately.',purpose:'bind'});
        p.hand.push(this.take(j,gift));yield* this.play(i,gift,{forced:true});break;
      }
      case 21:{
        const j=yield* target(false,true);if(j===null)break;
        const a=this.p[j].hand;
        const random=a[Math.floor(this.random()*a.length)];
        yield* this.play(j,random,{forced:true});
        if(this.alive(j)&&!this.p[j].brave&&!this.over){
          yield* this.move(j,j,6,{reason});yield* this.brave(j);
        }
        break;
      }
      case 22:{
        const g=yield* this.ask(i,'glyph','Declare a glyph',SUITS,{detail:'Draw a matching card to play again.'});
        const [a]=this.draw(i);
        if(a!==undefined){
          const success=isWild(a)||card(a).g===g;
          yield* this.beat(i,this.name(i)+' declared '+GLYPHS[g]+(success?' and matched!':' and missed.'),i?null:a);
          if(success)yield* this.action(i,true);
        }
        break;
      }
      case 25:{
        const j=yield* target(false,true);if(j===null)break;
        const a=yield* this.ask(i,'chooseCard','Discard a card from '+(j?this.owner(j):'your')+' hand',this.p[j].hand.slice(),
          {owner:j,detail:reason,purpose:j===i?'discard':'deny'});
        this.discard.push(this.take(j,a));yield* this.beat(i,this.name(j)+' discarded '+title(a)+'.',a);break;
      }
      case 27:{
        const j=yield* target();if(j===null)break;
        if(yield* this.guess(j,reason))this.draw(j);else yield* this.discardCards(j,1,reason);break;
      }
      case 29:yield* this.discardCards(i,1,reason);this.draw(i,2);break;
      case 31:{
        const shown=[];
        for(const j of this.order(i)){
          const [a]=this.draw(j);if(a!==undefined)shown.push({i:j,c:a});
        }
        const own=shown.find(a=>a.i===i);
        let n=0;
        if(own)for(const x of shown)if(x.i!==i&&matches(x.c,own.c))n+=isWild(x.c)?2:1;
        this.revealed=shown;
        if(shown.length)this.add(i,shown.map(a=>this.name(a.i)+' · '+title(a.c)).join(' / '));
        yield* this.beat(i,'Crypt’s Blessing · '+n+' extra '+(n===1?'card':'cards')+' for '+(i?this.name(i):'you')+'.',c,null,{reveal:true});
        this.revealed=[];if(n)this.draw(i,n);break;
      }
      case 32:{
        this.caster=i;
        const chosen=yield* this.reveal(this.order(i),reason);
        const hit=chosen.filter(a=>chosen.some(b=>b.i!==a.i&&matches(a.c,b.c)));
        for(const x of hit)this.discard.push(this.take(x.i,x.c));
        if(!hit.length)this.add(i,'No glyphs matched.');
        yield* this.damage(hit.map(a=>a.i),reason);break;
      }
      case 34:{
        const j=yield* target();if(j===null)break;
        const n=this.roll();yield* this.beat(j,this.name(j)+' rolled '+n+' for Crypt Stalker.',c,[n]);
        if(n===1)yield* this.damage([j],reason);else yield* this.move(j,j,n,{reason,exact:true});break;
      }
      case 37:{
        const j=yield* target();if(j===null)break;
        this.pacts.push([i,j]);yield* this.beat(i,this.name(i)+' made a Blood Pact with '+(j?this.name(j):'you')+'.',c);break;
      }
      case 39:{
        let n=this.roll();yield* this.beat(i,'Crimson Roulette starts on '+n+'.',c,[n]);
        for(const j of other()){
          if(!this.alive(j)||this.over)continue;
          const call=yield* this.ask(j,'higher','Higher or lower than '+n+'?',['Higher','Lower'],
            {detail:'Crimson Roulette · A tie also costs a life.',value:n});
          const v=this.roll(),ok=call==='Higher'?v>n:v<n;
          yield* this.beat(j,this.name(j)+' called '+call.toLowerCase()+' and rolled '+v+'.',c,[v]);
          n=v;if(!ok)yield* this.damage([j],reason);
        }
        break;
      }
      case 40:{
        for(const j of other()){
          if(!this.alive(j)||this.over)continue;
          const n=this.roll();yield* this.beat(j,this.name(j)+' rolled '+n+' for Ghoul’s Bargain.',c,[n]);
          if(n<3){
            if(this.p[j].hand.length<n)yield* this.damage([j],reason);
            else yield* this.discardCards(j,n,reason);
          }
        }
        break;
      }
      case 42:p.portal=true;break;
      case 46:{
        if(!p.hand.length)break;
        const j=yield* target(true,true);if(j===null)break;
        this.caster=i;
        const pair=yield* this.reveal([i,j],reason);
        if(pair.length===2&&matches(pair[0].c,pair[1].c))this.heal(i);
        else this.add(i,'The glyphs did not match.');
        break;
      }
      case 50:{
        const n=this.roll();yield* this.beat(i,this.name(i)+' rolled '+n+' for Fate’s Gambit.',c,[n]);
        if(n<4)yield* this.damage([i],reason);else this.heal(i);break;
      }
      default:throw Error('Unknown card '+d.name);
    }
  }
}
