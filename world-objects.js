// WORLD OBJECTS: `objs`, `build()` (tree/rock/zombie/wall/tower/worker/crate), `make`, `apply`, `remove`, prefabs table, `place`, `focus`, brain helpers (`teamOf`…).
// Selection/inspector bindings: ui-inspector.js · GLB assets: world-assets.js
// ---------- Objects & assets ----------
const objs=[],assets={};let nid=1,sel=null,tool='select',playing=false;
const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.04,8,32),new THREE.MeshBasicMaterial({color:0xffee55}));ring.rotation.x=Math.PI/2;ring.position.y=.05;ring.visible=false;S.add(ring);
const M=c=>{const m=new THREE.MeshStandardMaterial({roughness:.9});m.color.setHex(c).convertSRGBToLinear();return m};   // colours are typed as sRGB hex
// Brain component: o.comps.brain={team:'enemy'|'survivor'|'none',goal:''}. Legacy zombie/worker without it fall back to their type. Any model/asset can carry it.
const teamOf=o=>o.surv?'survivor':o.comps.brain?o.comps.brain.team:(o.type==='zombie'?'enemy':o.type==='worker'?'survivor':'none'),goalOf=o=>(o.comps.brain&&o.comps.brain.goal)||'',isUnit=o=>teamOf(o)!=='none';
const eyeM=()=>{const m=new THREE.MeshBasicMaterial();m.color.setHex(0xff3b2a).convertSRGBToLinear();m.userData.eye=1;return m};
function norm(root){const b=new THREE.Box3().setFromObject(root),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),s=1.6/Math.max(sz.x,sz.y,sz.z);
 const g=new THREE.Group();root.position.set(-c.x,-b.min.y,-c.z);const inner=new THREE.Group();inner.add(root);inner.scale.setScalar(s);g.add(inner);
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();   // imported models without normals would render pitch black
 if(!o.material.map&&o.material.color&&o.material.color.getHex()===0xffffff)o.material=M(0x6b7a4a)}});return g}
const dflt=t=>DEFS[t]?DEFS[t].comps():(t==='a:soldier-ak'||t==='a:soldier-colt')?{body:'dynamic',shape:'capsule',hp:10,speed:1.6,brain:{team:'survivor',goal:'',style:'ranged',weapon:t==='a:soldier-ak'?'ak':'colt'}}:t==='tree'?{body:'static',shape:'cylinder',r:.25,h:.6,hp:3,resource:{kind:'wood',amount:3}}:t==='wall'?{body:'static',shape:'box',hp:10,struct:true,wallSegment:true}:t==='tower'?{body:'static',shape:'cylinder',hp:15,struct:true,turret:{range:9.5,rate:1,dmg:1,h:2.2,color:0xff9a3c},light:Object.assign(newLight('lamp'),{kind:'tower',color:0xff7a1a,range:15,intensity:.9,flicker:.15,h:2.2})}:t==='fire'?{body:'none',shape:'cylinder',light:newLight('fire')}:t==='lamp'?{body:'static',shape:'cylinder',r:.15,h:2.3,light:newLight('lamp')}:t==='rock'?{body:'static',shape:'sphere'}:t==='worker'?{body:'dynamic',shape:'capsule',hp:3,brain:{team:'survivor',goal:''}}:t==='zombie'?{body:'dynamic',shape:'capsule',hp:3,speed:1.6,dmg:1,range:12,brain:{team:'enemy',goal:''}}:t==='crate'?{body:'dynamic',shape:'box'}:{body:'static',shape:'capsule'};
function build(type){if(DEFS[type])return DEFS[type].build();if(type==='tower')return DEFS.tower_stone.build();   // R34: old towers look the same as stone towers
 const g=new THREE.Group();
 if(type==='tree'){const t=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,.8,8),M(0x6b4a2b));t.position.y=.4;const l=new THREE.Mesh(new THREE.SphereGeometry(.65,16,12),M(0x2f7d32));l.position.y=1.25;g.add(t,l);g.traverse(o=>o.isMesh&&(o.castShadow=true))}
 else if(type==='rock'){const r=new THREE.Mesh(new THREE.DodecahedronGeometry(.45,0),M(0x8a8f94));r.scale.y=.7;r.position.y=.25;r.castShadow=true;g.add(r)}
 else if(type==='zombie'){const b=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),M(0x7cb342));b.scale.y=.95;b.position.y=.45;g.add(b);
 for(const sx of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.1,8,8),eyeM());e.position.set(sx*.16,.58,.37);const a=new THREE.Mesh(new THREE.SphereGeometry(.12,8,8),M(0x689f38));a.position.set(sx*.42,.4,.25);g.add(e,a)}g.traverse(o=>o.isMesh&&(o.castShadow=true))}
 else if(type==='wall'){
  // Compact concertina barbed-wire obstacle: a readable 3D coil, reinforced ends and ground anchors.
  const wire=new THREE.MeshStandardMaterial({color:0x687477,metalness:.78,roughness:.48}),
        dark=new THREE.MeshStandardMaterial({color:0x252d30,metalness:.68,roughness:.62}),
        barb=new THREE.MeshStandardMaterial({color:0x929b9d,metalness:.82,roughness:.4});
  const length=1.28, radius=.285, turns=5.2, centerY=.305;
  // Two interwoven helical wires create a continuous concertina coil rather than a flat fence grid.
  for(let phase=0;phase<2;phase++){
   const pts=[],steps=104;
   for(let i=0;i<=steps;i++){
    const u=i/steps, a=u*turns*Math.PI*2+phase*Math.PI;
    pts.push(new THREE.Vector3(-length/2+u*length,centerY+Math.cos(a)*radius,Math.sin(a)*radius*.78));
   }
   const curve=new THREE.CatmullRomCurve3(pts);
   const coil=new THREE.Mesh(new THREE.TubeGeometry(curve,104,.019,6,false),wire);
   coil.castShadow=true;coil.receiveShadow=true;g.add(coil);
  }
  for(const x of [-.57,.57]){
   const hoop=new THREE.Mesh(new THREE.TorusGeometry(radius,.025,7,24),dark);
   hoop.rotation.y=Math.PI/2;hoop.scale.x=.78;hoop.position.set(x,centerY,0);hoop.castShadow=true;g.add(hoop);
  }
  for(const z of [-.205,.205]){
   const skid=new THREE.Mesh(new THREE.BoxGeometry(1.18,.055,.065),dark);
   skid.position.set(0,.045,z);skid.castShadow=true;g.add(skid);
  }
  for(const x of [-.48,-.16,.16,.48]){
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.43,7),dark);
   post.position.set(x,.205,0);post.rotation.z=(x===-.48||x===.16)?-.24:.24;post.castShadow=true;g.add(post);
   const foot=new THREE.Mesh(new THREE.BoxGeometry(.19,.045,.09),dark);
   foot.position.set(x,.075,0);foot.rotation.y=.12;foot.castShadow=true;g.add(foot);
  }
  for(let i=0;i<18;i++){
   const u=(i+.35)/18,a=u*turns*Math.PI*2;
   const x=-length/2+u*length,y=centerY+Math.cos(a)*radius,z=Math.sin(a)*radius*.78;
   const spike=new THREE.Mesh(new THREE.ConeGeometry(.027,.105,5),barb);
   spike.position.set(x,y+.015,z);spike.rotation.z=Math.PI/2-Math.atan2(Math.sin(a),Math.cos(a));spike.castShadow=true;g.add(spike);
  }
 }
 else if(type==='tower'){const c=new THREE.Mesh(new THREE.CylinderGeometry(.45,.55,2,10),M(0x795548));c.position.y=1;const t=new THREE.Mesh(new THREE.SphereGeometry(.6,12,8),M(0xd84315));t.position.y=2.2;t.material.emissive.setHex(0xff6a00);t.material.emissiveIntensity=0;g.userData.glow=t;g.add(c,t);g.traverse(o=>o.isMesh&&(o.castShadow=true))}
 else if(type==='worker'){const b=new THREE.Mesh(new THREE.SphereGeometry(.32,14,10),M(0x42a5f5));b.position.y=.34;const hd=new THREE.Mesh(new THREE.SphereGeometry(.2,12,8),M(0xffe0b2));hd.position.y=.72;const ht=new THREE.Mesh(new THREE.SphereGeometry(.21,12,6,0,6.283,0,1.4),M(0xffca28));ht.position.y=.76;g.add(b,hd,ht)}
 else if(type==='fire')return buildFire();
 else if(type==='lamp')return buildLamp();
 else if(type==='crate'){const b=new THREE.Mesh(new THREE.BoxGeometry(.8,.8,.8),M(0xb07a3c));b.position.y=.4;b.castShadow=true;g.add(b)}
 else{const a=assets[type.slice(2)];if(!a)return g;g.add(a.proto.clone(true))}return g}
function make(type,x,z,rot=0,s=1,comps){const o={id:nid++,type,x,z,rot,s,comps:comps||dflt(type),mesh:build(type)};o.mesh.userData.o=o;o.mesh.rotation.order='YXZ';o.mesh.traverse(m=>{if(m.isMesh)m.receiveShadow=true});if(o.comps.mats)matApply(o);apply(o);S.add(o.mesh);objs.push(o);return o}
function apply(o){if(o.gzSock){sockGizmoApply(o);return}if(o.gzKid){kidFitApply(o);return}if(o.comps.connect)connMoved(o);const x=o.comps.xf||{},D=Math.PI/180;o.mesh.position.set(o.x,x.y||0,o.z);o.mesh.rotation.set((x.rx||0)*D,o.rot*D,(x.rz||0)*D);o.mesh.scale.set(o.s*(x.sx||1),o.s*(x.sy||1),o.s*(x.sz||1));   // comps.xf = extra editor transform (height, tilt, per-axis scale) set by editor-gizmo.js; gzSock/gzKid = COMPOSE gizmo shims (world-compose.js)
 if(o===sel){ring.position.x=o.x;ring.position.z=o.z;ring.scale.setScalar(o.s)}}
function remove(o,silent){if(window.COMPOSE){const kids=COMPOSE.kidsOf(o);for(const k of kids)COMPOSE.detach(k,true);if(o.comps.parent)COMPOSE.detach(o,true)}   // attached children stay in the world (editor delete never destroys them)
 if(o.comps.connect)connUnreg(o);S.remove(o.mesh);objs.splice(objs.indexOf(o),1);oidSig=-1;if(sel===o)select(null)}
const prefabs={};let pn=1;
function place(x,z){if(DEFS[tool]){const D=DEFS[tool],c=D.connect;if(c){const k=connCell(c,x,z);if(connAt(c.group,k[0],k[1]))return msg('That cell is already built');x=k[0]*(c.cell||1);z=k[1]*(c.cell||1)}const r=select(make(tool,x,z,0,1));if(typeof histMark==='function')histMark('place');return r}
 if(tool==='prefab'){const p=prefabs[$('psel').value];if(!p)return msg('Save a prefab first (Assets panel)');const o=p.kids?COMPOSE.makeTree(p,x,z,Math.random()*360|0,1):make(p.type,x,z,Math.random()*360|0,p.s,JSON.parse(JSON.stringify(p.comps)));if(typeof histMark==='function')histMark('place prefab');return select(o)}
 const r=select(make(tool==='asset'?'a:'+$('asel').value:tool,x,z,Math.random()*360|0,tool==='asset'||tool==='zombie'||tool==='worker'||tool==='fire'||tool==='lamp'?1:.8+Math.random()*.5));if(typeof histMark==='function')histMark('place');return r}
function focus(){if(sel){cam.t.set(sel.x,0,sel.z);cam.d=Math.min(cam.d,12)}}
