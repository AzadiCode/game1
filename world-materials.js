// WORLD MATERIALS: per-object / per-part material overrides stored in o.comps.mats[slot] (sparse patch): colour, emission, PBR, opacity, flags, textures (image or procedural) + tiling, preset library.
// provides: matSlots(o), matGet(o,i), matSet(o,i,patch), matReset(o,i), matApply(o), matApplyAll(), matBlink(o,i), MAT_PRESETS, MAT_PATTERNS, matUser, matLibSave(), matLibLoad(a) | needs: THREE, objs (make() calls matApply)
// SLOT = one unique material of the object (i = order of first appearance while traversing o.mesh). Materials shared with the model prototype / other instances are CLONED per object on first edit
// (copy-on-write), so editing one object never changes its siblings. Runs in the exported game too (UI lives in panel-material.js, editor only).
const MAT_CH=['map','normalMap','roughnessMap','metalnessMap','emissiveMap'],MAT_ORIG=new WeakMap(),MAT_OWN=new WeakSet(),MAT_TC=new WeakMap(),MAT_TEX=new Map(),matUser=[];
const matOK=t=>t&&(t.isMeshStandardMaterial||t.isMeshBasicMaterial||t.isMeshPhongMaterial||t.isMeshLambertMaterial)&&!t.userData.eye;
const matHex=c=>{const s=c.clone().convertLinearToSRGB(),f=v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0');return'#'+f(s.r)+f(s.g)+f(s.b)};   // colours are stored as sRGB hex, materials hold linear
function matSlots(o){const seen=new Map(),out=[];
 o.mesh.traverse(n=>{if(!n.isMesh)return;const arr=Array.isArray(n.material)?n.material:[n.material];
  arr.forEach((t,k)=>{if(!matOK(t))return;let s=seen.get(t);if(!s){s={i:out.length,name:t.name||n.name||('Part '+(out.length+1)),mats:[t],refs:[],meshes:[]};seen.set(t,s);out.push(s)}s.refs.push([n,k]);if(!s.meshes.includes(n))s.meshes.push(n)})});return out}
function matSnap(t){const o={op:t.opacity,tr:t.transparent,dw:t.depthWrite,sd:t.side,fs:t.flatShading,ws:t.wireframe,maps:{}};MAT_CH.forEach(k=>o.maps[k]=t[k]||null);
 if(t.color)o.c=t.color.clone();if(t.emissive){o.e=t.emissive.clone();o.ei=t.emissiveIntensity}if(t.roughness!==undefined)o.r=t.roughness;if(t.metalness!==undefined)o.m=t.metalness;return o}
function matOwn(s){let t=s.mats[0];if(MAT_OWN.has(t))return t;const c=t.clone();MAT_OWN.add(c);MAT_ORIG.set(c,matSnap(t));if(c.emissive)c.userData.eb=c.emissive.clone();   // eb = base emissive (hit flash restores it)
 s.refs.forEach(([n,k])=>{if(Array.isArray(n.material))n.material[k]=c;else n.material=c});s.mats[0]=c;return c}
// ---------- procedural patterns (seeded → albedo and normal always match) ----------
const matRng=()=>{let a=1234567;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const matShade=(c,k)=>{const x=parseInt(c.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(v*(1+k))));return'rgb('+f(x>>16)+','+f(x>>8&255)+','+f(x&255)+')'};
const matMix=(a,b,t)=>{const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),f=(s)=>Math.round((x>>s&255)*(1-t)+(y>>s&255)*t);return'rgb('+f(16)+','+f(8)+','+f(0)+')'};
const MAT_PATTERNS={
 checker:(g,n,a,b)=>{const s=n/8;for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=(x+y)%2?b:a;g.fillRect(x*s,y*s,s,s)}},
 stripes:(g,n,a,b)=>{g.fillStyle=a;g.fillRect(0,0,n,n);g.fillStyle=b;for(let i=0;i<8;i+=2)g.fillRect(0,i*n/8,n,n/8)},
 grid:(g,n,a,b)=>{g.fillStyle=a;g.fillRect(0,0,n,n);g.strokeStyle=b;g.lineWidth=n/48;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*n/8,0);g.lineTo(i*n/8,n);g.moveTo(0,i*n/8);g.lineTo(n,i*n/8);g.stroke()}},
 bricks:(g,n,a,b)=>{const R=matRng(),rh=n/8,bw=n/4,m=n/80;g.fillStyle=b;g.fillRect(0,0,n,n);for(let r=0;r<8;r++){const off=r%2?bw/2:0;for(let c=-1;c<5;c++){g.fillStyle=matShade(a,R()*.2-.1);g.fillRect(c*bw+off+m,r*rh+m,bw-2*m,rh-2*m)}}},
 noise:(g,n,a,b)=>{const R=matRng();g.fillStyle=a;g.fillRect(0,0,n,n);for(let i=0;i<14000;i++){g.globalAlpha=.1+R()*.35;g.fillStyle=b;const s=1+R()*3;g.fillRect(R()*n,R()*n,s,s)}g.globalAlpha=1},
 wood:(g,n,a,b)=>{const R=matRng();for(let x=0;x<n;x++){const t=.5+.5*Math.sin(x*.25+Math.sin(x*.05)*2.5);g.fillStyle=matMix(a,b,Math.min(1,t*(.55+R()*.45)));g.fillRect(x,0,1,n)}}};
function matNormal(cv,str){str=str||3;const n=cv.width,g=cv.getContext('2d'),d=g.getImageData(0,0,n,n).data,H=new Float32Array(n*n);for(let i=0;i<n*n;i++)H[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;
 const o=document.createElement('canvas');o.width=o.height=n;const og=o.getContext('2d'),im=og.createImageData(n,n),W=x=>(x+n)%n;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(H[y*n+W(x+1)]-H[y*n+W(x-1)])*str,dy=(H[W(y+1)*n+x]-H[W(y-1)*n+x])*str,l=Math.hypot(dx,dy,1),i=(y*n+x)*4;im.data[i]=(-dx/l*.5+.5)*255;im.data[i+1]=(dy/l*.5+.5)*255;im.data[i+2]=(1/l*.5+.5)*255;im.data[i+3]=255}
 og.putImageData(im,0,0);return o}
const matTexSet=(t,k)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.encoding=(k==='map'||k==='emissiveMap')?THREE.sRGBEncoding:THREE.LinearEncoding};
// spec = {g:'bricks',c1,c2} (procedural) | {u:dataURL} (image). Returns the texture, or null while an image is still decoding (matApplyAll re-runs when it lands).
function matTexFrom(sp,k){if(!sp)return null;const key=k+'|'+(sp.g?sp.g+sp.c1+sp.c2:sp.u);const e=MAT_TEX.get(key);if(e)return e.tex;
 if(sp.g&&MAT_PATTERNS[sp.g]){const n=256,cv=document.createElement('canvas');cv.width=cv.height=n;MAT_PATTERNS[sp.g](cv.getContext('2d'),n,sp.c1||'#ffffff',sp.c2||'#808080');
  const t=new THREE.CanvasTexture(k==='normalMap'?matNormal(cv):cv);matTexSet(t,k);MAT_TEX.set(key,{tex:t});return t}
 if(sp.u){MAT_TEX.set(key,{tex:null});const im=new Image();im.onload=()=>{const t=new THREE.Texture(im);matTexSet(t,k);t.needsUpdate=true;MAT_TEX.set(key,{tex:t});matApplyAll()};im.src=sp.u}return null}
function matTex(t,p){const O=MAT_ORIG.get(t),tc=MAT_TC.get(t)||(MAT_TC.set(t,{}),MAT_TC.get(t)),uv=p.uv;
 for(const k of MAT_CH){if(t[k]===undefined)continue;const sp=p.tx&&p.tx[k];const b=sp===undefined?O.maps[k]:sp===null?null:matTexFrom(sp,k);
  if(sp&&!b)continue;   // image still loading: keep what is there
  let x=b;if(b&&uv){let c=tc[k];if(!c||c.b!==b){c={b,t:b.clone()};c.t.needsUpdate=true;tc[k]=c}x=c.t;x.repeat.set(uv[0],uv[1]);x.offset.set(uv[2],uv[3]);x.center.set(.5,.5);x.rotation=uv[4]*Math.PI/180}
  if(t[k]!==x){t[k]=x;t.needsUpdate=true}}}
// p keys: c colour · e emissive colour · ei emissive strength · r roughness · m metalness · op opacity · ds double-sided · fs flat shading · ws wireframe · cs/rs cast/receive shadow · ns normal strength · uv [rx,ry,ox,oy,rotDeg] · tx {channel:spec|null}
function matPatch(s,p){const t=matOwn(s),O=MAT_ORIG.get(t);
 if(p.c!==undefined&&t.color)t.color.set(p.c).convertSRGBToLinear();
 if(p.e!==undefined&&t.emissive){t.emissive.set(p.e).convertSRGBToLinear();t.userData.eb=t.emissive.clone()}
 if(p.ei!==undefined&&t.emissive)t.emissiveIntensity=p.ei;
 if(p.r!==undefined&&t.roughness!==undefined)t.roughness=p.r;
 if(p.m!==undefined&&t.metalness!==undefined)t.metalness=p.m;
 if(p.op!==undefined){t.opacity=p.op;t.transparent=p.op<.999||O.tr;t.depthWrite=p.op<.999?false:O.dw}
 if(p.ds!==undefined){const v=p.ds?THREE.DoubleSide:O.sd;if(t.side!==v){t.side=v;t.needsUpdate=true}}
 if(p.fs!==undefined&&'flatShading' in t&&t.flatShading!==!!p.fs){t.flatShading=!!p.fs;t.needsUpdate=true}
 if(p.ws!==undefined)t.wireframe=!!p.ws;
 if(p.ns!==undefined&&t.normalScale)t.normalScale.set(p.ns,p.ns);
 if(p.cs!==undefined)s.meshes.forEach(n=>n.castShadow=!!p.cs);if(p.rs!==undefined)s.meshes.forEach(n=>n.receiveShadow=!!p.rs);
 if(p.tx||p.uv)matTex(t,p)}
function matSet(o,i,patch){const ss=matSlots(o),M=o.comps.mats||(o.comps.mats={});
 for(const s of(i==='all'?ss:[ss[i]])){if(!s)continue;const p=M[s.i]||(M[s.i]={});
  for(const k in patch){if(k==='tx'){p.tx=p.tx||{};for(const c in patch.tx){const v=patch.tx[c];if(v===undefined)delete p.tx[c];else p.tx[c]=v&&Object.assign({},v)}}else p[k]=Array.isArray(patch[k])?patch[k].slice():patch[k]}
  matPatch(s,p)}
 o.mats=null}   // game-motion flash() cache
function matReset(o,i){const ss=matSlots(o),M=o.comps.mats;
 for(const s of(i==='all'?ss:[ss[i]])){if(!s)continue;if(M)delete M[s.i];const t=s.mats[0],O=MAT_ORIG.get(t);if(!O)continue;
  if(O.c)t.color.copy(O.c);if(O.e){t.emissive.copy(O.e);t.emissiveIntensity=O.ei;t.userData.eb=O.e.clone()}if(O.r!==undefined)t.roughness=O.r;if(O.m!==undefined)t.metalness=O.m;
  t.opacity=O.op;t.transparent=O.tr;t.depthWrite=O.dw;t.side=O.sd;if('flatShading' in t)t.flatShading=O.fs;t.wireframe=O.ws;if(t.normalScale)t.normalScale.set(1,1);
  MAT_CH.forEach(k=>{if(t[k]!==undefined)t[k]=O.maps[k]});t.needsUpdate=true;s.meshes.forEach(n=>{n.castShadow=true;n.receiveShadow=true})}
 if(M&&!Object.keys(M).length)delete o.comps.mats;o.mats=null}
function matApply(o){const M=o.comps.mats;if(!M)return;const ss=matSlots(o);for(const i in M){const s=ss[i];if(s)matPatch(s,M[i])}o.mats=null}
function matApplyAll(){objs.forEach(o=>{if(o.comps.mats)matApply(o)})}
// live values for the UI (read from the material itself, so original GLB materials show their real numbers)
function matGet(o,i){const s=matSlots(o)[i];if(!s)return null;const t=s.mats[0],p=(o.comps.mats&&o.comps.mats[s.i])||{},tx={};
 MAT_CH.forEach(k=>{if(t[k]!==undefined)tx[k]=t[k]?(p.tx&&p.tx[k]?(p.tx[k].g?'pat':'img'):'orig'):'none'});
 return{name:s.name,basic:!!t.isMeshBasicMaterial,c:t.color?matHex(t.color):'#ffffff',e:t.emissive?matHex(t.emissive):null,ei:t.emissive?t.emissiveIntensity:0,r:t.roughness,m:t.metalness,op:t.opacity,
  ds:t.side===THREE.DoubleSide?1:0,fs:t.flatShading?1:0,ws:t.wireframe?1:0,cs:s.meshes[0].castShadow?1:0,rs:s.meshes[0].receiveShadow?1:0,ns:t.normalScale?t.normalScale.x:1,uv:p.uv||[1,1,0,0,0],tx,spec:p.tx||{},tex:k=>t[k]}}
// short highlight of the parts that use a slot (so you can see what you are editing)
const MAT_BL=new WeakSet();
function matBlink(o,i){const ss=matSlots(o);for(const s of(i==='all'?ss:[ss[i]])){if(!s)continue;const t=matOwn(s);if(!t.emissive||MAT_BL.has(t))continue;MAT_BL.add(t);const e0=t.emissive.clone(),i0=t.emissiveIntensity;let n=0;
  const f=()=>{n++;if(n>6){t.emissive.copy(e0);t.emissiveIntensity=i0;MAT_BL.delete(t);return}if(n%2){t.emissive.setRGB(.85,.75,.15);t.emissiveIntensity=1}else{t.emissive.copy(e0);t.emissiveIntensity=i0}setTimeout(f,120)};f()}}
// ---------- presets (a preset REPLACES the surface; `keepc` keeps the current colour) ----------
const MAT_PRESETS=[
 {n:'Matte',p:{r:.95,m:0},keepc:1},{n:'Plastic',p:{r:.3,m:0},keepc:1},{n:'Satin metal',p:{r:.38,m:1},keepc:1},{n:'Chrome',p:{c:'#e8ecf0',r:.05,m:1}},
 {n:'Gold',p:{c:'#ffc34d',r:.22,m:1}},{n:'Copper',p:{c:'#d9855a',r:.28,m:1}},{n:'Rubber',p:{c:'#1f1f22',r:.92,m:0}},
 {n:'Glass',p:{c:'#bfe6ff',r:.04,m:.1,op:.28,ds:1}},{n:'Ice',p:{c:'#cfefff',r:.12,m:0,op:.72,ds:1}},
 {n:'Neon',p:{c:'#101418',e:'#39ff9a',ei:2.4,r:.4,m:0}},{n:'Lava',p:{c:'#2a0d05',e:'#ff5a14',ei:1.6,r:.8,m:0}},{n:'Hologram',p:{c:'#4fd0ff',e:'#4fd0ff',ei:1.2,r:.2,m:0,op:.5,ds:1}},
 {n:'Stone',p:{c:'#9a9ea3',r:1,m:0,tx:{normalMap:{g:'noise',c1:'#ffffff',c2:'#000000'}}}},
 {n:'Brick',p:{c:'#ffffff',r:.9,m:0,tx:{map:{g:'bricks',c1:'#b5523a',c2:'#4a4038'},normalMap:{g:'bricks',c1:'#ffffff',c2:'#000000'}}}},
 {n:'Wood',p:{c:'#ffffff',r:.75,m:0,tx:{map:{g:'wood',c1:'#d29a5c',c2:'#7a4a22'}}}}];
const matLibSave=()=>JSON.parse(JSON.stringify(matUser)),matLibLoad=a=>{matUser.length=0;(a||[]).forEach(x=>matUser.push(x))};
