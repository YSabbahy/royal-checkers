
var P=1,A=-1,WIN=100000,LD=0,dl=0;
function KR(s){return s>0?0:7}
function initB(){var b=Array(64).fill(0);for(var i=0;i<64;i++){var r=i>>3,c=i&7;if((r+c)&1){if(r<3)b[i]=-1;else if(r>4)b[i]=1}}return b}
function dirs(p){return Math.abs(p)==2?[[-1,-1],[-1,1],[1,-1],[1,1]]:(p>0?[[-1,-1],[-1,1]]:[[1,-1],[1,1]])}
function jumps(b,s,from,path,cs,out){var p=b[path[0]],f=false,D=dirs(p);
 for(var k=0;k<D.length;k++){var dr=D[k][0],dc=D[k][1],r=from>>3,c=from&7,lr=r+2*dr,lc=c+2*dc;if(lr<0||lr>7||lc<0||lc>7)continue;
  var m=(r+dr)*8+c+dc,l=lr*8+lc;
  if(b[m]*s<0&&cs.indexOf(m)<0&&(b[l]==0||l==path[0])){f=true;var np=path.concat([l]),nc=cs.concat([m]);
   if(Math.abs(p)==1&&lr==KR(s))out.push({p:np,c:nc});else jumps(b,s,l,np,nc,out)}}
 if(!f&&cs.length)out.push({p:path,c:cs})}
function gen(b,s){var caps=[],i;for(i=0;i<64;i++)if(b[i]*s>0)jumps(b,s,i,[i],[],caps);if(caps.length)return caps;
 var mv=[];for(i=0;i<64;i++)if(b[i]*s>0){var r=i>>3,c=i&7,D=dirs(b[i]);for(var k=0;k<D.length;k++){var nr=r+D[k][0],nc=c+D[k][1];if(nr>=0&&nr<8&&nc>=0&&nc<8&&!b[nr*8+nc])mv.push({p:[i,nr*8+nc],c:[]})}}return mv}
function app(b,m){var n=b.slice(),e=m.p[m.p.length-1],p=n[m.p[0]];n[m.p[0]]=0;m.c.forEach(function(x){n[x]=0});if(Math.abs(p)==1&&(e>>3)==KR(p))p*=2;n[e]=p;return n}
function ev(b){var v=0;for(var i=0;i<64;i++){var p=b[i];if(!p)continue;var s=p>0?1:-1,r=i>>3,c=i&7,x=Math.abs(p)==2?180:100;if(Math.abs(p)==1)x+=(s>0?7-r:r)*4;x+=(3.5-Math.abs(c-3.5))*2+(3.5-Math.abs(r-3.5));v+=s*x}return v}
function nm(b,s,d,a,be,ply){if(Date.now()>dl)throw 0;var ms=gen(b,s);if(!ms.length)return -WIN+ply;if(d<=0&&(!ms[0].c.length||ply>30))return s*ev(b);
 ms.sort(function(x,y){return y.c.length-x.c.length});var best=-1e9;for(var k=0;k<ms.length;k++){var v=-nm(app(b,ms[k]),-s,d-1,-be,-a,ply+1);if(v>best)best=v;if(v>a)a=v;if(a>=be)break}return best}
function think(b,s,md,ms){dl=Date.now()+ms;var mv=gen(b,s),best=mv[0];LD=0;if(mv.length==1)return best;
 for(var d=1;d<=md;d++){try{var bv=-1e9,bm=null,a=-1e9;for(var k=0;k<mv.length;k++){var v=-nm(app(b,mv[k]),-s,d-1,-1e9,-a,1);if(v>bv){bv=v;bm=mv[k]}if(v>a)a=v}
  best=bm;LD=d;mv.splice(mv.indexOf(bm),1);mv.unshift(bm);if(bv>WIN/2)break}catch(e){break}}return best}

export {P,A,initB,gen,app,ev,think};
export function getLD(){return LD}
