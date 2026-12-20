// GAME STRATEGY: structure building (`placeStruct`, Wall/Tower buttons) and survivor selection/orders (`updSel`, `issue`, `command`).
// ---- building uses DEFS (engine-traits.js / world-structures.js): the style button picks Stone / Wood / Metal; walls auto-connect on the grid, towers are hub nodes the walls attach to.
const BSTY=[['stone','Stone'],['wood','Wood'],['metal','Metal']];let bsty=0;
const bType=k=>k==='wall'?'wall_'+BSTY[bsty][0]:'tower_'+(bsty===1?'wood':'stone');
function pbLabel(){const w=defOf(bType('wall')),t=defOf(bType('tower'));$('bw').textContent=w.name+' 🪵'+w.cost;$('bt').textContent=t.name+' 🪵'+t.cost;$('bs').textContent='🎨 '+BSTY[bsty][1]}
function placeStruct(kind,x,z){if(!playing||over)return null;const t=bType(kind),D=defOf(t),c=D.connect,g=c.cell||1,k=connCell(c,x,z),ex=connAt(c.group,k[0],k[1]);
 if(ex){   // a tower may replace a wall piece we built ourselves (half the wood comes back)
  if(c.mode==='hub'&&spawned.includes(ex)&&ex.comps.connect&&ex.comps.connect.mode==='arms'){if(ex.rb){W.removeRigidBody(ex.rb);ex.rb=null}spawned.splice(spawned.indexOf(ex),1);wood+=Math.floor((defOf(ex.type)?defOf(ex.type).cost:2)/2);remove(ex)}else return null}
 if(wood<D.cost)return null;wood-=D.cost;const o=make(t,k[0]*g,k[1]*g,0,1);spawned.push(o);addBody(o);return o}
// Drag-to-draw wall path: walks the grid cell by cell (no diagonal gaps); each new piece links with its neighbours by itself.
let wallDraw=null;
function beginStructDraw(e){if(!playing||over||bmode!=='wall')return false;const g=groundAt(e);if(!g)return false;const c=defOf(bType('wall')).connect,k=connCell(c,g.x,g.z),first=placeStruct('wall',g.x,g.z);if(!first&&!connAt(c.group,k[0],k[1]))return false;wallDraw={last:k};return true}
function updateStructDraw(e){if(!wallDraw)return;const g=groundAt(e);if(!g)return;const c=defOf(bType('wall')).connect,gs=c.cell||1,t=connCell(c,g.x,g.z);if(t[0]===wallDraw.last[0]&&t[1]===wallDraw.last[1])return;
 for(const q of connLine(wallDraw.last,t)){if(!connAt(c.group,q[0],q[1])&&!placeStruct('wall',q[0]*gs,q[1]*gs))break;wallDraw.last=q}}
function endStructDraw(){if(!wallDraw)return;wallDraw=null}
function setB(k){bmode=bmode===k?null:k;$('bw').classList.toggle('on',bmode==='wall');$('bt').classList.toggle('on',bmode==='tower')}
// ---------- Strategy: select survivors (tap), then tap ground / tree to send them. Un-ordered survivors keep their natural AI. ----------
const selU=[],selRings=[];let survList=[],tgtT=0;
function updSel(){for(let i=selU.length-1;i>=0;i--)if(selU[i].dead)selU.splice(i,1);
 while(selRings.length<selU.length){const m=new THREE.Mesh(new THREE.TorusGeometry(.7,.05,8,28),new THREE.MeshBasicMaterial({color:0x66ff99,transparent:true,opacity:.9,fog:false}));m.material.userData.eye=1;m.rotation.x=Math.PI/2;m.visible=false;S.add(m);selRings.push(m)}
 selRings.forEach((m,i)=>{const o=selU[i];m.visible=!!o;if(o){m.position.set(o.x,.06,o.z);m.scale.setScalar(Math.max(.8,o.s||1))}})}
function issue(tree,g){const cx=tree?tree.x:g.x,cz=tree?tree.z:g.z;tgt.position.x=cx;tgt.position.z=cz;tgtT=1.2;const n=selU.length;let chopper=null;
 if(tree)chopper=selU.find(u=>roleOf(u)==='worker')||null;   // only a worker chops; the rest walk there
 selU.forEach((u,i)=>{const a=i/n*6.283,r=n>1?.7+.25*n:0;
  if(u===chopper){if(u.job)u.job.claimedBy=null;u.job=tree;tree.claimedBy=u;u.cmd=null;u.ctl=0}else{u.cmd={x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r}}})}   // R9: selection STAYS until you unselect
let lastTapT=0,lastTapX=0,lastTapY=0;
function command(e){ray.setFromCamera(ndc(e),AC);const g=ray.ray.intersectPlane(gp,new THREE.Vector3());
 if(bmode){if(g)placeStruct(bmode,g.x,g.z);return}
 const h=ray.intersectObjects(objs.filter(o=>!o.dead).map(o=>o.mesh),true)[0];let o=null;if(h){let n=h.object;while(n&&!n.userData.o)n=n.parent;o=n&&n.userData.o}
 const isU=o&&!o.dead&&(o===player||teamOf(o)==='survivor'),now=performance.now(),dbl=now-lastTapT<380&&Math.hypot(e.clientX-lastTapX,e.clientY-lastTapY)<40;lastTapT=dbl?0:now;lastTapX=e.clientX;lastTapY=e.clientY;
 if(dbl){if(isU){selU.length=0;for(const u of objs)if(!u.dead&&u.rb&&u.type===o.type&&(u===player||teamOf(u)==='survivor'))selU.push(u)}   // double tap a unit = select ALL of that same kind only (soldiers only / workers only)
  else selU.length=0;return}                                                                                                                  // double tap empty = unselect everything
 if(isU){const i=selU.indexOf(o);if(i>=0)selU.splice(i,1);else{selU.length=0;selU.push(o)}return}   // tap a unit = select just it (tap it again = unselect)
 if(selU.length&&((o&&o.type==='tree')||g)){issue(o&&o.type==='tree'?o:null,g);return}   // selected units keep going wherever you tap
}
$('bw').onclick=()=>setB('wall');$('bt').onclick=()=>setB('tower');$('bs').onclick=()=>{bsty=(bsty+1)%BSTY.length;pbLabel()};pbLabel();

