// WORLD COMPOSE (R28): universal object composition. Any object can be attached to any object; named SOCKETS are precise attachment points; composed objects save as composition prefabs; scene (de)serialization remaps attachment ids.
// provides: COMPOSE{attachTo,detach,kidsOf,parentOf,addSocket,delSocket,renameSocket,startSockEdit,closeSockEdit,sockEditing,serializeTree,makeTree,serObjs,deserObjs,composeTick}, gzObj (socket/fit gizmo target) | needs: THREE, S, objs, make, apply, select, msg, tool, AC (editor-input, call time), destroy (game-motion, call time)
// DATA: kid side only — kid.comps.parent={id:parentId, socket:'name'|null, pos:[x,y,z] (parent-local), rot:[rx,ry,rz]° (parent-local euler YXZ), scl:[x,y,z]}. Parent side is derived (kidsOf). Sockets: parent.comps.sockets=[{name,pos,rot,scl}] (parent-local).
(function(){
const D=Math.PI/180,rad2d=r=>r/D,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const cp=o=>JSON.parse(JSON.stringify(o));
const label=o=>o.comps.name||o.type.replace('a:','')+' #'+o.id;
let oidMap=null,oidSig=-1;
const objById=id=>{if(oidSig!==objs.length){oidMap=new Map();for(const o of objs)oidMap.set(o.id,o);oidSig=objs.length}return oidMap.get(id)};
const parentOf=o=>{const p=o.comps&&o.comps.parent;if(!p)return null;const q=objById(p.id);return q&&!q.dead?q:null};
const kidsOf=p=>objs.filter(o=>o.comps.parent&&o.comps.parent.id===p.id&&!o.dead);
const V=new THREE.Vector3(),V2=new THREE.Vector3(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),E=new THREE.Euler(),M=new THREE.Matrix4(),M2=new THREE.Matrix4(),SC=new THREE.Vector3();
const localRot=(p,rot)=>{E.set((rot[0]||0)*D,(rot[1]||0)*D,(rot[2]||0)*D,'YXZ');return Q.setFromEuler(E)};
// ---------- follow: kid meshes track their parent every frame (editor + play) ----------
function composeTick(){
 for(const k of objs){const pd=k.comps&&k.comps.parent;if(!pd||k.dead)continue;if(k._noFollow)continue;   // _noFollow = gizmo is fine-tuning this kid's offset
  const par=objById(pd.id);if(!par){continue}if(par.dead){if(typeof destroy==='function'&&!k.dead)destroy(k);continue}
  par.mesh.updateMatrixWorld(true);
  M.compose(V.set(pd.pos?pd.pos[0]:0,pd.pos?pd.pos[1]:0,pd.pos?pd.pos[2]:0),localRot(k,pd.rot||[0,0,0]),SC.set(pd.scl?pd.scl[0]:1,pd.scl?pd.scl[1]:1,pd.scl?pd.scl[2]:1));
  M2.copy(par.mesh.matrixWorld).multiply(M).decompose(k.mesh.position,k.mesh.quaternion,k.mesh.scale);
  k.x=k.mesh.position.x;k.z=k.mesh.position.z}
 sockUpdate()}
// ---------- attach / detach ----------
function attachTo(parent,kid,socket){if(!parent||!kid)return;if(kid===parent)return msg('An object cannot attach to itself');
 if(kidOfLoop(kid,parent))return msg('That would create a loop');
 if(parentOf(kid))detach(kid,true);
 parent.mesh.updateMatrixWorld(true);kid.mesh.updateMatrixWorld(true);
 const lp=parent.mesh.worldToLocal(kid.mesh.position.clone());
 parent.mesh.getWorldQuaternion(Q2);kid.mesh.getWorldQuaternion(Q);Q.copy(Q2.invert().multiply(Q));E.setFromQuaternion(Q,'YXZ');
 const sk=socket&&parent.comps.sockets?parent.comps.sockets.find(s=>s.name===socket):null;
 kid.comps.parent={id:parent.id,socket:sk?sk.name:null,pos:[+lp.x.toFixed(3),+lp.y.toFixed(3),+lp.z.toFixed(3)],rot:[+rad2d(E.x).toFixed(1),+rad2d(E.y).toFixed(1),+rad2d(E.z).toFixed(1)],scl:[1,1,1]};
 kid.x=kid.mesh.position.x;kid.z=kid.mesh.position.z;composeTick();
 msg('Attached → '+(sk?sk.name:label(parent))+' · move the parent and the child follows')}
// attach so the child lands exactly ON a socket (the socket transform is baked in; "Adjust fit" refines it afterwards)
function attachAtSocket(parent,kid,socketName){if(!parent||!kid)return;if(kid===parent)return msg('An object cannot attach to itself');
 if(kidOfLoop(kid,parent))return msg('That would create a loop');
 if(parentOf(kid))detach(kid,true);
 const sk=(parent.comps.sockets||[]).find(s=>s.name===socketName);
 if(!sk){attachTo(parent,kid);return}
 kid.comps.parent={id:parent.id,socket:sk.name,pos:[...sk.pos],rot:[...(sk.rot||[0,0,0])],scl:[...(sk.scl||[1,1,1])]};
 kid.x=kid.x;kid.z=kid.z;composeTick();
 msg('Attached at socket "'+sk.name+'" — use Adjust fit to fine-tune')}
function kidOfLoop(kid,target){for(let p=parentOf(kid);p;p=parentOf(p))if(p===target)return true;return false}
function detach(kid,quiet){const pd=kid.comps&&kid.comps.parent;if(!pd)return;kid.mesh.updateMatrixWorld(true);
 const wp=kid.mesh.getWorldPosition(V),wq=kid.mesh.getWorldQuaternion(Q);E.setFromQuaternion(wq,'YXZ');
 delete kid.comps.parent;
 kid.x=+wp.x.toFixed(3);kid.z=+wp.z.toFixed(3);
 const xf=kid.comps.xf||(kid.comps.xf={});xf.y=+wp.y.toFixed(3);xf.rx=+rad2d(E.x).toFixed(1);xf.rz=+rad2d(E.z).toFixed(1);
 kid.rot=+rad2d(E.y).toFixed(1);
 apply(kid);if(!quiet)msg('Detached — both objects stay independently editable')}
// ---------- sockets (named attachment points on any object) ----------
function addSocket(o,name){if(!o)return null;o.comps.sockets=o.comps.sockets||[];const s={name:name||('socket '+(o.comps.sockets.length+1)),pos:[0,1,0],rot:[0,0,0],scl:[1,1,1]};o.comps.sockets.push(s);sockDirty=true;return s}
function delSocket(o,i){if(!o.comps.sockets||!o.comps.sockets[i])return;const nm=o.comps.sockets[i].name;o.comps.sockets.splice(i,1);
 for(const k of kidsOf(o))if(k.comps.parent.socket===nm)k.comps.parent.socket=null;sockDirty=true}
function renameSocket(o,i,name){if(!o.comps.sockets||!o.comps.sockets[i])return;const old=o.comps.sockets[i].name;o.comps.sockets[i].name=name;
 for(const k of kidsOf(o))if(k.comps.parent.socket===old)k.comps.parent.socket=name;sockDirty=true}
// socket markers (world-space, sized to stay readable)
const sockGrp=new THREE.Group();sockGrp.visible=false;sockGrp.renderOrder=1001;S.add(sockGrp);
const mkGeo=new THREE.OctahedronGeometry(1,0);
const mkM=new THREE.MeshBasicMaterial({color:0x3fc9d8,transparent:true,opacity:.92,depthTest:false,toneMapped:false});
const mkMS=new THREE.MeshBasicMaterial({color:0xffe14d,transparent:true,opacity:.95,depthTest:false,toneMapped:false});
let sockFor=null,sockSel=-1,sockDirty=true;
const sockPool=[];
function sockUpdate(){if(!sockFor||sockFor.dead){sockGrp.visible=false;return}
 sockFor.mesh.updateMatrixWorld(true);const list=sockFor.comps.sockets||[];
 const xf=sockFor.comps.xf||{},ws=Math.max(.02,sockFor.s*((xf.sx||1)+(xf.sy||1)+(xf.sz||1))/3),sz=.15/ws;
 sockGrp.visible=true;
 for(let i=0;i<list.length;i++){let m=sockPool[i];if(!m){m=new THREE.Mesh(mkGeo,mkM);m.renderOrder=1001;sockGrp.add(m);sockPool[i]=m}
  m.material=i===sockSel?mkMS:mkM;m.visible=true;m.position.copy(sockFor.mesh.localToWorld(V.set(list[i].pos[0],list[i].pos[1],list[i].pos[2])));m.scale.setScalar(sz);m.rotation.y=i*.7}
 for(let i=list.length;i<sockPool.length;i++)sockPool[i].visible=false}
// ---------- socket editing with the MAIN gizmo (a shim object the gizmo can drag) ----------
const sockDrag=new THREE.Mesh(new THREE.BoxGeometry(.02,.02,.02),new THREE.MeshBasicMaterial({visible:false}));S.add(sockDrag);
function startSockEdit(o,si){if(!o.comps.sockets||!o.comps.sockets[si])return;closeSockEdit();
 sockFor=o;sockSel=si;const s=o.comps.sockets[si];
 o.mesh.updateMatrixWorld(true);
 const wp=o.mesh.localToWorld(V.set(s.pos[0],s.pos[1],s.pos[2])).clone();
 o.mesh.getWorldQuaternion(Q2);Q.setFromEuler(new THREE.Euler((s.rot[0]||0)*D,(s.rot[1]||0)*D,(s.rot[2]||0)*D,'YXZ'));Q2.multiply(Q);E.setFromQuaternion(Q2,'YXZ');
 sockDrag.position.copy(wp);sockDrag.updateMatrixWorld(true);
 window.gzObj={gzSock:{o,si},mesh:sockDrag,x:wp.x,z:wp.z,rot:rad2d(E.y),s:1,comps:{name:s.name,xf:{y:wp.y,rx:rad2d(E.x),rz:rad2d(E.z),sx:s.scl?s.scl[0]:1,sy:s.scl?s.scl[1]:1,sz:s.scl?s.scl[2]:1}}};
 sockUpdate();return window.gzObj}
function sockGizmoApply(sh){const gs=sh.gzSock,o=gs.o,s=o.comps.sockets&&o.comps.sockets[gs.si];if(!s)return;
 o.mesh.updateMatrixWorld(true);
 const xf=sh.comps.xf,lp=o.mesh.worldToLocal(V.set(sh.x,xf.y||0,sh.z));s.pos=[+lp.x.toFixed(3),+lp.y.toFixed(3),+lp.z.toFixed(3)];
 o.mesh.getWorldQuaternion(Q2);Q.setFromEuler(new THREE.Euler((xf.rx||0)*D,sh.rot*D,(xf.rz||0)*D,'YXZ'));Q.copy(Q2.invert().multiply(Q));E.setFromQuaternion(Q,'YXZ');
 s.rot=[+rad2d(E.x).toFixed(1),+rad2d(E.y).toFixed(1),+rad2d(E.z).toFixed(1)];
 s.scl=[xf.sx||1,xf.sy||1,xf.sz||1];sockDirty=true;sockUpdate()}
function closeSockEdit(){if(window.gzObj&&window.gzObj.gzSock){if(typeof histMark==='function')histMark('socket');window.gzObj=null}
 sockFor=null;sockSel=-1;sockGrp.visible=false}
// ---------- kid offset fine-tuning with the gizmo (adjust the local fit of an attached object) ----------
function startKidFit(kid){closeSockEdit();const pd=kid.comps.parent;if(!pd)return;kid._noFollow=true;
 const shim={gzKid:kid,mesh:sockDrag,x:kid.mesh.position.x,z:kid.mesh.position.z,rot:kid.rot,s:kid.s,comps:{name:label(kid),xf:Object.assign({y:kid.mesh.position.y,rx:0,rz:0,sx:1,sy:1,sz:1},kid.comps.xf)}};
 sockDrag.position.copy(kid.mesh.position);sockDrag.updateMatrixWorld(true);window.gzObj=shim;return shim}
function kidFitApply(sh){const k=sh.gzKid,pd=k.comps.parent;if(!pd)return;const par=objById(pd.id);if(!par)return;
 par.mesh.updateMatrixWorld(true);
 const lp=par.mesh.worldToLocal(V.set(sh.x,sh.comps.xf.y||0,sh.z));pd.pos=[+lp.x.toFixed(3),+lp.y.toFixed(3),+lp.z.toFixed(3)];
 par.mesh.getWorldQuaternion(Q2);Q.setFromEuler(new THREE.Euler((sh.comps.xf.rx||0)*D,sh.rot*D,(sh.comps.xf.rz||0)*D,'YXZ'));Q.copy(Q2.invert().multiply(Q));E.setFromQuaternion(Q,'YXZ');
 pd.rot=[+rad2d(E.x).toFixed(1),+rad2d(E.y).toFixed(1),+rad2d(E.z).toFixed(1)];
 k.x=sh.x;k.z=sh.z;k.rot=sh.rot;const xf=k.comps.xf||(k.comps.xf={});xf.y=sh.comps.xf.y||0;xf.rx=sh.comps.xf.rx||0;xf.rz=sh.comps.rz||0}
function closeKidFit(){if(window.gzObj&&window.gzObj.gzKid){const k=window.gzObj.gzKid;k._noFollow=false;if(typeof histMark==='function')histMark('adjust fit');window.gzObj=null;apply(k)}}
// ---------- composition prefabs: a whole attached tree as one reusable prefab ----------
function serializeTree(o){const node={type:o.type,s:o.s,comps:cp(o.comps||{})};delete node.comps.parent;delete node.comps.hide;delete node.comps.lock;
 const kids=kidsOf(o).map(kid=>{const kn=serializeTree(kid),pd=kid.comps.parent;kn.at=pd?{socket:pd.socket,pos:pd.pos,rot:pd.rot,scl:pd.scl}:null;return kn});
 if(kids.length)node.kids=kids;return node}
function buildKids(par,list){par.mesh.updateMatrixWorld(true);
 for(const kd of list){const k=make(kd.type,par.x,par.z,0,kd.s||1,cp(kd.comps||{}));
  if(kd.at)k.comps.parent={id:par.id,socket:kd.at.socket||null,pos:kd.at.pos||[0,0,0],rot:kd.at.rot||[0,0,0],scl:kd.at.scl||[1,1,1]};
  composeTick();if(kd.kids&&kd.kids.length){k.mesh.updateMatrixWorld(true);buildKids(k,kd.kids)}}}
function makeTree(p,x,z,rot,s){const par=make(p.type,x,z,rot,s==null?p.s:s,cp(p.comps||{}));if(p.kids)buildKids(par,p.kids);composeTick();return par}
// ---------- whole-scene (de)serialization with attachment-id remap (save / load / undo / export) ----------
function serObjs(){const idx=new Map();objs.forEach((o,i)=>idx.set(o,i));
 return objs.map(o=>{const d={type:o.type,x:o.x,z:o.z,rot:o.rot,s:o.s,comps:cp(o.comps||{})};
  const pd=o.comps.parent,par=pd&&objById(pd.id);if(pd&&par)d.pi=objs.indexOf(par);else if(pd)delete d.comps.parent;return d})}
function deserObjs(list){[...objs].forEach(o=>remove(o,true));
 const made=list.map(d=>make(d.type,d.x,d.z,d.rot,d.s,cp(d.comps||{})));
 for(let i=0;i<list.length;i++){const pi=list[i].pi;if(pi!=null&&made[pi]&&made[i].comps.parent)made[i].comps.parent.id=made[pi].id}
 oidSig=-1;return made}
// ---------- public API ----------
window.COMPOSE={attachTo,attachAtSocket,detach,kidsOf,parentOf,addSocket,delSocket,renameSocket,startSockEdit,closeSockEdit,sockEditing:()=>!!sockFor,
 startKidFit,closeKidFit,serializeTree,makeTree,serObjs,deserObjs,composeTick,label};
// gizmo apply hook: shim objects redirect the global apply() to the socket/kid-fit writers
})();
