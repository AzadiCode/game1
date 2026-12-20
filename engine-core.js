// ENGINE CORE: renderer (sRGB + ACES + soft shadows), scene, ground, editor/game cameras, `$`/`msg` helpers.
// Shared FX uniforms `FXU`/`FXT` are declared at the end (needed by sky + particles). Vision/mist shader patch lives in engine-vision.js, sky/time of day in engine-env.js, lights in engine-light.js, FX/prefabs in engine-fx.js.
const $=i=>document.getElementById(i),msg=t=>{$('msg').textContent=t};
// ---------- Renderer: sRGB output + filmic tone mapping + soft shadows (natural light response) ----------
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;R.setPixelRatio(Math.min(devicePixelRatio,2));
const S=new THREE.Scene();S.fog=new THREE.Fog(0xbcd4e6,70,150);
// procedural ground texture (soft grass blotches) so light falloff and shadows read clearly
const gtex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#6a9e48';g.fillRect(0,0,256,256);
 for(let i=0;i<900;i++){const x=Math.random()*256,y=Math.random()*256,r=3+Math.random()*14,l=Math.random()<.5?'rgba(40,80,30,':'rgba(150,190,90,';g.fillStyle=l+(.05+Math.random()*.08)+')';for(const dx of[-256,0,256])for(const dy of[-256,0,256]){g.beginPath();g.arc(x+dx,y+dy,r,0,6.283);g.fill()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(60,60);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t})();
const ground=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshStandardMaterial({map:gtex,roughness:1,metalness:0}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;S.add(ground);
const grid=new THREE.GridHelper(128,128,0x000000,0x000000);grid.material.opacity=.15;grid.material.transparent=true;grid.position.y=.01;S.add(grid);
const editCam=new THREE.PerspectiveCamera(50,1,.1,400),gameCam=new THREE.PerspectiveCamera(45,1,.1,400);
let AC=editCam,savedCam=null;
let cam={t:new THREE.Vector3(),yaw:0,pitch:1.2,d:30},cur={t:new THREE.Vector3(),yaw:0,pitch:1.2,d:30};
const clampCam=()=>{cam.t.x=THREE.MathUtils.clamp(cam.t.x,-60,60);cam.t.z=THREE.MathUtils.clamp(cam.t.z,-60,60);cam.d=THREE.MathUtils.clamp(cam.d,3,120);cam.pitch=THREE.MathUtils.clamp(cam.pitch,.12,1.55)};
function updEdit(dt){const k=1-Math.pow(.0005,dt);cur.t.lerp(cam.t,k);for(const p of['yaw','pitch','d'])cur[p]+=(cam[p]-cur[p])*k;
 const c=Math.cos(cur.pitch);AC.position.set(cur.t.x+Math.sin(cur.yaw)*c*cur.d,cur.t.y+Math.sin(cur.pitch)*cur.d,cur.t.z+Math.cos(cur.yaw)*c*cur.d);AC.lookAt(cur.t)}
function resize(){R.setSize(innerWidth,innerHeight,false);for(const c of[editCam,gameCam]){c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}}addEventListener('resize',resize);resize();
// ---------- Shared FX uniforms ----------
const FXU={time:{value:0},px:{value:800},day:{value:1}};
let FXT=0;
