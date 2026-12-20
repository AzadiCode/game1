// PHYSICS: Rapier world (`startPhys`, `addBody`, `stopPhys`), collider debug (`drawDebug`, Colliders toggle), shared runtime state globals.
// ---------- Physics (Rapier) ----------
let RAPIER=null,W=null,acc=0,dbg=null,showCol=false,T=0,kills=0,over=false,fireHeld=false,cdFire=0,spawnT=0,spawned=[],trs=[],wood=0,chopCd=0,chopHeld=false,overT=0,popT=30,order=null,bmode=null;
function bbox(o){const r=o.mesh.rotation.y;o.mesh.rotation.y=0;o.mesh.position.set(o.x,0,o.z);o.mesh.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o.mesh);o.mesh.rotation.y=r;o.mesh.updateMatrixWorld(true);return b}
function startPhys(){W=new RAPIER.World({x:0,y:-9.81,z:0});acc=0;W.createCollider(RAPIER.ColliderDesc.cuboid(64,.5,64).setTranslation(0,-.5,0));
 objs.forEach(addBody)}
function addBody(o){const c=o.comps,isP=o===player;if(c.parent&&!isP)return;   // R28: attached objects ride their parent — no own physics body
 const bt=isP?'dynamic':c.body;if(bt==='none')return;if(c.connect&&!isP&&connBody(o))return;
  let cy,sx,sy,sz;if(c.r!==undefined&&!isP){sx=sz=2*c.r*o.s;sy=2*c.h*o.s;cy=sy/2}else{const b=bbox(o),s=b.getSize(new THREE.Vector3());sx=s.x;sy=s.y;sz=s.z;cy=(b.min.y+b.max.y)/2}
  const r=Math.max(sx,sz)/2,a=o.rot*Math.PI/360,d=(bt==='static'?RAPIER.RigidBodyDesc.fixed():RAPIER.RigidBodyDesc.dynamic()).setTranslation(o.x,cy,o.z).setRotation({x:0,y:Math.sin(a),z:0,w:Math.cos(a)});
  if(isP||isUnit(o))d.lockRotations().setLinearDamping(2);const rb=W.createRigidBody(d),CD=RAPIER.ColliderDesc,sh=isP?(c.shape==='box'?'capsule':c.shape):c.shape;
  const cd=sh==='sphere'?CD.ball(r):sh==='cylinder'?CD.cylinder(sy/2,r):sh==='capsule'?CD.capsule(Math.max(sy/2-r,.01),r):CD.cuboid(sx/2,sy/2,sz/2);
  W.createCollider(cd.setFriction(isP||isUnit(o)?.08:.6).setRestitution(0),rb);o.rb=rb;o.oy=cy;o.hp=c.hp;o.cd=0}
function stopPhys(){trs.forEach(t=>t.visible=false);for(const o of objs)o.rb=null;if(W){W.free();W=null}if(dbg){S.remove(dbg);dbg.geometry.dispose();dbg=null}}
function drawDebug(){if(!showCol){if(dbg)dbg.visible=false;return}const b=W.debugRender();
 if(!dbg){dbg=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x00ffff}));dbg.frustumCulled=false;S.add(dbg)}
 dbg.visible=true;dbg.geometry.dispose();dbg.geometry=new THREE.BufferGeometry();dbg.geometry.setAttribute('position',new THREE.BufferAttribute(b.vertices,3))}
$('col').onclick=e=>{showCol=!showCol;e.target.classList.toggle('on',showCol)};
