// Finds a way round walls and furniture, on a small grid between two points.
import { hitsWall } from "./world.js";
const CELL=.3,PAD=5;
export function clearLine(a,b,ends=0,blocked=hitsWall){
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/.15);
 for(let i=0;i<=n;i++){const k=i/n;if(k*len<ends||(1-k)*len<ends)continue;if(blocked(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k))return false;}
 return true;
}
export function findPath(from,to,blocked=hitsWall){
 if(clearLine(from,to,0,blocked)||Math.hypot(to[0]-from[0],to[1]-from[1])>30)return [to];
 const x0=Math.min(from[0],to[0])-PAD,z0=Math.min(from[1],to[1])-PAD,W=Math.ceil((Math.abs(to[0]-from[0])+PAD*2)/CELL),H=Math.ceil((Math.abs(to[1]-from[1])+PAD*2)/CELL);
 const id=(x,z)=>Math.round((z-z0)/CELL)*(W+1)+Math.round((x-x0)/CELL),at=k=>[x0+(k%(W+1))*CELL,z0+Math.floor(k/(W+1))*CELL];
 const start=id(...from),end=id(...to),goal=at(end),cost=new Map([[start,0]]),back=new Map(),open=[[0,start]];
 while(open.length){
  let best=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[best][0])best=i;
  const [,k]=open.splice(best,1)[0];if(k===end)break;
  const i=k%(W+1),j=Math.floor(k/(W+1));
  for(let di=-1;di<2;di++)for(let dj=-1;dj<2;dj++){
   const a=i+di,b=j+dj;if(!di&&!dj||a<0||b<0||a>W||b>H)continue;
   const n=b*(W+1)+a,p=at(n);if(n!==end&&blocked(...p))continue;
   const c=cost.get(k)+Math.hypot(di,dj);if(c>=(cost.get(n)??Infinity))continue;
   cost.set(n,c);back.set(n,k);open.push([c+Math.hypot(p[0]-goal[0],p[1]-goal[1])/CELL,n]);
  }
 }
 if(!back.has(end))return [to];
 const cells=[];for(let k=end;k!==start;k=back.get(k))cells.unshift(at(k));cells[cells.length-1]=to;
 // Keep only the corners that matter.
 const out=[];let here=from,i=0;
 while(i<cells.length){let j=cells.length-1;while(j>i&&!clearLine(here,cells[j],0,blocked))j--;out.push(here=cells[j]);i=j+1;}
 return out;
}
