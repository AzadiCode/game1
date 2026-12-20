// EDITOR GIZMO: Unity-style handles on the selected object (Move arrows · Rotate rings · Scale cube-heads), right-edge tool rail (#gzm), live value chip (#gzhud), Transform fields in the details drawer.
// provides: gizmoTick() (called every frame by app-main loop) | extra transform lives in o.comps.xf={y,rx,rz,sx,sy,sz} (read by apply() in world-objects.js) | needs: S, AC, cv, ptr, sel, tool, playing, apply, $
(function(){
const D=Math.PI/180,TAU=Math.PI*2,COL={x:0xf0464a,y:0x5ccf54,z:0x3d8bff,c:0xf2f2f2,hi:0xffe14d};
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
const base=o=>Object.assign({depthTest:false,depthWrite:false,transparent:true,toneMapped:false,fog:false},o);
const mat=(c,op)=>new THREE.MeshBasicMaterial(base({color:lin(c),opacity:op||.95}));
const mats={x:mat(COL.x),y:mat(COL.y),z:mat(COL.z),c:mat(COL.c,.95)},UP=new THREE.Vector3(0,1,0),
 dirs={x:new THREE.Vector3(1,0,0),y:new THREE.Vector3(0,1,0),z:new THREE.Vector3(0,0,1)};
const root=new THREE.Group(),gM=new THREE.Group(),gR=new THREE.Group(),gS=new THREE.Group();root.visible=false;root.add(gM,gR,gS);S.add(root);
function part(g,geo,m,y){const me=new THREE.Mesh(geo,m);me.renderOrder=1000;me.position.y=y||0;g.add(me);return me}
for(const k of'xyz'){
 const a=new THREE.Group(),b=new THREE.Group();a.quaternion.setFromUnitVectors(UP,dirs[k]);b.quaternion.copy(a.quaternion);
 part(a,new THREE.CylinderGeometry(.016,.016,.8,8),mats[k],.4);part(a,new THREE.ConeGeometry(.06,.2,14),mats[k],.9);gM.add(a);          // move: shaft + cone
 part(b,new THREE.CylinderGeometry(.016,.016,.84,8),mats[k],.42);part(b,new THREE.BoxGeometry(.11,.11,.11),mats[k],.9);gS.add(b);       // scale: shaft + cube head
}
part(gM,new THREE.SphereGeometry(.06,12,10),mats.c);part(gS,new THREE.BoxGeometry(.11,.11,.11),mats.c);                                  // centre: free XZ move / uniform scale
const ringM={};for(const k of'xyz')ringM[k]=part(gR,new THREE.TorusGeometry(1,k==='y'?.014:.01,8,96),mats[k]);
// rotate feedback: yellow wedge (angle turned), 15° tick ruler, thumb dot on the ring
const wedge=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial(base({color:lin(COL.hi),opacity:.3,side:THREE.DoubleSide})));wedge.renderOrder=998;wedge.visible=false;gR.add(wedge);
const tk=[];for(let i=0;i<24;i++){const a=i/24*TAU,r2=i%6===0?1.14:1.07;tk.push(Math.cos(a),Math.sin(a),0,Math.cos(a)*r2,Math.sin(a)*r2,0)}
const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tk,3));
const ticks=new THREE.LineSegments(tg,new THREE.LineBasicMaterial(base({color:lin(0xffffff),opacity:.8})));ticks.renderOrder=999;ticks.visible=false;gR.add(ticks);
const thumb=part(gR,new THREE.SphereGeometry(.055,10,8),new THREE.MeshBasicMaterial(base({color:lin(COL.hi)})));thumb.visible=false;

let mode='move',snapOn=true,hover=null,drag=null,lastSig='';
const cur=()=>window.gzObj||sel;   // the gizmo usually drives `sel`; COMPOSE swaps in shim targets (socket point / kid offset) via window.gzObj
const st={pos:new THREE.Vector3(),size:1,sd:{},rb:{}},bb=new THREE.Box3(),RC=new THREE.Raycaster(),M4=new THREE.Matrix4(),V=new THREE.Vector3();
const xf=o=>o.comps.xf||(o.comps.xf={}),sn=(v,s)=>snapOn?Math.round(v/s)*s:v,r3=v=>+(+v).toFixed(3),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const w360=v=>((v%360)+360)%360,w180=v=>{v=w360(v);return v>180?v-360:v};

function setMode(m){mode=m;document.querySelectorAll('#gzm [data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===m))}
document.querySelectorAll('#gzm [data-m]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.m)));
$('gzsn').addEventListener('click',()=>{snapOn=!snapOn;$('gzsn').classList.toggle('on',snapOn)});
$('idrw').addEventListener('click',()=>{const on=$('insp').classList.toggle('dopen');$('idrw').classList.toggle('on',on)});   // details drawer (numbers, physics, brain, light)
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='1')setMode('move');else if(e.key==='2')setMode('rot');else if(e.key==='3')setMode('scale')});

// ---------- numeric Transform fields (drawer) ----------
const F=(id,f)=>$(id).addEventListener('input',e=>{const o=cur();if(!o)return;const v=parseFloat(e.target.value);if(!isFinite(v))return;f(o,v);apply(o);if(window.HIST)HIST.debounce('transform')});
F('gpx',(o,v)=>o.x=v);F('gpy',(o,v)=>xf(o).y=v);F('gpz',(o,v)=>o.z=v);F('grx',(o,v)=>xf(o).rx=v);F('grz',(o,v)=>xf(o).rz=v);
F('gsx',(o,v)=>xf(o).sx=Math.max(.05,v));F('gsy',(o,v)=>xf(o).sy=Math.max(.05,v));F('gsz',(o,v)=>xf(o).sz=Math.max(.05,v));
$('gzrp').onclick=()=>{const o=cur();if(o){xf(o).y=0;apply(o)}};
$('gzrr').onclick=()=>{const o=cur();if(o){o.rot=0;Object.assign(xf(o),{rx:0,rz:0});apply(o)}};
$('gzrs').onclick=()=>{const o=cur();if(o){o.s=1;Object.assign(xf(o),{sx:1,sy:1,sz:1});apply(o)}};
function fields(o){const x=o.comps.xf||{},set=(id,v,n)=>{const e=$(id);if(document.activeElement!==e)e.value=+(+v).toFixed(n)};
 set('gpx',o.x,2);set('gpy',x.y||0,2);set('gpz',o.z,2);set('grx',x.rx||0,1);set('irot',o.rot,1);set('grz',x.rz||0,1);
 set('gsx',x.sx||1,2);set('gsy',x.sy||1,2);set('gsz',x.sz||1,2);
 const r=$('isc');r.value=o.s;r.style.setProperty('--p',((o.s-r.min)/(r.max-r.min)*100)+'%');const b=document.querySelector('[data-v="isc"]');if(b)b.textContent='×'+(+o.s).toFixed(2)}

// ---------- screen-space helpers (touch friendly picking) ----------
function scr(w){V.copy(w).project(AC);return{x:(V.x*.5+.5)*innerWidth,y:(-V.y*.5+.5)*innerHeight}}
function segD(px,py,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let t=l?((px-a.x)*dx+(py-a.y)*dy)/l:0;t=cl(t,0,1);return Math.hypot(px-a.x-t*dx,py-a.y-t*dy)}
const ringPt=(rb,th)=>rb.u.clone().multiplyScalar(Math.cos(th)).addScaledVector(rb.v,Math.sin(th)).multiplyScalar(st.size).add(st.pos);
function hit(px,py){const c=scr(st.pos);
 if(mode!=='rot'){if(Math.hypot(px-c.x,py-c.y)<24)return'c';let best=null,bd=26;
  for(const k of'xyz'){const d=segD(px,py,c,scr(st.pos.clone().addScaledVector(mode==='scale'?st.sd[k]:dirs[k],st.size*1.05)));if(d<bd){bd=d;best=k}}return best}
 let best=null,bd=22;for(const k of'xyz'){let prev=scr(ringPt(st.rb[k],0));for(let i=1;i<=72;i++){const p=scr(ringPt(st.rb[k],i/72*TAU)),d=segD(px,py,prev,p);prev=p;if(d<bd){bd=d;best=k}}}return best}
const rayOf=e=>{RC.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1),AC);return RC.ray};
function lineT(ry,P,d){const w=P.clone().sub(ry.origin),b=d.dot(ry.direction),dd=d.dot(w),ee=ry.direction.dot(w),den=1-b*b;return den<1e-4?null:(b*ee-dd)/den}
function planeAt(ry,P,n){const dn=ry.direction.dot(n);if(Math.abs(dn)<.05)return null;const t=P.clone().sub(ry.origin).dot(n)/dn;return t<0?null:ry.origin.clone().addScaledVector(ry.direction,t)}

// ---------- drag ----------
addEventListener('pointerdown',e=>{if(e.target!==cv||!root.visible||ptr.size||drag||(e.pointerType==='mouse'&&e.button!==0))return;
 const k=hit(e.clientX,e.clientY);if(!k)return;e.stopPropagation();e.preventDefault();cv.setPointerCapture(e.pointerId);
 const o=cur(),x=xf(o),ry=rayOf(e),d=drag={id:e.pointerId,o,k:mode,ax:k,origin:st.pos.clone(),size:st.size,s:{x:o.x,y:x.y||0,z:o.z,rot:o.rot,rx:x.rx||0,rz:x.rz||0,sc:o.s,sx:x.sx||1,sy:x.sy||1,sz:x.sz||1}};
 if(mode==='move'){if(k==='c')d.p0=planeAt(ry,d.origin,UP)||d.origin.clone();else{d.dir=dirs[k];d.t0=lineT(ry,d.origin,d.dir)}}
 else if(mode==='scale'){if(k==='c'){const c=scr(d.origin);d.d0=Math.max(30,Math.hypot(e.clientX-c.x,e.clientY-c.y))}else{d.dir=st.sd[k].clone();d.t0=lineT(ry,d.origin,d.dir);if(d.t0!==null&&Math.abs(d.t0)<.08*d.size)d.t0=.08*d.size*(d.t0<0?-1:1)}}
 else{const rb=st.rb[k];d.rb={u:rb.u.clone(),v:rb.v.clone(),a:rb.a.clone()};let bi=0,bd=1e9;   // grab point = nearest spot on the ring
  for(let i=0;i<144;i++){const p=scr(ringPt(d.rb,i/144*TAU)),dd=Math.hypot(p.x-e.clientX,p.y-e.clientY);if(dd<bd){bd=dd;bi=i}}
  d.th0=d.th=bi/144*TAU;d.acc=0;d.sa=0;d.last={x:e.clientX,y:e.clientY}}
},true);
addEventListener('pointermove',e=>{
 if(!drag){if(e.pointerType==='mouse'&&root.visible&&e.target===cv&&!ptr.size)hover=hit(e.clientX,e.clientY);return}
 if(e.pointerId!==drag.id)return;const d=drag,o=d.o,x=xf(o),ry=rayOf(e);
 if(d.k==='move'){
  if(d.ax==='c'){const p=planeAt(ry,d.origin,UP);if(!p)return;o.x=r3(sn(d.s.x+p.x-d.p0.x,.5));o.z=r3(sn(d.s.z+p.z-d.p0.z,.5))}
  else{const t=lineT(ry,d.origin,d.dir);if(t===null||d.t0===null)return;const dl=t-d.t0;if(d.ax==='x')o.x=r3(sn(d.s.x+dl,.5));else if(d.ax==='z')o.z=r3(sn(d.s.z+dl,.5));else x.y=r3(cl(sn(d.s.y+dl,.5),-3,40))}}
 else if(d.k==='scale'){
  if(d.ax==='c'){const c=scr(d.origin),r=Math.max(20,Math.hypot(e.clientX-c.x,e.clientY-c.y))/d.d0;o.s=r3(cl(sn(d.s.sc*r,.05),.1,6))}
  else{const t=lineT(ry,d.origin,d.dir);if(t===null||d.t0===null)return;const r=cl(t/d.t0,.1,8),key='s'+d.ax;x[key]=r3(cl(sn(d.s[key]*r,.05),.05,20))}}
 else{   // ROTATE: tangent drag — the handle follows the finger along the ring (works for edge-on rings, any camera angle)
  const th=d.th,s0=scr(ringPt(d.rb,th)),s1=scr(ringPt(d.rb,th+.03)),tx=(s1.x-s0.x)/.03,ty=(s1.y-s0.y)/.03,m=Math.hypot(tx,ty),dx=e.clientX-d.last.x,dy=e.clientY-d.last.y;
  d.last={x:e.clientX,y:e.clientY};if(m<12)return;const inc=cl((dx*tx+dy*ty)/(m*m),-.4,.4);d.th+=inc;d.acc+=inc;
  const b0=d.ax==='y'?d.s.rot:d.ax==='x'?d.s.rx:d.s.rz,val=sn(b0+d.acc/D,15);d.sa=(val-b0)*D;
  if(d.ax==='y')o.rot=r3(w360(val));else if(d.ax==='x')x.rx=r3(w180(val));else x.rz=r3(w180(val));
  wedge.geometry.dispose();wedge.geometry=new THREE.RingGeometry(0,.985,Math.max(3,Math.ceil(Math.abs(d.sa)/.1)),1,d.th0,d.sa)}
 apply(o)},true);
const end=e=>{if(drag&&e.pointerId===drag.id){const k=drag.k;drag=null;hover=null;if(typeof histMark==='function')histMark(k==='move'?'move':k==='rot'?'rotate':'scale')}};addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true);

// ---------- live value chip ----------
const hud=$('gzhud'),f=(v,n)=>{const s=(+v).toFixed(n);return s.includes('.')?s.replace(/\.?0+$/,''):s};
function hudText(d){const o=d.o,x=o.comps.xf||{};
 if(d.k==='move')return d.ax==='c'?'X '+f(o.x,2)+'  ·  Z '+f(o.z,2):d.ax==='x'?'X '+f(o.x,2):d.ax==='z'?'Z '+f(o.z,2):'Y '+f(x.y||0,2);
 if(d.k==='scale')return d.ax==='c'?'×'+f(o.s,2):d.ax.toUpperCase()+' ×'+f(x['s'+d.ax]||1,2);
 const dg=d.sa/D,nm=d.ax==='y'?'Yaw '+f(o.rot,0):d.ax==='x'?'Tilt X '+f(x.rx||0,0):'Tilt Z '+f(x.rz||0,0);return nm+'°   ('+(dg>=0?'+':'')+f(dg,0)+'°)'}

// ---------- per-frame: place + size + orient the gizmo ----------
const Q1=new THREE.Quaternion(),Q2=new THREE.Quaternion(),Q3=new THREE.Quaternion(),AX=new THREE.Vector3(1,0,0);
window.gizmoTick=function(){
 const o=cur(),show=!!o&&!playing&&tool==='select';root.visible=show;if(!show){drag=null;hud.style.display='none';return}
 const x=o.comps.xf||{},y0=x.y||0;bb.setFromObject(o.mesh);let h=bb.max.y-y0;if(!isFinite(h))h=1;if(o.gzSock||o.gzKid)h=.06;h=cl(h,.06,3);
 st.pos.set(o.x,y0+h*.5,o.z);root.position.copy(st.pos);st.size=AC.position.distanceTo(st.pos)*.13;root.scale.setScalar(st.size);
 gM.visible=mode==='move';gR.visible=mode==='rot';gS.visible=mode==='scale';
 gS.quaternion.copy(o.mesh.quaternion);for(const k of'xyz')st.sd[k]=dirs[k].clone().applyQuaternion(o.mesh.quaternion);
 Q1.setFromAxisAngle(UP,o.rot*D);Q2.setFromAxisAngle(AX,(x.rx||0)*D);Q3.copy(Q1).multiply(Q2);    // Euler order YXZ: X ring follows yaw, Z ring follows yaw+tilt
 const Y1=new THREE.Vector3(0,1,0),Z1=new THREE.Vector3(0,0,1).applyQuaternion(Q1),X2=new THREE.Vector3(1,0,0).applyQuaternion(Q3),Y2=new THREE.Vector3(0,1,0).applyQuaternion(Q3),Z2=new THREE.Vector3(0,0,1).applyQuaternion(Q3);
 st.rb.y={u:new THREE.Vector3(0,0,1),v:new THREE.Vector3(1,0,0),a:Y1};st.rb.x={u:Y1,v:Z1,a:new THREE.Vector3(1,0,0).applyQuaternion(Q1)};st.rb.z={u:X2,v:Y2,a:Z2};
 for(const k of'xyz'){const b=st.rb[k];M4.makeBasis(b.u,b.v,b.a);ringM[k].quaternion.setFromRotationMatrix(M4)}
 const rd=drag&&drag.k==='rot';for(const k of'xyz')ringM[k].visible=!rd||k===drag.ax;wedge.visible=ticks.visible=thumb.visible=!!rd;
 if(rd){const q=ringM[drag.ax].quaternion;wedge.quaternion.copy(q);ticks.quaternion.copy(q);thumb.position.copy(drag.rb.u).multiplyScalar(Math.cos(drag.th)).addScaledVector(drag.rb.v,Math.sin(drag.th))}
 const act=drag?drag.ax:hover;for(const k in mats)mats[k].color.copy(lin(k===act?COL.hi:COL[k]));
 if(drag){const c=scr(st.pos);hud.textContent=hudText(drag);hud.style.display='block';hud.style.left=cl(c.x,80,innerWidth-80)+'px';hud.style.top=Math.max(96,c.y-st.size*0+(-64)+0)+'px'}else hud.style.display='none';
 const sig=[o.id,o.x,o.z,o.rot,o.s,x.y,x.rx,x.rz,x.sx,x.sy,x.sz].join();if(sig!==lastSig){lastSig=sig;fields(o)}};
})();
