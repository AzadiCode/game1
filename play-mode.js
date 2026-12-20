// PLAY MODE: Play/Stop button, game camera switch, snapshot/restore of the editor scene, `spawnWorker`.
// ---------- Runtime: separate game camera, isolated state ----------
let snapshot=null,player=null,stick=null,vel=new THREE.Vector3();
$('play').onclick=()=>{
 if(!playing){if(!RAPIER)return msg('Physics failed to load (Rapier CDN) — cannot play');
  const as=objs.filter(o=>o.type[0]==='a'),p=(sel&&sel.type[0]==='a'&&teamOf(sel)!=='enemy'?sel:as.find(o=>teamOf(o)==='none')||as.find(o=>teamOf(o)==='survivor'));   // player = selected asset, else first neutral asset, else first survivor asset (never an enemy)if(!p)return msg('Place an asset first (it becomes the player), then Play');
  playing=true;player=p;savedCam={t:cam.t.clone(),yaw:cam.yaw,pitch:cam.pitch,d:cam.d};cam.t.set(p.x,0,p.z);Object.assign(cam,{pitch:1.05,d:24,yaw:0});cur.t.copy(cam.t);Object.assign(cur,{pitch:1.05,d:24,yaw:0});AC=gameCam;order=null;popT=30;setB(null);objs.forEach(o=>o.claimedBy=null);snapshot=objs.map(o=>[o,o.x,o.z,o.rot]);ring.visible=false;$('insp').style.display='none';grid.visible=false;$('play').textContent='■ Stop';
  T=0;kills=0;over=false;spawnT=2;spawned=[];startPhys();player.hp=10;wood=10;gameStart();$('pb').style.display='flex';if(!objs.some(o=>teamOf(o)==='survivor'&&o!==player))for(let i=0;i<3;i++)spawnWorker(i*2.1)}
 else{playing=false;AC=editCam;if(savedCam){cam.t.copy(savedCam.t);Object.assign(cam,{yaw:savedCam.yaw,pitch:savedCam.pitch,d:savedCam.d});cur.t.copy(cam.t);Object.assign(cur,{yaw:cam.yaw,pitch:cam.pitch,d:cam.d})}tgt.visible=false;stopPhys();spawned.forEach(remove);spawned=[];for(const[o,x,z,r]of snapshot){o.x=x;o.z=z;o.rot=r;apply(o)}objs.forEach(o=>{o.dead=false;o.mesh.visible=true});connRebuildAll();
  gameEnd();$('pb').style.display='none';grid.visible=true;$('play').textContent='▶ Play';select(sel);msg('Editor')}};

function spawnWorker(a){const w=make('worker',core.x+Math.cos(a)*2.5,core.z+Math.sin(a)*2.5,0,1);spawned.push(w);addBody(w)}
