import * as THREE from 'three';
import {P,A,initB,gen,app,ev,think,getLD} from './engine.js';
import {THEMES,LEVELS} from './themes.js';
import {hx,mx,clr,buildPiece,buildFrame,buildTable,boardTexture,labelTex} from './renderer3d.js';
export function createGame(cv,ui){
const ac=new AbortController(),add=(t,e,f,o)=>t.addEventListener(e,f,Object.assign({signal:ac.signal},o||{}));
let raf=0;
/* ---------------- scene ---------------- */
const ren=new THREE.WebGLRenderer({canvas:cv,antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,1,.5,150);
let T=THEMES["Dark Luxury"],themeName="Dark Luxury",world,LG,PG,ov,fx,PRT={},matP,pulses=[],pn={},dying=[],parts=[];
const phong=(sp,sh,o)=>new THREE.MeshPhongMaterial(Object.assign({specular:new THREE.Color(sp,sp,sp),shininess:sh,side:THREE.DoubleSide},o||{}));
function buildWorld(){
 if(world){sc.remove(world);sc.remove(LG)}
 world=new THREE.Group();LG=new THREE.Group();sc.add(world,LG);ren.setClearColor(clr(T.bg_bottom));
 const tb=new THREE.Mesh(buildTable(T),phong(.25*.5,12,{vertexColors:true}));tb.receiveShadow=true;world.add(tb);
 const bd=new THREE.Mesh(new THREE.PlaneGeometry(8,8),phong(.55*.5,48,{map:boardTexture(T)}));bd.rotation.x=-Math.PI/2;bd.receiveShadow=true;world.add(bd);
 const fr=new THREE.Mesh(buildFrame(T),phong(.55*.5,55,{vertexColors:true}));fr.receiveShadow=true;world.add(fr);
 for(let i=0;i<8;i++)for(const side of[-1,1])for(const ax of["x","y"]){const ch=ax=="x"?"ABCDEFGH"[i]:String(8-i),tx=labelTex(ch,side==-1?T.accent:T.accent_dim),
  m=new THREE.Mesh(new THREE.PlaneGeometry(.34,.34),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false})),mid=ax=="x"?i-3.5:3.5-i,off=side*4.36;
  m.rotation.x=-Math.PI/2;m.position.set(ax=="x"?mid:off,.215,ax=="x"?-off:-mid);world.add(m)}
 matP=phong(.85*.5,60,{vertexColors:true});PRT={};
 for(const [s,k] of[[1,"player"],[-1,"ai"]])for(const king of[0,1])PRT[s*(king?2:1)]=buildPiece(T[k],king);
 PG=new THREE.Group();ov=new THREE.Group();fx=new THREE.Group();world.add(PG,ov,fx);
 const ac=hx(T.accent),amb=new THREE.AmbientLight(new THREE.Color(.2+.08*ac[0],.2+.08*ac[1],.22+.08*ac[2]));LG.add(amb);
 const kc=mx([1,1,1],hx(T.accent_light),.22).map(v=>v*.88),key=new THREE.DirectionalLight(new THREE.Color(kc[0],kc[1],kc[2]),1);
 key.position.set(-7,16,10);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-7.5,right:7.5,top:7.5,bottom:-7.5,near:6,far:40});key.shadow.bias=-.0006;LG.add(key);
 const fc=mx(hx(T.accent),[.6,.7,1],.5).map(v=>v*.34),fl=new THREE.DirectionalLight(new THREE.Color(fc[0],fc[1],fc[2]),1);fl.position.set(4.1,5.7,-7.1);LG.add(fl);
 world.traverse(o=>{if(o.isMesh&&o.material&&o.material.map&&o.material.map.image&&o.material.map.image.width==64){}});
ui.theme(T,themeName)}
/* ---------------- state ---------------- */
let board,turn,over,busy,partial,moves,forced,history,lastMove,noprog,reps,anim,hint,result,level=1,statusKey="text",statusText="",lastStats="",clock=0,gid=0;
const Z0=.004,CAM_HOME=[0,56,13.5],camT=CAM_HOME.slice(),camC=[-38,24,24];
const sqn=i=>"ABCDEFGH"[i&7]+(8-(i>>3)),sxz=i=>[(i&7)-3.5,(i>>3)-3.5],smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function setStatus(t,k){k=k||"text";statusKey=k;statusText=t;ui.status(t,T[k]||T.text)}
function counts(){const r=[];for(const s of[1,-1]){let n=0,k=0;board.forEach(p=>{if(p*s>0){n++;if(Math.abs(p)==2)k++}});r.push(n,k)}ui.counts(r)}
function evalBar(){const adv=-ev(board)/100,share=.5+.5*Math.tanh(adv/4);ui.evalBar(share,Math.abs(adv)<.3?"position is balanced":adv>0?"the House leads by "+adv.toFixed(1):"you lead by "+(-adv).toFixed(1))}
function applyTheme(n){if(n==themeName)return;themeName=n;T=THEMES[n];clearFx();buildWorld();sync();redraw();if(over)banner();if(!over)setStatus(statusText,statusKey)}
/* ---------------- pieces & overlays ---------------- */
function sync(){while(PG.children.length)PG.remove(PG.children[0]);pn={};
 for(let i=0;i<64;i++)if(board[i]){const m=new THREE.Mesh(PRT[board[i]],matP),[x,z]=sxz(i);m.position.set(x,Z0,z);m.castShadow=true;PG.add(m);pn[i]=m}counts()}
function om(hex,a,add){return new THREE.MeshBasicMaterial({color:clr(hex),transparent:true,opacity:a,depthWrite:false,side:THREE.DoubleSide,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})}
function flat(g,m,x,y,z){const o=new THREE.Mesh(g,m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.renderOrder=2;ov.add(o);return o}
function addSq(i,hex,a,inset,y){inset=inset==null?.05:inset;const [x,z]=sxz(i),h=.5-inset;return flat(new THREE.PlaneGeometry(2*h,2*h),om(hex,a),x,y||.006,z)}
function addOutline(i,hex,a,th,inset,y){th=th||.045;inset=inset==null?.05:inset;const [x,z]=sxz(i),h=.5-inset,g=new THREE.Group(),m=om(hex,a);
 [[0,-h+th/2,2*h,th],[0,h-th/2,2*h,th],[-h+th/2,0,th,2*h],[h-th/2,0,th,2*h]].forEach(([dx,dz,w,d])=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m);p.rotation.x=-Math.PI/2;p.position.set(dx,0,dz);p.renderOrder=2;g.add(p)});
 g.position.set(x,y||.008,z);ov.add(g);g.userData.m=m;return g}
function addRing(i,ri,ro,hex,a,y){const [x,z]=sxz(i);return flat(new THREE.RingGeometry(ri,ro,44),om(hex,a),x,y||.012,z)}
function cands(){const n=partial.length;return moves.filter(m=>partial.every((q,k)=>m.p[k]==q))}
function redraw(){while(ov.children.length)ov.remove(ov.children[0]);pulses=[];
 if(lastMove)for(const s of lastMove){addSq(s,T.accent,.2);addOutline(s,T.accent_dim,.8,.03)}
 for(const s of partial){addSq(s,T.accent_light,.3);addOutline(s,T.accent,1,.06)}
 if(hint){const pts=hint.map(sxz),root=new THREE.Group(),m=om(T.accent,1);ov.add(root);
  for(let q=0;q<pts.length-1;q++){const a=pts[q],b=pts[q+1],dx=b[0]-a[0],dz=b[1]-a[1],ln=Math.hypot(dx,dz)||1,nd=Math.max(2,Math.floor(ln/.36));
   for(let k=0;k<nd;k++){if(q==pts.length-2&&k==nd-1)continue;const t0=(k+.1)/nd,t1=(k+.65)/nd,g=new THREE.Group(),p=new THREE.Mesh(new THREE.PlaneGeometry(ln*(t1-t0),.085),m);
    p.rotation.x=-Math.PI/2;g.add(p);g.position.set(a[0]+dx*(t0+t1)/2,.03,a[1]+dz*(t0+t1)/2);g.rotation.y=-Math.atan2(dz,dx);g.renderOrder=2;p.renderOrder=2;root.add(g)}}
  const a=pts[pts.length-2],b=pts[pts.length-1],dx=b[0]-a[0],dz=b[1]-a[1],ln=Math.hypot(dx,dz)||1,ux=dx/ln,uz=dz/ln,px=-uz,pz=ux,sz=.34,bx=b[0]-ux*sz,bz=b[1]-uz*sz,hg=new THREE.BufferGeometry();
  hg.setAttribute("position",new THREE.Float32BufferAttribute([b[0],.03,b[1],bx+px*sz*.6,.03,bz+pz*sz*.6,bx-px*sz*.6,.03,bz-pz*sz*.6],3));const hm=new THREE.Mesh(hg,m);hm.renderOrder=2;root.add(hm);
  pulses.push({k:"hint",m:m});const ol=addOutline(hint[0],T.accent,1,.06);pulses.push({k:"hint",m:ol.userData.m})}
 const idle=turn==P&&!busy&&!over;
 if(idle&&!partial.length)for(const s of new Set(moves.map(m=>m.p[0]))){const r=addRing(s,.45,.5,T.accent,1);pulses.push({k:"mov",m:r.material,o:r})}
 if(partial.length&&!busy){const n=partial.length;for(const m of cands())if(m.p.length>n){const q=m.p[n],[x,z]=sxz(q);addSq(q,T.accent,.16);flat(new THREE.CircleGeometry(.13,24),om(T.accent_light,.95),x,.014,z);const rg=addRing(q,.27,.32,T.accent,1);pulses.push({k:"dst",o:rg})}}
 if(partial.length){const [x,z]=sxz(partial[0]);[[.62,.1],[.54,.16],[.47,.24]].forEach(([r,a])=>flat(new THREE.CircleGeometry(r,36),om(T.accent,a,true),x,.01,z))}}
/* ---------------- effects ---------------- */
function clearFx(){while(fx.children.length)fx.remove(fx.children[0]);parts=[];dying=[];banner(true)}
const SPK=new THREE.OctahedronGeometry(1,0);
function burst(x,y,z,cols,n,sp){n=n||18;sp=sp||.07;
 for(let i=0;i<n;i++){const a=Math.random()*6.283,s=Math.random()*sp+sp*.25,m=new THREE.Mesh(SPK,new THREE.MeshBasicMaterial({color:clr(cols[Math.floor(Math.random()*cols.length)]),transparent:true}));
  const sz=.035+Math.random()*.04;m.scale.set(sz,sz,sz*1.4);m.position.set(x,z,y);fx.add(m);parts.push({m,v:[Math.cos(a)*s,.04+Math.random()*.08,-Math.sin(a)*s],life:24+Math.random()*22,max:46,sz})}
 const rg=new THREE.Mesh(new THREE.RingGeometry(.9,1,36),new THREE.MeshBasicMaterial({color:clr(cols[0]),transparent:true,side:THREE.DoubleSide,depthWrite:false}));rg.rotation.x=-Math.PI/2;rg.position.set(x,.02,y);rg.scale.set(.2,.2,.2);fx.add(rg);parts.push({m:rg,ring:1,life:22,max:22})}
function confetti(){const cols=[T.accent_light,T.accent,T.player.face_light,"#ffffff"];for(let i=0;i<2;i++){const m=new THREE.Mesh(SPK,new THREE.MeshBasicMaterial({color:clr(cols[Math.floor(Math.random()*4)]),transparent:true})),sz=.05+Math.random()*.05;
 m.scale.set(sz,sz,sz*1.4);m.position.set(Math.random()*9-4.5,6,Math.random()*9-4.5);m.rotation.set(Math.random()*6,Math.random()*6,0);fx.add(m);parts.push({m,v:[Math.random()*.02-.01,-(.02+Math.random()*.03),Math.random()*.02-.01],life:140,max:140,sz,spin:1,ng:1})}}
function stepParts(k){parts=parts.filter(p=>{p.life-=k;if(p.life<=0){fx.remove(p.m);return false}const f=p.life/p.max;
 if(p.ring){const s=p.m.scale.x+.07*k;p.m.scale.set(s,s,s);p.m.material.opacity=f}
 else{if(!p.ng)p.v[1]-=.006*k;p.m.position.x+=p.v[0]*k;p.m.position.y+=p.v[1]*k;p.m.position.z+=p.v[2]*k;const s=p.sz*(.4+.6*f);p.m.scale.set(s,s,s*1.4);p.m.material.opacity=Math.min(1,f*2);if(p.spin){p.m.rotation.y+=.1*k;p.m.rotation.x+=.07*k}}return true})}
/* ---------------- turn flow ---------------- */
function newGame(){gid++;job++;board=initB();turn=P;over=false;busy=false;partial=[];history=[];lastMove=null;noprog=0;reps={};reps[board.join()+P]=1;anim=null;hint=null;result=null;lastStats="";ui.stats("");clearFx();sync();beginPlayer()}
function undo(){if(busy||!history.length)return;gid++;job++;const h=history.pop();board=h.b;lastMove=h.l;noprog=h.n;reps=h.r;over=false;result=null;hint=null;clearFx();sync();beginPlayer()}
function beginPlayer(){turn=P;moves=gen(board,P);partial=[];forced=!!(moves.length&&moves[0].c.length);
 forced?setStatus("A capture is mandatory.\nTake the jump!","accent_light"):setStatus("Your move.\nSelect a piece.","text");counts();evalBar();redraw()}
function pickSq(x,y){const r=cv.getBoundingClientRect();ray.setFromCamera({x:(x-r.left)/r.width*2-1,y:-((y-r.top)/r.height)*2+1},cam);
 if(ray.ray.intersectPlane(pl,v3)){const c=Math.floor(v3.x+4),r2=Math.floor(v3.z+4);if(c>=0&&c<8&&r2>=0&&r2<8)return r2*8+c}return null}
function onClick(x,y){if(over){newGame();return}if(busy||turn!=P)return;const sq=pickSq(x,y);if(sq==null)return;
 if(partial.length){const n=partial.length,nxt=new Set(cands().filter(m=>m.p.length>n).map(m=>m.p[n]));
  if(nxt.has(sq)){partial.push(sq);const full=cands().filter(m=>m.p.length==partial.length);
   if(full.length){history.push({b:board.slice(),l:lastMove,n:noprog,r:Object.assign({},reps)});partial=[];execute(full[0],P);return}redraw();return}
  if(n>1)return}
 if(board[sq]*P>0){if(moves.some(m=>m.p[0]==sq))partial=[sq];else{partial=[];forced?setStatus("You must capture!\nPick a pulsing piece.","accent_light"):setStatus("That piece is blocked.\nTry another.","text_muted")}}else partial=[];
 redraw()}
function execute(m,who){busy=true;hint=null;const wasMan=Math.abs(board[m.p[0]])==1;animate(m,()=>afterMove(m,who,wasMan))}
function afterMove(m,who,wasMan){lastMove=[m.p[0],m.p[m.p.length-1]];noprog=(m.c.length||wasMan)?0:noprog+1;busy=false;counts();evalBar();const other=-who;
 if(!gen(board,other).length){endGame(who);return}
 const k=board.join()+other;reps[k]=(reps[k]||0)+1;if(reps[k]>=3||noprog>=80){endGame(0);return}
 turn=other;other==A?startAI():beginPlayer()}
function endGame(w){over=true;turn=0;result=w;w==P?setStatus("Magnificent. You have\ndefeated the House.","accent_light"):w==A?setStatus("The House prevails.\nClick the board to rematch.","danger"):setStatus("A gentleman's draw.","text");redraw();banner()}
function banner(hide){if(hide||!over){ui.banner(null);return}ui.banner(result,T)}
/* ---------------- AI (worker with main-thread fallback) ---------------- */
let wk=null,job=0,t0=0;
function ask(b,s,d,t,cb){const id=++job,fb=()=>setTimeout(()=>{if(id!=job)return;const m=think(b,s,d,Math.min(t*1000,2500));cb(m,getLD())},60);
 try{if(!wk)wk=new Worker(new URL('./ai.worker.js',import.meta.url),{type:'module'});
  wk.onmessage=e=>{if(id==job)cb(e.data.m,e.data.d)};wk.onerror=()=>{wk=null;fb()};wk.postMessage({b,s,d,t})}catch(e){wk=null;fb()}}
function startAI(){busy=true;const [nm_,d,t]=LEVELS[level];setStatus("The House is thinking...\n("+nm_[0]+nm_.slice(1).toLowerCase()+")","accent");redraw();const g=gid;t0=Date.now();
 ask(board.slice(),A,d,t,(m,dep)=>{if(g!=gid)return;const w=Math.max(0,500-(Date.now()-t0));setTimeout(()=>{if(g!=gid)return;
  lastStats="depth "+dep+"  -  "+((Date.now()-t0)/1000).toFixed(1)+"s\nHouse: "+sqn(m.p[0])+" -> "+sqn(m.p[m.p.length-1]);ui.stats(lastStats);execute(m,A)},w)})}
function reqHint(){if(busy||over||turn!=P||partial.length)return;busy=true;setStatus("The oracle ponders...","accent");const g=gid;
 ask(board.slice(),P,10,1.5,m=>{if(g!=gid)return;busy=false;hint=m.p;setStatus("The oracle suggests\n"+sqn(hint[0])+" -> "+sqn(hint[hint.length-1]),"accent_light");redraw()})}
/* ---------------- animation ---------------- */
function animate(m,done){const node=pn[m.p[0]];if(!node){board=app(board,m);sync();done();return}delete pn[m.p[0]];
 while(ov.children.length)ov.remove(ov.children[0]);pulses=[];anim={path:m.p,caps:m.c,node,t0:clock,seg:m.c.length?.34:.26,cd:0,done,mv:m,p:board[m.p[0]]}}
function stepAnim(){const a=anim,segs=a.path.length-1,el=clock-a.t0,i=Math.floor(el/a.seg);
 while(a.cd<Math.min(i,segs)){if(a.caps.length)capturePiece(a.caps[a.cd]);a.cd++}
 if(i>=segs){finishAnim();return}
 const u=smooth((el-i*a.seg)/a.seg),[x0,z0]=sxz(a.path[i]),[x1,z1]=sxz(a.path[i+1]),lift=Math.sin(Math.PI*u)*(a.caps.length?.75:.32);
 a.node.position.set(x0+(x1-x0)*u,Z0+.1+lift,z0+(z1-z0)*u)}
function capturePiece(i){const n=pn[i];if(!n)return;const pal=board[i]>0?T.player:T.ai,[x,z]=sxz(i);burst(x,z,.3,[pal.face_light,pal.rim_light,T.accent_light]);
 delete pn[i];PG.remove(n);fx.add(n);dying.push({n,t0:clock,z:n.position.y})}
function finishAnim(){const a=anim;anim=null;board=app(board,a.mv);const e=a.path[a.path.length-1];sync();
 if(Math.abs(a.p)==1&&Math.abs(board[e])==2){const [x,z]=sxz(e);burst(x,z,.6,[T.accent_light,T.accent,"#ffffff"],30,.11)}redraw();a.done()}
/* ---------------- camera / input ---------------- */
const ray=new THREE.Raycaster(),pl=new THREE.Plane(new THREE.Vector3(0,1,0),0),v3=new THREE.Vector3();
let drag=null;
cv.addEventListener("contextmenu",e=>e.preventDefault());
cv.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,h:camT[0],p:camT[1],mv:0,btn:e.button};cv.setPointerCapture(e.pointerId)});
cv.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.mv=Math.max(drag.mv,Math.hypot(dx,dy));
 if(drag.mv>6||drag.btn==2){camT[0]=drag.h-dx*(280/cv.clientWidth)*.5*(cv.clientWidth/cv.clientHeight>1?1:1);camT[1]=Math.max(22,Math.min(86,drag.p+dy*(180/cv.clientHeight)))}});
cv.addEventListener("pointerup",e=>{if(drag&&drag.mv<=6&&drag.btn==0)onClick(e.clientX,e.clientY);drag=null});
cv.addEventListener("wheel",e=>{e.preventDefault();camT[2]=Math.max(7.5,Math.min(22,camT[2]+Math.sign(e.deltaY)*.9))},{passive:false});
add(window,"keydown",e=>{const k=e.key.toLowerCase();if(k=="n")newGame();else if(k=="u")undo();else if(k=="h")reqHint();else if(k=="v"){camT[0]=0;camT[1]=56;camT[2]=13.5}});
function layout(){const w=Math.max(1,cv.parentElement.clientWidth),h=Math.max(1,cv.parentElement.clientHeight);ren.setSize(w,h,false);const ar=w/h;cam.aspect=ar;cam.fov=ar>=1?42:2*Math.atan(Math.tan(21*Math.PI/180)/ar)*180/Math.PI;cam.updateProjectionMatrix()}
const ro=new ResizeObserver(layout);ro.observe(cv.parentElement);
let last=performance.now(),tt=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;const k=dt*30;tt+=k;
 const kk=1-Math.exp(-dt*(clock<2.5?3.2:9));for(let i=0;i<3;i++)camC[i]+=(camT[i]-camC[i])*kk;
 const h=camC[0]*Math.PI/180,p=camC[1]*Math.PI/180,d=camC[2];cam.position.set(d*Math.cos(p)*Math.sin(h),d*Math.sin(p),d*Math.cos(p)*Math.cos(h));cam.lookAt(0,.1,0);
 if(anim)stepAnim();
 const sel=partial.length?partial[0]:null;for(const i in pn)if(!(anim&&pn[i]===anim.node))pn[i].position.y=(+i==sel)?Z0+.14+.025*Math.sin(tt*.18):Z0;
 for(const q of pulses){if(q.k=="mov"){const f=.5+.5*Math.sin(tt*.22),lo=hx(T.accent_dim),hi=hx(forced?T.accent_light:T.accent),c=mx(lo,hi,f);q.m.color.setRGB(c[0],c[1],c[2]);const s=1+.04*Math.sin(tt*.22);q.o.scale.set(s,s,s)}
  else if(q.k=="dst"){const s=1+.12*Math.sin(tt*.25);q.o.scale.set(s,s,s)}
  else if(q.k=="hint"){const c=mx(hx(T.accent),hx(T.accent_light),.5+.5*Math.sin(tt*.3));q.m.color.setRGB(c[0],c[1],c[2])}}
 dying=dying.filter(o=>{const u=(clock-o.t0)/.35;if(u>=1){fx.remove(o.n);return false}o.n.position.y=o.z+.5*u;const s=Math.max(.01,1-u*u);o.n.scale.set(s,s,s);return true});
 if(parts.length)stepParts(k);if(over&&result==P&&Math.floor(tt)%3==0)confetti();
 ren.render(sc,cam);raf=requestAnimationFrame(frame)}
buildWorld();layout();newGame();raf=requestAnimationFrame(frame);
return {newGame,undo,reqHint,applyTheme,setLevel:i=>{level=i},dispose(){ac.abort();cancelAnimationFrame(raf);ro.disconnect();if(wk)wk.terminate();ren.dispose()}};
}
