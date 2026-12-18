// Position 0 is printed column 1, row 1. The display inverts the y axis.
const X=n=>n%6, Y=n=>Math.floor(n/6);
const coord=n=>'('+ (X(n)+1) +', '+ (Y(n)+1) +')';
const edge=n=>X(n)===0||X(n)===5||Y(n)===0||Y(n)===5;
const dist=(a,b)=>Math.max(Math.abs(X(a)-X(b)),Math.abs(Y(a)-Y(b)));
const taxi=(a,b)=>Math.abs(X(a)-X(b))+Math.abs(Y(a)-Y(b));
function attacks(at,ghoul,effect){
  if(at<0||ghoul<0||at===ghoul) return false;
  return dist(at,ghoul)<=(effect===2?2:1) ||
    (effect===3&&edge(at)) || (effect===4&&X(at)===X(ghoul)) ||
    (effect===5&&Y(at)===Y(ghoul));
}
function neighbours(at,portal) {
  const x=X(at), y=Y(at), list=[];
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const u=x+dx, v=y+dy;
    if(portal||(u>=0&&u<6&&v>=0&&v<6)) list.push((u+6)%6+6*((v+6)%6));
  }
  return list;
}
// One layer per step. Exact moves may retrace a path. Optional bonuses can
// finish on any layer, with a shortest valid path retained for the display.
function routes(game,who,n,exact=false,wrap=false){
  const start=who<0?game.ghoul:game.p[who].pos;
  const blocked=game.occupied();blocked.delete(start);
  const portal=who>=0&&(wrap||game.p[who].portal);
  let layer=new Map([[start,[]]]),all=new Map(layer);
  for(let step=1;step<=n;step++){
    let next=new Map();
    for(const [a,path] of layer) for(const b of neighbours(a,portal)){
      if(blocked.has(b)||next.has(b)) continue;
      const dest=path.concat(b);next.set(b,dest);
      if(!all.has(b)) all.set(b,dest);
    }
    layer=next;
  }
  return exact?layer:all;
}
function hazard(game,pos,who=-1,ghoul=game.ghoul,effect=game.effect) {
  if(ghoul<0||pos<0||(game.p[who]&&game.p[who].immune)) return false;
  return attacks(pos,ghoul,effect)||game.p.some(p=>p.id!==who&&p.hp&&p.second&&attacks(pos,p.pos,effect));
}
function clockwise(total,start){
  return range(total).map(x=>(start+x)%total);
}
function randomStream(seed) {
  let a=seed>>>0;
  return function(){
    a=(a+0x6D2B79F5)>>>0;
    let t=Math.imul(a^(a>>>15),1|a);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
