// ---------- Natural motion helpers ----------
const CYC=170,TH0=1.745;
let core={x:0,z:0},fireR=9,fireG=null,nightF=0,flashT=0;
const sunDir=new THREE.Vector3();
const cWarm=new THREE.Color(1,.62,.36),cSun=new THREE.Color(1,.97,.9),cMoon=new THREE.Color(0x8fa8ff),cSkyN=new THREE.Color(0x151d3a),cSkyD=new THREE.Color(0xbfd9ff),cGrN=new THREE.Color(0x07090f),cGrD=new THREE.Color(0x557744),cDusk=new THREE.Color(0xff8a4a),cBG=new THREE.Color(0x020308);
// ---------- Sun / moon / campfire / vision sources ----------
function skyFX(th,el,dayF,dt,structs){
 const dusk=Math.max(0,1-Math.abs(el-.04)/.2),fl=1+.12*Math.sin(T*17)+.07*Math.sin(T*31+1.3)+.05*Math.sin(T*7.7);
 if(el>0){sunDir.set(Math.cos(th),Math.max(.2,el*1.4),.4).normalize();sun.color.copy(cWarm).lerp(cSun,sst(0,.4,el));sun.intensity=1.05*sst(0,.22,el)}
 else{sunDir.set(-Math.cos(th),Math.max(.3,-el*1.4),-.4).normalize();sun.color.copy(cMoon);sun.intensity=.5*sst(0,.25,-el)}
 sun.target.position.set(player.x,0,player.z);sun.target.updateMatrixWorld();sun.position.copy(sun.target.position).addScaledVector(sunDir,55);
 hemi.color.copy(cSkyN).lerp(cSkyD,dayF).lerp(cDusk,dusk*.3);hemi.groundColor.copy(cGrN).lerp(cGrD,dayF);hemi.intensity=.3+.45*dayF;
 S.background.copy(cBG).lerp(dayC,dayF);S.fog.color.copy(S.background);VIS.dark.value.copy(S.background);VIS.open.value=sst(.45,.9,dayF);
 fireL.position.set(core.x,1.7,core.z);fireL.distance=fireR*1.4;fireL.intensity=(.25+2.1*nightF)*fl;
 torchL.position.set(player.x,2.5,player.z);torchL.intensity=.15+.85*nightF;
 flashL.intensity=flashT>0?2.4*Math.min(1,flashT/.06):0;flashT-=dt;
 const A=VIS.src.value;A[0].set(core.x,core.z,fireR*(1+.1*(fl-1)),1);A[1].set(player.x,player.z,7.5,1);let k=2;
 for(const s of structs){if(s.type!=='tower')continue;const g=s.mesh.userData.glow;[].concat(g||[]).forEach(m=>{if(m.material&&m.material.emissive)m.material.emissiveIntensity=nightF*2});if(k<8)A[k++].set(s.x,s.z,11,.95)}
 for(;k<8;k++)A[k].set(0,0,1,0);
 if(fireG){fireG.scale.setScalar(.75+fireR/45);const f=fireG.userData.fl;for(let i=0;i<f.length;i++)f[i].scale.set(1+.1*Math.sin(T*13+i*2),.85+.3*Math.sin(T*17+i*1.7)+.1*Math.sin(T*29+i),1+.1*Math.cos(T*11+i))}}
function initFX(){core={x:player.x,z:player.z};fireR=9;flashT=0;
 objs.forEach(o=>{o.vx=o.vz=o.kbx=o.kbz=0;o.vy=undefined;o.fall=0;o.hitT=0;o.kick=0;o.atkT=0;o.tg=null;o.inv=null;o.shk=0;o.dp=0;o.notice=0;o.spdK=undefined});
 if(!fireG){fireG=new THREE.Group();const fl=[];
  for(let i=0;i<3;i++){const lg=new THREE.Mesh(new THREE.CylinderGeometry(.07,.08,.9,6),M(0x4a3020));lg.rotation.z=Math.PI/2;lg.rotation.y=i*1.05;lg.position.y=.1;lg.castShadow=true;fireG.add(lg)}
  for(const[r,h,c]of[[.3,1,0xff8a1c],[.2,.75,0xffc233],[.12,.5,0xfff0a0]]){const m=new THREE.MeshBasicMaterial({color:c});m.userData.eye=1;const g=new THREE.ConeGeometry(r,h,8);g.translate(0,h/2,0);const f=new THREE.Mesh(g,m);f.position.y=.15;fireG.add(f);fl.push(f)}
  fireG.userData.fl=fl}
 fireG.position.set(core.x,0,core.z);S.add(fireG)}
function endFX(){if(fireG)S.remove(fireG);fireL.intensity=0;torchL.intensity=0;flashL.intensity=0;VIS.open.value=1;
 hemi.color.set(0xffffff);hemi.groundColor.set(0x557744);hemi.intensity=.9;sun.color.set(0xffffff);sun.intensity=.8;sun.position.set(20,40,10);sun.target.position.set(0,0,0);sun.target.updateMatrixWorld();
 S.background.copy(dayC);S.fog.color.copy(dayC);objs.forEach(o=>o.mats&&flash(o,0))}
