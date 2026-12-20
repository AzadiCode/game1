// Editor input (touch/mouse/keys), toolbar, GLB import
// ---------- Editor input: 1 pointer = tool, 2 pointers = camera ----------
const cv=$('c'),ptr=new Map(),ray=new THREE.Raycaster(),gp=new THREE.Plane(new THREE.Vector3(0,1,0),0);let dragging=false,dragMv=false,g2=null,camDrag=null,camMode='pan',tap=false,mv=0,tapE=null;
function ndc(e){return new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1)}
function groundAt(e){ray.setFromCamera(ndc(e),AC);const v=new THREE.Vector3();return ray.ray.intersectPlane(gp,v)}
const snap=v=>Math.round(v*2)/2;
function pick(e){ray.setFromCamera(ndc(e),AC);const h=ray.intersectObjects(objs.filter(o=>!o.comps.lock&&!o.comps.hide).map(o=>o.mesh),true)[0];if(!h)return null;let n=h.object;while(n&&!n.userData.o)n=n.parent;return n?n.userData.o:null}
// grid toggle (top bar)
$('gbtn').onclick=()=>{grid.visible=!grid.visible;$('gbtn').classList.toggle('on',grid.visible)};
function pan(dx,dy){lastPan=performance.now();const k=cam.d*.0016,rx=Math.cos(cam.yaw),rz=-Math.sin(cam.yaw),fx=-Math.sin(cam.yaw),fz=-Math.cos(cam.yaw);cam.t.x+=-rx*dx*k+fx*dy*k;cam.t.z+=-rz*dx*k+fz*dy*k;clampCam()}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(ptr.size===2){dragging=false;const [a,b]=[...ptr.values()];const an0=Math.atan2(b.y-a.y,b.x-a.x);tap=false;g2={tilt:Math.abs(Math.sin(an0))<.7,d:Math.hypot(a.x-b.x,a.y-b.y),a:an0,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2};return}
 if(e.pointerType==='mouse'&&e.button!==0){camDrag=e.button===1||e.shiftKey?'rot':'pan';return}
 if(tool==='cam'){camDrag=camMode==='pan'?'pan':'rot';return}
 if(playing){if(bmode==='wall'&&beginStructDraw(e)){camDrag='build';tap=false;mv=0;return}camDrag='pan';tap=true;mv=0;tapE={clientX:e.clientX,clientY:e.clientY};return}
 if(tool==='attach'){const ao=pick(e);if(ao&&window.COMPOSE&&COMPOSE.pending&&COMPOSE.pending!==ao){const P=COMPOSE.pending,sk=(P.comps.sockets||[])[0];sk?COMPOSE.attachAtSocket(P,ao,sk.name):COMPOSE.attachTo(P,ao);if(typeof histMark==='function')histMark('attach');COMPOSE.pending=null;tool='select';msg('Attached — pick a different socket or “Adjust fit” in the Compose panel')}
  else if(ao)msg('Select the parent object first, then press “Attach object…” in the Compose panel');return}
 const o2=pick(e);
 if(tool==='select'){if(o2){select(o2);dragging=true;dragMv=false}else{camDrag='pan';tap=true;mv=0}}
 else if(tool==='del'){if(o2)remove(o2)}
 else if(connPaintStart(e)){camDrag='paint';tap=false;mv=0}
 else{const p=groundAt(e);if(p)place(snap(p.x),snap(p.z))}});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptr.size===2&&g2){const [a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y),an=Math.atan2(b.y-a.y,b.x-a.x),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
  cam.d*=g2.d/d;let da=an-g2.a;da=Math.atan2(Math.sin(da),Math.cos(da));cam.yaw+=da;const my=cy-g2.cy;pan(cx-g2.cx,g2.tilt?0:my);if(g2.tilt)cam.pitch+=my*.006;clampCam();Object.assign(g2,{d,a:an,cx,cy});return}
 if(camDrag)mv+=Math.abs(dx)+Math.abs(dy);if(camDrag==='pan')pan(dx,dy);else if(camDrag==='rot'){cam.yaw-=dx*.005;cam.pitch+=dy*.005;clampCam()}else if(camDrag==='build')updateStructDraw(e);else if(camDrag==='paint')connPaintMove(e);
 else if(dragging&&sel){const g=groundAt(e);if(g){dragMv=true;sel.x=snap(g.x);sel.z=snap(g.z);apply(sel)}}});
const up=e=>{ptr.delete(e.pointerId);if(ptr.size<2)g2=null;if(!ptr.size){if(camDrag==='build')endStructDraw();else if(camDrag==='paint')connPaintEnd();else if(tap&&mv<8){if(playing)command(tapE);else select(null)}tap=false;if(dragging&&dragMv&&typeof histMark==='function')histMark('move');dragging=false;dragMv=false;camDrag=null}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();cam.d*=Math.exp(e.deltaY*.001);clampCam()},{passive:false});
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if(e.key==='f'&&!playing)focus();if((e.key==='Delete'||e.key==='Backspace')&&sel&&!playing)remove(sel);if(e.key==='Escape'){if(window.gzObj){COMPOSE.closeSockEdit();COMPOSE.closeKidFit()}if(window.COMPOSE)COMPOSE.pending=null;if(tool==='attach')tool='select'}});addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);
// ---------- Toolbar ----------
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tool=b.dataset.t;document.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===b))});
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const n=f.name.replace(/\.(glb|gltf)$/i,'');await register(n,await f.arrayBuffer());$('asel').value=n;tool='asset';document.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x.dataset.t==='asset'));msg('Imported '+n+' — tap the world to place it')}catch(err){msg('Import failed: '+err.message)}e.target.value=''};
