// ENGINE VISION: the thin drifting mist / cleared areas around fire, towers and survivors (shader patch `VIS`, `VIS_ON`) + `visAt` (CPU mirror of the shader for AI).
// Loaded right after engine-core.js. Switch off with VIS_ON=false.
// ---------- Night vision: world-space black fog around light sources ----------
let lastPan=0;
const sst=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const VIS={src:{value:Array.from({length:8},()=>new THREE.Vector4(0,0,1,0))},open:{value:1},mist:{value:.6},dark:{value:new THREE.Color(0x020308)}};
const VIS_ON=true;   // R5: cloud around the explored area, but THIN + drifting (partial cover, light colour) instead of pitch black
THREE.Material.prototype.onBeforeCompile=function(sh){
 if(!VIS_ON||this.isSpriteMaterial||this.isPointsMaterial||(this.userData&&this.userData.noVis))return;
 if(!sh.vertexShader||!sh.fragmentShader||sh.vertexShader.indexOf('#include <fog_vertex>')<0||sh.fragmentShader.indexOf('#include <fog_fragment>')<0)return;
 sh.uniforms.uSrc=VIS.src;sh.uniforms.uOpen=VIS.open;sh.uniforms.uDark=VIS.dark;sh.uniforms.uTime=FXU.time;sh.uniforms.uMist=VIS.mist;sh.uniforms.uEye={value:this.userData&&this.userData.eye?1:0};
 sh.vertexShader=sh.vertexShader.replace('#include <fog_pars_vertex>','#include <fog_pars_vertex>\nvarying vec3 vWP;').replace('#include <fog_vertex>','#include <fog_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <fog_pars_fragment>','#include <fog_pars_fragment>\nvarying vec3 vWP;uniform vec4 uSrc[8];uniform float uOpen,uTime,uMist;uniform vec3 uDark;uniform float uEye;')
 .replace('#include <fog_fragment>','#include <fog_fragment>\n{float v=0.0;float k=1.0+uOpen*12.0;for(int i=0;i<8;i++){vec4 s=uSrc[i];float r=s.z*k;float d=distance(vWP.xz,s.xy)+(sin(vWP.x*0.33+uTime*0.2)+sin(vWP.z*0.29-uTime*0.17)+sin((vWP.x+vWP.z)*0.21+uTime*0.12))*r*0.04;v=1.0-(1.0-v)*(1.0-s.w*(1.0-smoothstep(r*0.12,r,d)));}v=max(v,smoothstep(0.8,1.0,uOpen));v=max(v,uEye*0.92);float nz=0.93+0.05*(sin(vWP.x*0.23+uTime*0.35+sin(vWP.z*0.31+uTime*0.2)*2.0)+sin(vWP.z*0.19-uTime*0.28+sin(vWP.x*0.27-uTime*0.15)*2.0));gl_FragColor.rgb=mix(gl_FragColor.rgb,uDark,(1.0-v)*uMist*clamp(nz,0.85,1.0));}');
};
function visAt(x,z){const A=VIS.src.value,k=1+VIS.open.value*12;let v=0;for(const s of A){const r=s.z*k,d=Math.hypot(x-s.x,z-s.y);v=1-(1-v)*(1-s.w*(1-sst(r*.12,r,d)))}return Math.max(v,sst(.8,1,VIS.open.value))}
