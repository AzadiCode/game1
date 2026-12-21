// GAME STRATEGY: structure building (`placeStruct`, Wall/Tower buttons) and survivor selection/orders (`updSel`, `issue`, `command`).
// ---- building uses DEFS (engine-traits.js / world-structures.js): the style button picks Stone / Wood / Metal; walls auto-connect on the grid, towers are hub nodes the walls attach to.
const BSTY=[['stone','Stone'],['wood','Wood'],['metal','Metal']];let bsty=0;
const bType=k=>k==='wall'?'wall_'+BSTY[bsty][0]:'tower_'+(bsty===1?'wood':'stone');
function pbLabel(){const w=defOf(bType('wall')),t=defOf(bType('tower'));$('bw').textContent=w.name+' 🪵'+w.cost;$('bt').textContent=t.name+' 🪵'+t.cost;$('bs').textContent='🎨 '+BSTY[bsty][1]}
function placeStruct(kind,x,z,rot){if(!playing||over)return null;const t=bType(kind),D=defOf(t),c=D.connect,g=c.cell||1,k=connCell(c,x,z),ex=connAt(c.group,k[0],k[1]);
 if(ex){   // a tower may replace a wall piece we built ourselves (half the wood comes back)
  if(c.mode==='hub'&&spawned.includes(ex)&&ex.comps.connect&&ex.comps.connect.mode==='arms'){if(ex.rb){W.removeRigidBody(ex.rb);ex.rb=null}spawned.splice(spawned.indexOf(ex),1);wood+=Math.floor((defOf(ex.type)?defOf(ex.type).cost:2)/2);remove(ex)}else return null}
 if(wood<D.cost)return null;wood-=D.cost;const o=make(t,k[0]*g,k[1]*g,rot||0,1);spawned.push(o);addBody(o);return o}
// ---------- R33: building = PREVIEW -> ✓ Build -> (↶ Undo). Nothing costs wood until you confirm, so a slip never wastes anything. ----------
// Walls: drag = ONE straight line (locks to the dominant axis, no wobble); several drags add up. Towers: tap = ghost (tap it again = remove). The stairs of a tower always face the base.
const PEND={cells:new Map(),stack:[]},BUILT=[];let wallDraw=null,ghostG=null,_pt=0;
const GHM={ok:new THREE.MeshBasicMaterial({color:0x66ff99,transparent:true,opacity:.42,depthWrite:false,fog:false}),bad:new THREE.MeshBasicMaterial({color:0xff6a6a,transparent:true,opacity:.42,depthWrite:false,fog:false})};GHM.ok.userData.noVis=GHM.bad.userData.noVis=true;
const GHW=new THREE.BoxGeometry(1,1.1,.36),GHP=new THREE.BoxGeometry(.5,1.1,.5),GHT=new THREE.CylinderGeometry(.6,.6,3.2,14),GHS=new THREE.BoxGeometry(.6,.08,2.6);
const gcell=()=>defOf(bType('wall')).connect,ckey=c=>c.kind+c.ix+','+c.iz;
const validCell=c=>{const ex=connAt(gcell().group,c.ix,c.iz);return c.kind==='w'?!ex:(!ex||(spawned.includes(ex)&&ex.comps.connect&&ex.comps.connect.mode==='arms'))};
function costOf(c){const D=defOf(bType(c.kind==='t'?'tower':'wall')),ex=connAt(gcell().group,c.ix,c.iz);return ex?Math.max(0,D.cost-Math.floor((defOf(ex.type)?defOf(ex.type).cost:2)/2)):D.cost}
const pendCost=()=>{let s=0;for(const c of PEND.cells.values())s+=costOf(c);return s};
function ghostRefresh(){if(!ghostG){ghostG=new THREE.Group();S.add(ghostG)}
 while(ghostG.children.length)ghostG.remove(ghostG.children[0]);
 if(playing){const list=[...PEND.cells.values()];if(wallDraw)for(const c of wallDraw.cells)if(!PEND.cells.has(ckey(c)))list.push(c);
  let need=0;for(const c of list)need+=costOf(c);const mat=wood>=need?GHM.ok:GHM.bad;
  for(const c of list){if(c.kind==='t'){const m=new THREE.Mesh(GHT,mat);m.position.set(c.ix,1.6,c.iz);ghostG.add(m);const r=towerRotFor(c.ix,c.iz)*Math.PI/180,q=new THREE.Mesh(GHS,mat);q.position.set(c.ix+Math.sin(r)*1.9,.05,c.iz+Math.cos(r)*1.9);q.rotation.y=r;ghostG.add(q)}
   else{const m=new THREE.Mesh(c.ax?GHW:GHP,mat);m.position.set(c.ix,.55,c.iz);if(c.ax==='z')m.rotation.y=Math.PI/2;ghostG.add(m)}}}
 bconfUpd()}
function bconfUpd(){const el=$('bconf');if(!el)return;const n=PEND.cells.size,show=playing&&!over&&(bmode||n);el.style.display=show?'flex':'none';if(!show)return;const cost=pendCost();
 $('bok').style.display=n?'':'none';$('bok').textContent='✓ Build 🪵'+cost+' ('+n+')';$('bok').classList.toggle('bad',wood<cost);$('bun').style.display=(n||BUILT.length)?'':'none';$('bun').textContent=n?'↶ Undo':'↶ Undo last build'}
function pendClear(){PEND.cells.clear();PEND.stack.length=0;wallDraw=null;ghostRefresh()}
function pendTower(x,z){const k=connCell(gcell(),x,z),c={kind:'t',ix:k[0],iz:k[1]},key=ckey(c);if(PEND.cells.has(key)){PEND.cells.delete(key);for(const s of PEND.stack){const i=s.indexOf(key);if(i>=0)s.splice(i,1)}}else if(validCell(c)){PEND.cells.set(key,c);PEND.stack.push([key])}ghostRefresh()}
function pendConfirm(){if(!PEND.cells.size||!playing||over)return;const cost=pendCost();if(wood<cost){$('bok').textContent='Need 🪵'+cost+' · have '+wood;setTimeout(bconfUpd,1400);return}
 const w0=wood,made=[],all=[...PEND.cells.values()];for(const c of all.filter(c=>c.kind==='w')){const o=placeStruct('wall',c.ix,c.iz);if(o)made.push(o)}
 for(const c of all.filter(c=>c.kind==='t')){const o=placeStruct('tower',c.ix,c.iz,towerRotFor(c.ix,c.iz));if(o)made.push(o)}
 BUILT.push({objs:made,paid:w0-wood});PEND.cells.clear();PEND.stack.length=0;wallDraw=null;ghostRefresh()}
function pendUndo(){if(PEND.stack.length){for(const key of PEND.stack.pop())PEND.cells.delete(key);ghostRefresh();return}
 if(BUILT.length){const b=BUILT.pop();for(const o of b.objs){if(o.dead)continue;if(o.rb){try{W.removeRigidBody(o.rb)}catch(e){}o.rb=null}const i=spawned.indexOf(o);if(i>=0)spawned.splice(i,1);remove(o);o.dead=true}wood+=b.paid;ghostRefresh()}}   // full refund
function pendTick(){if(PEND.cells.size&&(_pt=(_pt+1)%15)===0)ghostRefresh()}
function beginStructDraw(e){if(!playing||over||bmode!=='wall')return false;const g=groundAt(e);if(!g)return false;const k=connCell(gcell(),g.x,g.z),c={kind:'w',ix:k[0],iz:k[1],ax:null};wallDraw={start:k,t:k,cells:validCell(c)?[c]:[]};ghostRefresh();return true}
function updateStructDraw(e){if(!wallDraw)return;const g=groundAt(e);if(!g)return;const t=connCell(gcell(),g.x,g.z);if(t[0]===wallDraw.t[0]&&t[1]===wallDraw.t[1])return;wallDraw.t=t;const s=wallDraw.start,dx=Math.abs(t[0]-s[0]),dz=Math.abs(t[1]-s[1]),ax=dx>=dz?'x':'z',end=ax==='x'?[t[0],s[1]]:[s[0],t[1]],cells=[];
 for(const q of[s,...connLine(s,end)]){const c={kind:'w',ix:q[0],iz:q[1],ax:(dx||dz)?ax:null};if(validCell(c))cells.push(c)}wallDraw.cells=cells;ghostRefresh()}   // straight line only: locks to the longer axis
function endStructDraw(){if(!wallDraw)return;const keys=[];for(const c of wallDraw.cells){const key=ckey(c);if(!PEND.cells.has(key)){PEND.cells.set(key,c);keys.push(key)}}if(keys.length)PEND.stack.push(keys);wallDraw=null;ghostRefresh()}
function setB(k){bmode=bmode===k?null:k;$('bw').classList.toggle('on',bmode==='wall');$('bt').classList.toggle('on',bmode==='tower');bconfUpd()}
// ---------- Strategy: select survivors (tap), then tap ground / tree to send them. Un-ordered survivors keep their natural AI. ----------
const selU=[],selRings=[];let survList=[],tgtT=0;
function updSel(){for(let i=selU.length-1;i>=0;i--)if(selU[i].dead)selU.splice(i,1);
 while(selRings.length<selU.length){const m=new THREE.Mesh(new THREE.TorusGeometry(.7,.05,8,28),new THREE.MeshBasicMaterial({color:0x66ff99,transparent:true,opacity:.9,fog:false}));m.material.userData.eye=1;m.rotation.x=Math.PI/2;m.visible=false;S.add(m);selRings.push(m)}
 selRings.forEach((m,i)=>{const o=selU[i];m.visible=!!o;if(o){m.position.set(o.x,.06+(o.gy||0),o.z);m.scale.setScalar(Math.max(.8,o.s||1))}})}
function issue(tree,g){const cx=tree?tree.x:g.x,cz=tree?tree.z:g.z;tgt.position.x=cx;tgt.position.z=cz;tgtT=1.2;const n=selU.length;let chopper=null;
 if(tree)chopper=selU.find(u=>roleOf(u)==='worker')||null;   // only a worker chops; the rest walk there
 selU.forEach((u,i)=>{const a=i/n*6.283,r=n>1?.7+.25*n:0;leavePost(u);
  if(u===chopper){if(u.job)u.job.claimedBy=null;u.job=tree;tree.claimedBy=u;u.cmd=null;u.ctl=0}else{u.cmd={x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r}}})}   // R9: selection STAYS until you unselect
let lastTapT=0,lastTapX=0,lastTapY=0;
function command(e){ray.setFromCamera(ndc(e),AC);const g=ray.ray.intersectPlane(gp,new THREE.Vector3());
 if(bmode){if(g&&bmode==='tower')pendTower(g.x,g.z);return}
 const h=ray.intersectObjects(objs.filter(o=>!o.dead).map(o=>o.mesh),true)[0];let o=null;if(h){let n=h.object;while(n&&!n.userData.o)n=n.parent;o=n&&n.userData.o}
 const isU=o&&!o.dead&&(o===player||teamOf(o)==='survivor'),now=performance.now(),dbl=now-lastTapT<380&&Math.hypot(e.clientX-lastTapX,e.clientY-lastTapY)<40;lastTapT=dbl?0:now;lastTapX=e.clientX;lastTapY=e.clientY;
 if(dbl){if(isU){selU.length=0;for(const u of objs)if(!u.dead&&u.rb&&u.type===o.type&&(u===player||teamOf(u)==='survivor'))selU.push(u)}   // double tap a unit = select ALL of that same kind only (soldiers only / workers only)
  else selU.length=0;return}                                                                                                                  // double tap empty = unselect everything
 if(isU){const i=selU.indexOf(o);if(i>=0)selU.splice(i,1);else{selU.length=0;selU.push(o)}return}   // tap a unit = select just it (tap it again = unselect)
 if(selU.length&&o&&stairOf(o)){garrisonCmd(o);return}   // R33: tap a tower with soldiers selected = they climb it and defend from the top
  if(selU.length&&((o&&o.type==='tree')||g)){issue(o&&o.type==='tree'?o:null,g);return}   // selected units keep going wherever you tap
}
$('bw').onclick=()=>setB('wall');$('bt').onclick=()=>setB('tower');$('bs').onclick=()=>{bsty=(bsty+1)%BSTY.length;pbLabel();ghostRefresh()};pbLabel();$('bok').onclick=pendConfirm;$('bun').onclick=pendUndo;$('bno').onclick=pendClear;

