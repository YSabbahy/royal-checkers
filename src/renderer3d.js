import * as THREE from 'three';
const hx=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
const mx=(a,b,t)=>{t=Math.max(0,Math.min(1,t));return a.map((v,i)=>v+(b[i]-v)*t)};
const hexOf=a=>"#"+a.map(v=>("0"+Math.round(Math.max(0,Math.min(1,v))*255).toString(16)).slice(-2)).join("");
const clr=h=>{const c=hx(h);return new THREE.Color(c[0],c[1],c[2])};
/* ---------------- mesh builder + lathe (renderer3d.py; python z-up -> three y-up) ---------------- */
function MB(){this.p=[];this.n=[];this.c=[];this.i=[]}
MB.prototype.v=function(p,n,c){this.p.push(p[0],p[2],-p[1]);this.n.push(n[0],n[2],-n[1]);this.c.push(c[0],c[1],c[2]);return this.p.length/3-1};
MB.prototype.q=function(a,b,c,d){this.i.push(a,b,c,a,c,d)};
MB.prototype.geo=function(){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(this.p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(this.n,3));g.setAttribute("color",new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g};
function lathe(m,strips,segs,off){off=off||[0,0,0];
 for(const pts of strips){const n=pts.length,sn=[];
  for(let i=0;i<n-1;i++){const dr=pts[i+1][0]-pts[i][0],dz=pts[i+1][1]-pts[i][1],ln=Math.hypot(dr,dz)||1;sn.push([dz/ln,-dr/ln])}
  const pn=[];for(let i=0;i<n;i++){const a=i>0?sn[i-1]:null,b=i<n-1?sn[i]:null;let nr,nz;if(a&&b){nr=a[0]+b[0];nz=a[1]+b[1]}else{[nr,nz]=a||b}const ln=Math.hypot(nr,nz)||1;pn.push([nr/ln,nz/ln])}
  const rings=[];
  for(let i=0;i<n;i++){const [r,z,col]=pts[i],ring=[];for(let k=0;k<=segs;k++){const a=2*Math.PI*k/segs,ct=Math.cos(a),st=Math.sin(a);ring.push(m.v([off[0]+r*ct,off[1]+r*st,off[2]+z],[pn[i][0]*ct,pn[i][0]*st,pn[i][1]],col))}rings.push(ring)}
  for(let i=0;i<n-1;i++)for(let k=0;k<segs;k++)m.q(rings[i][k],rings[i][k+1],rings[i+1][k+1],rings[i+1][k])}}
const sphereStrip=(r,col,st)=>{const o=[];for(let i=0;i<=st;i++){const f=-Math.PI/2+Math.PI*i/st;o.push([r*Math.cos(f),r*Math.sin(f),col])}return o};
const PR=.40,PH=.20;
function discStrips(pal,bottom){const R=PR,H=PH,fl=hx(pal.face_light),fd=hx(pal.face_dark),rl=hx(pal.rim_light),rd=hx(pal.rim_dark),ring=hx(pal.ring);
 const rlo=mx(rd,rl,.2),rmid=mx(rd,rl,.55),rhi=mx(rd,rl,.95),bhi=mx(mx(fd,fl,.2),rl,.35),blo=mx(mx(fd,fl,.2),rl,.12),Hf=H-.03;
 const face=r=>mx(fl,fd,Math.pow(Math.min(1,r/.32),1.15)),s=[];
 if(bottom)s.push([[0,0,rd],[R-.03,0,rd]]);
 s.push([[R-.03,0,rlo],[R-.005,.012,rlo],[R,.04,rmid],[R,H-.05,rmid],[R-.006,H-.022,rhi],[R-.03,H,rhi]]);
 s.push([[R-.03,H,rhi],[R-.07,H,rhi]]);s.push([[R-.07,H,bhi],[.31,Hf,blo]]);
 s.push([[.31,Hf,face(.31)],[.25,Hf,face(.25)],[.225,Hf,face(.225)],[.215,Hf-.016,mx(face(.215),[0,0,0],.4)],[.195,Hf-.016,ring],[.185,Hf,face(.185)],[.1,Hf,face(.1)],[0,Hf,face(0)]]);return s}
function buildPiece(pal,king){const m=new MB();lathe(m,discStrips(pal,true),56);
 if(king){lathe(m,discStrips(pal,false),56,[0,0,PH]);const cr=hx(pal.crown),ed=hx(pal.crown_edge),ch=mx(cr,[1,1,1],.35),z0=2*PH-.03,s=1.2;
  lathe(m,[[[.17*s,0,ed],[.17*s,.02*s,ed]],[[.17*s,.02*s,cr],[.17*s,.055*s,cr],[.15*s,.068*s,cr]].map((q,i)=>i==2?[q[0],q[1],ch]:q),[[.15*s,.068*s,ch],[0,.068*s,ch]]],28,[0,0,z0]);
  for(let k=0;k<5;k++){const a=2*Math.PI*k/5,ox=.115*s*Math.cos(a),oy=.115*s*Math.sin(a);
   lathe(m,[[[.05*s,.065*s,cr],[0,.2*s,ch]]],6,[ox,oy,z0]);lathe(m,[sphereStrip(.03*s,mx(ed,[1,1,1],.25),5)],8,[ox,oy,z0+.205*s])}}
 return m.geo()}
function buildFrame(T){const dk=hx(T.frame_dark),md=hx(T.frame_mid),lt=hx(T.frame_light),mdd=mx(md,dk,.3);
 const pf=[[0,-.05,dk],[0,.1,dk],[.06,.2,lt],[.16,.2,md],[.17,.17,dk],[.21,.17,dk],[.22,.2,md],[.5,.2,mdd],[.58,.14,lt],[.58,-.4,mdd],[.68,-.46,dk],[.68,-.6,dk]],m=new MB();
 for(const [[ax,ay],[bx,by],[ox,oy]] of [[[-1,-1],[1,-1],[0,-1]],[[1,-1],[1,1],[1,0]],[[1,1],[-1,1],[0,1]],[[-1,1],[-1,-1],[-1,0]]])
  for(let i=0;i<pf.length-1;i++){const [d0,z0,c0]=pf[i],[d1,z1,c1]=pf[i+1],dd=d1-d0,dz=z1-z0,ln=Math.hypot(dd,dz)||1,nd=-dz/ln,nz=dd/ln,n=[ox*nd,oy*nd,nz],h0=4+d0,h1=4+d1;
   m.q(m.v([ax*h0,ay*h0,z0],n,c0),m.v([bx*h0,by*h0,z0],n,c0),m.v([bx*h1,by*h1,z1],n,c1),m.v([ax*h1,ay*h1,z1],n,c1))}
 for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]])lathe(m,[[[0,0,md],[.2,0,md],[.2,.03,md],[.17,.09,lt],[.1,.14,lt],[0,.16,lt]]],20,[sx*4.36,sy*4.36,.2]);
 return m.geo()}
function buildTable(T){const bt=hx(T.bg_top),bb=hx(T.bg_bottom),ac=hx(T.accent_dim),glow=mx(mx(bt,ac,.18),[1,1,1],.04),c0=mx(glow,[1,1,1],.02),c1=mx(bt,ac,.1),c2=mx(bt,bb,.55),m=new MB();
 lathe(m,[[[60,0,bb],[30,0,bb],[16,0,c2],[8,0,c1],[0,0,c0]]],48,[0,0,-.6]);return m.geo()}
function tileCanvas(T,kind,variant,size){const cv=document.createElement("canvas");cv.width=cv.height=size;const x=cv.getContext("2d"),id=x.createImageData(size,size),d=id.data,c=(size-1)/2,k=72/size,
 rgb=h=>hx(h).map(v=>v*255),W=[255,255,255],B=[0,0,0];let base,hi,vein;
 if(kind=="d"){base=rgb(T.sq_dark);hi=rgb(T.sq_dark_hi)}else{base=rgb(T.sq_light);vein=rgb(T.sq_light_vein)}
 const ox=variant*37,oy=variant*53,L=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,t)));
 for(let y=0;y<size;y++)for(let X=0;X<size;X++){const dx=(X-c)/c,dy=(y-c)/c,rr=Math.min(1,Math.hypot(dx,dy));let col;
  if(kind=="d"){col=L(hi,base,Math.pow(rr,.8));const sh=Math.max(0,1-Math.abs(X+y-size*.75)/(size*.22));col=L(col,W,.035*sh)}
  else{const XX=X*k+ox,YY=y*k+oy,nz=Math.sin(XX*.21+1.3)*Math.sin(YY*.17+.7)+.5*Math.sin((XX+YY)*.33),v=Math.abs(Math.sin((XX*.7+YY*.4)*.09+2.2*nz));col=L(base,vein,Math.pow(1-v,5)*.9);col=L(col,B,.28*rr*rr)}
  if(X==0||y==0||X==size-1||y==size-1)col=L(col,B,.45);
  const o=(y*size+X)*4;d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=255}
 x.putImageData(id,0,0);return cv}
function boardTexture(T){const t=64,cv=document.createElement("canvas");cv.width=cv.height=t*8;const x=cv.getContext("2d"),dk=tileCanvas(T,"d",0,t),lt=[0,1,2,3].map(v=>tileCanvas(T,"l",v,t));
 for(let r=0;r<8;r++)for(let c=0;c<8;c++)x.drawImage((r+c)%2==1?dk:lt[(r*3+c)%4],c*t,r*t);
 const tx=new THREE.CanvasTexture(cv);tx.anisotropy=8;tx.minFilter=THREE.LinearMipmapLinearFilter;return tx}
function labelTex(ch,col){const cv=document.createElement("canvas");cv.width=cv.height=64;const x=cv.getContext("2d");x.font="bold 46px Georgia,serif";x.textAlign="center";x.textBaseline="middle";x.fillStyle=col;x.fillText(ch,32,36);return new THREE.CanvasTexture(cv)}

export {hx,mx,clr,buildPiece,buildFrame,buildTable,boardTexture,labelTex};
