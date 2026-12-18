// Strategies never sample future rolls or inspect the draw pile. This view
// exposes only public state, the decision maker's hand and prompted choices.
function publicView(game,i){
  const p=game.p.map(a=>({
    id:a.id, count:a.hand.length, hp:a.hp, pos:a.pos, brave:a.brave,
    portal:a.portal, immune:a.immune, second:a.second, mirror:a.mirror,
    noDraw:a.noDraw, hand:i===a.id?a.hand.slice():null
  }));
  return {p,ghoul:game.ghoul,effect:game.effect,last:game.last,
    level:game.config.level,rand:game.think,grips:game.grips.length,
    seen:[...game.discard,...game.table.map(x=>x.c)],occupied:()=>game.occupied()};
}
function ai(game,q){
  const {i,opts,kind,source}=q;
  if(!opts||opts.length===1)return 0;
  const g=publicView(game,i),me=g.p[i],all=g.p.filter(a=>a.hp),
    others=all.filter(p=>p.id!==i),active=others.filter(p=>!p.brave),
    danger=hazard(g,me.pos,i),rng=g.rand,level=g.level;
  const random=()=>Math.floor(rng()*opts.length);
  function best(fn,noise=0.5){
    let top=-Infinity,k=0;
    opts.forEach((o,j)=>{
      const score=fn(o)+rng()*noise*[4.5,1.3,0.32][level];
      if(score>top){k=j;top=score}
    });
    return k;
  }
  const power=idx=>{
    const d=card(idx);
    if(!d)return 0;
    if(isWild(idx))return 11;
    const same=me.hand.filter(c=>c!==idx&&matches(idx,c)).length;
    return (d.m?2+d.m/2:0)+({2:4,3:7,6:6,8:4,9:3,12:3,15:4,16:4,18:3,21:4,22:4,
      25:2,27:1,29:4,31:4,32:2,34:1,37:4,39:7,40:4,42:2,44:2,46:1,49:5,50:1}[d.face]||0)+same*0.7;
  };
  const priority=p=>p.hp*0.32+(p.hp===1?1.8:0)+(p.brave?0.85:0);
  const safeValue=me.hp===1?23:13;
  function impact(gh,e=g.effect,self=me.pos,override=null,otherPos=null){
    let s=hazard(g,self,i,gh,e)?-safeValue:0;
    for(const a of others){
      const t=a.id===override?otherPos:a.pos;
      if(hazard(g,t,a.id,gh,e))s+=2.8+priority(a)+(a.brave?2:0);
      else if(!a.immune)s+=0.1*(6-dist(gh,t));
    }
    return s;
  }
  const now=impact(g.ghoul);
  function escape(n,wrap=false){
    return [...routes(g,i,n,false,wrap).keys()].some(t=>!hazard(g,t,i));
  }
  function cardScore(idx,copy=false){
    if(idx==null)return -1;
    const d=card(idx), f=d.face;
    const mv=d.m&&danger&&escape(d.m,f===42)?safeValue:0;
    let score=0;
    switch(f){
      case 0:case 49:return -25;
      case 2:score=Math.max(...DICE.filter(n=>n!==g.effect).map(n=>impact(g.ghoul,n)-now+(n===1&&me.count<=2?1:0)));break;
      case 3:score=active.length||me.count>1?4.4:0;break;
      case 6:score=Math.max(...[...routes(g,-1,7).keys()].map(t=>impact(t)-now));break;
      case 8:score=active.some(p=>!p.immune&&!hazard(g,p.pos,p.id))?6:0;break;
      case 9:score=Math.max(...[me,...active].map(a=>impact(a.pos,g.effect,a.id===i?g.ghoul:me.pos,a.id,g.ghoul)-now));break;
      case 12:score=active.length&&(me.hp>1||me.count===1)?2.3*active.length-0.5:0;break;
      case 15:score=!copy&&g.last&&g.last.effect!=null?cardScore(g.last.effect,true):0;break;
      case 16:score=others.some(a=>a.count)?4.3+others.length:0;break;
      case 18:score=active.some(a=>a.count)?3.9:0;break;
      case 21:score=active.some(a=>a.count&&!hazard(g,a.pos,a.id))?4.1:0;break;
      case 22:score=me.noDraw?0:3.9;break;
      case 25:score=active.some(a=>a.count)?4:0;break;
      case 27:score=active.some(a=>a.count)?2.4:0;break;
      case 29:score=me.noDraw?0:me.count<=2?6:3;break;
      case 31:score=me.noDraw?0:me.count===1?5:2.1;break;
      case 32:score=me.count<=1||me.hp>=Math.max(...others.map(p=>p.hp))?others.length*1.5:0;break;
      case 34:score=active.length?1:danger?2:0;break;
      case 37:score=active.length?(danger||g.grips?6:1.9):0;break;
      case 39:score=6+others.length;break;
      case 40:score=3+others.filter(a=>a.count<2).length;break;
      case 42:score=!me.portal?1.25:0;break;
      case 44:score=0;break;
      case 46:score=me.hp<5&&active.some(a=>a.count)&&me.count>1?3.3:0;break;
      case 50:score=me.hp<5&&(me.hp>1||me.hand.includes(49))?1.5:0;break;
    }
    if(!copy)score+=mv;
    if(!copy&&me.hand.filter(a=>matches(idx,a)).length>=3)score-=1.4;
    return score;
  }
  switch(kind){
    case 'place':
      return best(t=>Math.min(5,...others.filter(p=>p.pos>=0).map(p=>taxi(t,p.pos)))*0.4-
        (edge(t)?1.9:0)+dist(t,14)*0.12,2);
    case 'move':
      if(q.who===-1)return best(t=>impact(t),0.3);
      return best(t=>{
        let v=hazard(g,t,i)?-safeValue:0;
        if(!edge(t))v+=0.7;
        v+=dist(t,g.ghoul)*0.32;
        if(me.second)for(const a of others)if(!a.immune&&attacks(a.pos,t,g.effect))v+=4;
        if(t===q.start)v+=0.15;
        return v;
      },0.6);
    case 'lure':return best(t=>neighbours(t,false).filter(t=>g.occupied().has(t)).length+(edge(t)?0.5:0));
    case 'action':
      if(!level&&rng()<0.14&&(!danger||rng()<0.2))return opts.length-1;
      return best(a=>{
        if(a.inv){
          const v=[14+others.length,active.length&&me.count>=4?10:1,15,18+others.filter(p=>p.hp<=2).length*5,(5-me.hp)*7+(danger?13:0)][a.inv.glyph];
          return v-a.inv.cards.reduce((s,x)=>s+power(x)/15,0);
        }
        if(a.brave||a.skip)return danger?0.45:1.5+g.grips*1.8+(me.hp===1?1:0);
        const value=cardScore(a.c);
        return value<=0?-4:value;
      },1.5);
    case 'target':{
      const f=card(source).face;
      return best(j=>{
        const a=g.p[j],h=hazard(g,a.pos,j),t=priority(a);
        if(q.gift)return -a.hp-a.count/2;
        if(f===9)return impact(a.pos,g.effect,j===i?g.ghoul:me.pos,j,g.ghoul)+(j===i?-0.4:0);
        if(f===34&&j===i&&danger)return 11;
        if(j===i)return -12;
        if(f===8)return (h||a.immune?-5:6)+t;
        if(f===21)return a.count+(h?-4:4);
        if(f===34)return (h?-3:3)+t;
        if(f===25||f===27)return t+(a.count===1?2:0)+(a.count?3:-3);
        return t;
      },1);
    }
    case 'timing':return opts.indexOf(card(source).face===34&&danger&&escape(q.steps)?'before':'after');
    case 'chooseCard':
      switch(q.purpose){
        case 'steal':case 'keep':case 'deny':return best(power);
        case 'match':return best(c=>isWild(c)?(q.casting===i?10:-10):0);
        case 'reaper':return best(c=>isWild(c)?-30:-power(c)*0.1+g.seen.filter(x=>card(x).g===card(c).g).length/3);
        case 'give':case 'bind':case 'discard':return best(c=>-power(c));
        default:return random();
      }
    case 'effect':return best(n=>impact(g.ghoul,n)+(n===1&&me.count<2?1.3:0));
    case 'net':return 0;
    case 'higher':return level===0&&rng()<0.33?random():q.value>3?1:0;
    case 'guess':return random();
    case 'glyph':return best(n=>-[...g.seen,...me.hand].filter(x=>card(x).g===n).length,1.5);
    case 'repeat':return cardScore(source,true)>0?0:1;
    case 'borrow':return 1+Math.floor(rng()*(opts.length-1));
    default:return 0;
  }
}
