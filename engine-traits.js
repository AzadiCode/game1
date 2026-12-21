// TRAITS ENGINE (R27): object DEFINITIONS (`def`) + TRAITS (capabilities any object can carry) + AUTO-CONNECT (walls/fences/pipes join their neighbours by themselves) + geometry helpers.
// provides: DEFS, def, defOf, TRAITS, trait, traitHas/traitData/traitAdd/traitRemove, turretOf, traitsTick, traitsOnDeath, connAt/connCell/connLine/connPlace/connMoved/connUnreg/connRebuildAll, connPaintStart/Move/End, connBody/connShapes, boxGeo, mergeGeos, uvWorld, scaleUV, beamGeo | needs: THREE, objs, make, apply, select, tool, groundAt, msg, ENV, newLight, W/RAPIER (physics, call time only)
// DATA: every trait stores its data in `o.comps.<traitId>` (saved / duplicated / prefab / exported with the object, like `light` and `brain`). A DEF = a type id with a model builder + default comps:
//       "a wall" is just   model parts + `connect` trait + `struct` trait.   Adding the `connect` trait to ANY object (even an imported GLB) makes it snap to a grid and join neighbours of the same group.
// AUTO-CONNECT: objects with the same `connect.group` that sit in neighbouring grid cells are linked. mode 'arms' (def provides hub+arms parts, shown by neighbour bitmask N=1 E=2 S=4 W=8),
//               'hub' (a node such as a tower: walls attach to it), 'rotate' (any model: turns to follow the line, optional `fit` stretches it to the cell width).
const DEFS={},TRAITS={};
const def=(id,d)=>{d.id=id;d.comps=d.comps||(()=>defComps(d));DEFS[id]=d;return d},defOf=t=>DEFS[t],trait=(id,t)=>{t.id=id;TRAITS[id]=t;return t};
function defComps(d){const c={body:'static',shape:'box',hp:d.hp||10,struct:true};if(d.connect)c.connect=Object.assign({},d.connect);if(d.turret)c.turret=Object.assign({},d.turret);if(d.light)c.light=d.light();return c}
const traitHas=(o,id)=>{const t=TRAITS[id];return !!t&&(t.has?t.has(o):!!o.comps[id])},traitData=(o,id)=>{const t=TRAITS[id];return t&&t.data?t.data(o):o.comps[id]};
function traitAdd(o,id){const t=TRAITS[id];if(!t||traitHas(o,id))return;t.add(o);if(t.init)t.init(o);if(typeof histMark==='function')histMark('add trait '+id)}
function traitRemove(o,id){const t=TRAITS[id];if(!t||!traitHas(o,id))return;if(t.dispose)t.dispose(o);t.del(o);if(typeof histMark==='function')histMark('remove trait '+id)}
function traitChanged(o,id){const t=TRAITS[id];if(t&&t.change)t.change(o)}
// ---------- TAGS: universal identity labels. They never hard-wire behaviour — behaviour systems (AI, Flow, interactions) look them up. ----------
const hasTag=(o,t)=>!!(o.comps.tags&&o.comps.tags.includes(t)),tagged=t=>objs.filter(o=>!o.dead&&hasTag(o,t));
const TAG_CHIPS=['survivor','enemy','resource','weapon','equipment','building','vehicle','interactive','tree','rock'];

// ---------- geometry helpers (used by world-structures.js; world-space UVs keep textures continuous across neighbouring cells) ----------
const boxGeo=(w,h,d,x=0,y=0,z=0)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);return g};
function beamGeo(x0,y0,z0,x1,y1,z1,w,h){const d=new THREE.Vector3(x1-x0,y1-y0,z1-z0),L=d.length(),g=new THREE.BoxGeometry(w,h||w,L);g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),d.normalize())));g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return g}
function mergeGeos(list){let vc=0,ic=0;for(const g of list){vc+=g.attributes.position.count;ic+=g.index?g.index.count:g.attributes.position.count}
 const P=new Float32Array(vc*3),N=new Float32Array(vc*3),U=new Float32Array(vc*2),I=vc<65535?new Uint16Array(ic):new Uint32Array(ic);let vo=0,io=0;
 for(const g of list){const n=g.attributes.position.count;P.set(g.attributes.position.array,vo*3);N.set(g.attributes.normal.array,vo*3);U.set(g.attributes.uv.array,vo*2);
  if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)I[io+i]=a[i]+vo;io+=a.length}else{for(let i=0;i<n;i++)I[io+i]=vo+i;io+=n}vo+=n}
 const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(P,3));m.setAttribute('normal',new THREE.BufferAttribute(N,3));m.setAttribute('uv',new THREE.BufferAttribute(U,2));m.setIndex(new THREE.BufferAttribute(I,1));return m}
function uvWorld(geo,cx,cz,k){const p=geo.attributes.position.array,n=geo.attributes.normal.array,u=geo.attributes.uv.array;   // box-projected UV from WORLD position (cx,cz = object origin) → bricks line up across cells
 for(let i=0,c=geo.attributes.position.count;i<c;i++){const x=p[i*3]+cx,y=p[i*3+1],z=p[i*3+2]+cz,ax=Math.abs(n[i*3]),ay=Math.abs(n[i*3+1]),az=Math.abs(n[i*3+2]);
  if(ax>=ay&&ax>=az){u[i*2]=z*k;u[i*2+1]=y*k}else if(az>=ay){u[i*2]=x*k;u[i*2+1]=y*k}else{u[i*2]=x*k;u[i*2+1]=z*k}}
 geo.attributes.uv.needsUpdate=true}
function scaleUV(g,su,sv){const u=g.attributes.uv.array;for(let i=0;i<u.length;i+=2){u[i]*=su;u[i+1]*=sv}return g}

// ---------- traits ----------
// field types: num{min,max,step} · bool · sel{opts:[[value,label]]} · color (0xRRGGBB number) · text.  Optional per-trait hooks: init(o) dispose(o) change(o) (after a field edit) · has(o)/data(o) when the data does not live in comps[id].
const TUR0={range:9.5,rate:1,dmg:1,h:2.2,color:0xff9a3c},turretOf=o=>o.comps.turret||(o.type==='tower'?TUR0:null);   // legacy 'tower' objects keep shooting
trait('struct',{label:'Structure',icon:'🏗',desc:'Enemies can attack and destroy it; it grows the safe base area. Health lives in the Health capability.',has:o=>!!o.comps.struct,data:o=>o.comps,
 add(o){o.comps.struct=true;if(!o.comps.hp)o.comps.hp=10},del(o){delete o.comps.struct},fields:[]});
trait('connect',{label:'Auto-connect',icon:'🧱',desc:'Snaps to a grid and links with neighbours of the same group (walls, fences, pipes…). On any model.',
 add(o){o.comps.connect={group:'wall',cell:1,mode:o.mesh.userData.conn?'arms':'rotate',snap:true,every:3,fit:false}},init(o){connMoved(o,true)},change(o){connMoved(o,true)},
 del(o){connUnreg(o);delete o.comps.connect;if(o.comps.xf&&o.comps.xf.sx!==undefined){delete o.comps.xf.sx;apply(o)}},
 fields:[{k:'group',label:'Group',type:'text'},{k:'mode',label:'Mode',type:'sel',opts:[['arms','Arms (model parts)'],['hub','Hub (tower / node)'],['rotate','Rotate to follow line']]},
  {k:'cell',label:'Cell size',type:'num',min:.25,max:4,step:.25},{k:'snap',label:'Snap to grid',type:'bool'},{k:'every',label:'Post every N cells',type:'num',min:0,max:8,step:1},{k:'fit',label:'Fit length to cell',type:'bool'}]});
trait('turret',{label:'Turret',icon:'🎯',desc:'Shoots the nearest enemy in range during Play.',add(o){o.comps.turret=Object.assign({},TUR0,{h:2.5})},del(o){delete o.comps.turret},
 fields:[{k:'range',label:'Range',type:'num',min:2,max:30,step:.5},{k:'rate',label:'Shots / sec',type:'num',min:.2,max:6,step:.1},{k:'dmg',label:'Damage',type:'num',min:.1,max:10,step:.1},{k:'h',label:'Muzzle height',type:'num',min:.3,max:8,step:.1},{k:'color',label:'Tracer colour',type:'color'}]});
trait('light',{label:'Light',icon:'💡',desc:'Flickering point light from the engine light pool.',add(o){o.comps.light=newLight('lamp')},del(o){delete o.comps.light},
 fields:[{k:'color',label:'Colour',type:'color'},{k:'intensity',label:'Intensity',type:'num',min:0,max:3,step:.05},{k:'range',label:'Range',type:'num',min:2,max:40,step:.5},{k:'flicker',label:'Flicker',type:'num',min:0,max:1,step:.05},{k:'h',label:'Height',type:'num',min:0,max:8,step:.1},{k:'shadow',label:'Cast shadows',type:'bool'}]});
trait('brain',{label:'Brain (unit AI)',icon:'🧠',desc:'Turns the object into a living unit: survivor or enemy.',
 add(o){o.comps.brain={team:'survivor',goal:''};const c=o.comps;if(c.body!=='dynamic'){c.body='dynamic';c.shape='capsule';c.hp=c.hp||5;c.speed=c.speed||1.6}},del(o){delete o.comps.brain},
 fields:[{k:'team',label:'Team',type:'sel',opts:[['survivor','Survivor'],['enemy','Enemy'],['none','None']]},{k:'style',label:'Style',type:'sel',opts:[['','Auto'],['ranged','Ranged'],['melee','Melee'],['worker','Worker']]},{k:'weapon',label:'Weapon',type:'sel',opts:[['','Default'],['ak','AK'],['colt','Colt']]}]});
// ---------- universal capabilities (R28): data-driven, schema-edited in the Traits panel, wired to the runtime ----------
trait('health',{label:'Health',icon:'❤️',desc:'How much damage it survives. The game applies it everywhere (bullets, melee, attacks).',has:o=>o.comps.hp!==undefined,data:o=>o.comps,
 add(o){o.comps.hp=o.comps.hp||10},del(o){delete o.comps.hp},fields:[{k:'hp',label:'Health',type:'num',min:1,max:500,step:1}]});
trait('damage',{label:'Damage',icon:'⚔️',desc:'Melee/contact damage and the reach of its attacks (enemies, melee survivors).',has:o=>o.comps.dmg!==undefined,data:o=>o.comps,
 add(o){o.comps.dmg=1;o.comps.range=o.comps.range||12},del(o){delete o.comps.dmg;delete o.comps.range},
 fields:[{k:'dmg',label:'Damage',type:'num',min:.1,max:10,step:.1},{k:'range',label:'Sense range',type:'num',min:1,max:40,step:1}]});
trait('movement',{label:'Movement',icon:'🏃',desc:'Walk speed (units/s) used by the AI and by Flow “move to”.',has:o=>o.comps.speed!==undefined,data:o=>o.comps,
 add(o){o.comps.speed=1.6},del(o){delete o.comps.speed},fields:[{k:'speed',label:'Speed',type:'num',min:0,max:8,step:.1}]});
trait('resource',{label:'Resource',icon:'🌲',desc:'Harvestable: workers (or Flow “collect”) get its amount when it is destroyed.',has:o=>!!o.comps.resource,data:o=>o.comps,
 add(o){o.comps.resource={kind:'wood',amount:3};if(!o.comps.hp)o.comps.hp=3},del(o){delete o.comps.resource},
 fields:[{k:'kind',label:'Kind',type:'sel',opts:[['wood','Wood'],['stone','Stone'],['scrap','Scrap']]},{k:'amount',label:'Amount',type:'num',min:1,max:50,step:1}]});
trait('storage',{label:'Storage',icon:'🎒',desc:'A small per-object inventory (e.g. wood gathered by Flow “collect”).',has:o=>!!o.comps.storage,data:o=>o.comps,
 add(o){o.comps.storage={wood:0}},del(o){delete o.comps.storage},fields:[{k:'wood',label:'Wood stored',type:'num',min:0,max:999,step:1}]});
const TRAIT_ORDER=['connect','struct','turret','light','brain','health','damage','movement','resource','storage'];

// glowing parts (o.mesh.userData.glow = [meshes]): brazier / lantern pulse at night, flash when the turret fires
function traitsTick(dt){const t=performance.now()/1000,nf=ENV.nightF||0;for(const o of objs){const G=o.mesh.userData.glow;if(!G||o.dead)continue;const b=o.mesh.userData.glowI||1.6,k=(.4+.6*nf)*(1+.16*Math.sin(t*9+o.id)+.09*Math.sin(t*23+o.id*2))+(o.flashT>0?1.1:0);for(const m of(Array.isArray(G)?G:[G])){const q=m&&m.material;if(q&&q.emissive)q.emissiveIntensity=b*k}}}   // R31: glow = single mesh OR array
function traitsOnDeath(o){if(o.comps.connect)connUnreg(o)}

// ---------- AUTO-CONNECT ----------
const CELLS=new Map(),DIRS=[{b:1,x:0,z:-1,a:Math.PI/2},{b:2,x:1,z:0,a:0},{b:4,x:0,z:1,a:-Math.PI/2},{b:8,x:-1,z:0,a:Math.PI}];   // b = bit, x/z = neighbour cell offset, a = yaw that turns an arm built along +X into that direction
const cK=(g,x,z)=>g+'|'+x+'|'+z,connCell=(c,x,z)=>{const g=c.cell||1;return[Math.round(x/g),Math.round(z/g)]};
function connAt(group,ix,iz){const o=CELLS.get(cK(group,ix,iz));return o&&!o.dead?o:null}
function connNear(grp,ix,iz){for(const d of DIRS){const n=connAt(grp,ix+d.x,iz+d.z);if(n)connRefresh(n)}}
function connReg(o){const c=o.comps.connect;if(!c)return;const k=connCell(c,o.x,o.z);o.cell=k;o.cgrp=c.group;o.ckey=cK(c.group,k[0],k[1]);CELLS.set(o.ckey,o);connUV(o);connRefresh(o);connNear(c.group,k[0],k[1])}
function connUnreg(o){if(!o.ckey)return;if(CELLS.get(o.ckey)===o)CELLS.delete(o.ckey);o.ckey=null;connNear(o.cgrp,o.cell[0],o.cell[1])}
function connFree(c,ix,iz){const g=c.group;for(let r=1;r<9;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if(Math.max(Math.abs(dx),Math.abs(dz))===r&&!connAt(g,ix+dx,iz+dz))return[ix+dx,iz+dz];return[ix,iz]}
function connMoved(o,force){const c=o.comps.connect;if(!c)return;const g=c.cell||1;
 if(c.snap!==false){let ix=Math.round(o.x/g),iz=Math.round(o.z/g);const oc=connAt(c.group,ix,iz);
  if(oc&&oc!==o){if(o.cell&&o.ckey){ix=o.cell[0];iz=o.cell[1]}else{const f=connFree(c,ix,iz);ix=f[0];iz=f[1]}}   // cell taken: stay where you were (or take the nearest free cell)
  o.x=ix*g;o.z=iz*g}
 const k=connCell(c,o.x,o.z);if(!force&&o.ckey&&o.cell&&o.cell[0]===k[0]&&o.cell[1]===k[1]&&o.cgrp===c.group)return;connUnreg(o);connReg(o)}
function connMask(o){const c=o.comps.connect;let m=0;if(!c||!o.cell)return 0;for(const d of DIRS)if(connAt(c.group,o.cell[0]+d.x,o.cell[1]+d.z))m|=d.b;return m}
const connPop=m=>(m&1)+(m>>1&1)+(m>>2&1)+(m>>3&1);
function connUV(o){const P=o.mesh.userData.conn;if(!P||!P.uv)return;for(const u of P.uv)uvWorld(u.geo,o.x,o.z,u.k)}
function connLen(o,c){if(c.len)return c.len;const m=o.mesh,r=m.rotation.y,s=m.scale.clone();m.rotation.y=0;m.scale.set(o.s,o.s,o.s);m.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(m);m.rotation.y=r;m.scale.copy(s);m.updateMatrixWorld(true);return c.len=Math.max(.01,b.max.x-b.min.x)}
function connRefresh(o){const c=o.comps.connect;if(!c||!o.cell)return;const m=connMask(o);o.cmask=m;if(c.mode==='hub')return;const P=o.mesh.userData.conn;
 if(c.mode==='arms'&&P){for(const d of DIRS){const A=P.arms[d.b];if(A)A.visible=!!(m&d.b)}
  const st=m===5||m===10;let mid=false;if(st&&c.every>0){const i=m===10?o.cell[0]:o.cell[1];mid=((i%c.every)+c.every)%c.every===0}   // straight run: a small post every N cells; ends / corners / T / cross / lone = full pillar
  if(P.hub)P.hub.visible=!st;if(P.mid)P.mid.visible=st&&mid}
 else{if(m){const rot=(m&10)||!(m&5)?0:90;if(o.rot!==rot){o.rot=rot;o.mesh.rotation.y=rot*Math.PI/180}}
  if(c.fit){const xf=o.comps.xf||(o.comps.xf={});xf.sx=(c.cell||1)/connLen(o,c);o.mesh.scale.x=o.s*xf.sx}}
 if(o.rb&&W)connShapes(o)}
function connRebuildAll(){CELLS.clear();for(const o of objs){o.ckey=null;o.cell=null}for(const o of objs)if(o.comps.connect&&!o.dead)connMoved(o,true)}

// physics: one fixed body per piece, colliders follow the visible arms (rebuilt when a neighbour appears/disappears, also during Play)
function connBody(o){const c=o.comps.connect,D=DEFS[o.type];if(!c||!D||!D.dim||c.mode==='rotate'||!W)return false;const d=D.dim,a=o.rot*Math.PI/360;
 o.rb=W.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(o.x,d.h/2,o.z).setRotation({x:0,y:Math.sin(a),z:0,w:Math.cos(a)}));o.oy=d.h/2;o.hp=o.comps.hp;o.cd=0;o.cols=[];connShapes(o);return true}
function connShapes(o){const D=DEFS[o.type],c=o.comps.connect;if(!o.rb||!W||!D||!D.dim)return;const d=D.dim,CD=RAPIER.ColliderDesc,g=c.cell||1,m=o.cmask!=null?o.cmask:connMask(o),h=d.h/2;
 for(const k of o.cols||[]){try{W.removeCollider(k,true)}catch(e){}}o.cols=[];
 const add=(cd,x,z)=>o.cols.push(W.createCollider(cd.setTranslation(x,0,z).setFriction(.6).setRestitution(0),o.rb));
 if(c.mode==='hub'){add(d.r?CD.cylinder(h,d.r):CD.cuboid(d.w/2,h,d.w/2),0,0);return}
 add(CD.cuboid(d.pw/2,h,d.pw/2),0,0);
 for(const q of DIRS)if(m&q.b){const L=g/4+.01;add(q.x?CD.cuboid(L,h,d.t/2):CD.cuboid(d.t/2,h,L),q.x*g/4,q.z*g/4)}}

// grid walking (4-connected, no diagonal gaps) + editor drag-painting
function connLine(a,b){const out=[],sx=Math.sign(b[0]-a[0]),sz=Math.sign(b[1]-a[1]),ax=Math.abs(b[0]-a[0]),az=Math.abs(b[1]-a[1]);let x=a[0],z=a[1],ix=0,iz=0;
 while(ix<ax||iz<az){if((.5+ix)/ax<(.5+iz)/az){x+=sx;ix++}else{z+=sz;iz++}out.push([x,z])}return out}
function connPlace(type,ix,iz){const D=DEFS[type],c=D.connect,g=c.cell||1;if(connAt(c.group,ix,iz))return null;return make(type,ix*g,iz*g,0,1)}
let paintSt=null;
function connPaintStart(e){const D=DEFS[tool];if(!D||!D.connect||D.connect.mode!=='arms')return false;const g=groundAt(e);if(!g)return false;const k=connCell(D.connect,g.x,g.z);paintSt={D,last:k};const o=connPlace(D.id,k[0],k[1]);if(o)select(o);return true}
function connPaintMove(e){if(!paintSt)return;const g=groundAt(e);if(!g)return;const t=connCell(paintSt.D.connect,g.x,g.z);if(t[0]===paintSt.last[0]&&t[1]===paintSt.last[1])return;let last=null;
 for(const q of connLine(paintSt.last,t)){const o=connPlace(paintSt.D.id,q[0],q[1]);if(o)last=o}paintSt.last=t;if(last)select(last)}
function connPaintEnd(){paintSt=null;if(typeof histMark==='function')histMark('paint walls')}
