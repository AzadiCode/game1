// ENGINE ENV: time of day (`ENV`), sky dome, sun/moon/hemisphere, fog colours, exposure/shadow switches (`envApply`, `envLoad`, `envSave`), `updateEnv`.
// Panel UI for it is in ui-inspector.js.
// ---------- Environment (authored in the Env panel, saved/exported with the project) ----------
const ENV={hour:12.7,playAuto:true,playDark:true,cycle:170,exposure:1,shadows:1,
 clock:12.7,dayF:1,nightF:0,el:.6,dark:false};          // clock/dayF/nightF/el/dark = live values (read-only for game code)
let nightF=0;const DAYB=-.15;                            // DAYB: daylight bias (≈46% of the 24h is day)
const envSave=()=>({hour:ENV.hour,playAuto:ENV.playAuto,playDark:ENV.playDark,cycle:ENV.cycle,exposure:ENV.exposure,shadows:ENV.shadows});
// ---------- Sky dome (gradient, sun disc, moon, stars, dusk glow) ----------
const skyU={uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSun:{value:new THREE.Vector3(0,1,0)},uMoon:{value:new THREE.Vector3(0,-1,0)},uSunC:{value:new THREE.Color()},uNight:{value:0},uDusk:{value:0},uTime:FXU.time};
const sky=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w*0.9999;}',
 fragmentShader:'uniform vec3 uTop,uHor,uSun,uMoon,uSunC;uniform float uNight,uDusk,uTime;varying vec3 vD;\n'+
 'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+
 'void main(){vec3 d=normalize(vD);float y=d.y;vec3 col=mix(uHor,uTop,pow(clamp(y,0.0,1.0),0.5));col=mix(col,uHor,smoothstep(0.0,-0.2,y));\n'+
 'float sd=max(dot(d,uSun),0.0);col+=uSunC*(pow(sd,2600.0)*2.5+pow(sd,10.0)*0.22*(1.0-uNight));col+=vec3(1.0,0.42,0.16)*pow(sd,3.0)*uDusk*0.6*(1.0-smoothstep(0.0,0.5,y));\n'+
 'float md=dot(d,uMoon);col+=vec3(0.8,0.86,1.0)*(smoothstep(0.9993,0.9997,md)*0.95+pow(max(md,0.0),90.0)*0.12)*uNight;\n'+
 'if(y>0.0){vec2 g=d.xz/(d.y+1.3)*170.0;vec2 id=floor(g);float r=h21(id);float s=step(0.9955,r)*smoothstep(0.5,0.0,length(fract(g)-0.5))*(0.65+0.35*sin(uTime*2.0+r*60.0));col+=vec3(s)*uNight*smoothstep(0.0,0.3,y);}\n'+
 'gl_FragColor=vec4(col,1.0);}'}));
sky.frustumCulled=false;sky.renderOrder=-10;S.add(sky);
// ---------- Sun / moon / ambient ----------
const hemi=new THREE.HemisphereLight(0xffffff,0x557744,.9);S.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,.8);sun.position.set(20,40,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:140});sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;S.add(sun,sun.target);
const C=h=>new THREE.Color(h);
const cWarm=new THREE.Color(1,.62,.36),cSun=C(0xfff6e6),cMoon=C(0x8fa8ff),cSkyN=C(0x1a2450),cSkyD=C(0xcfe0ff),cGrN=C(0x0a0d16),cGrD=C(0x6a8a4e),cDusk=C(0xff8a4a),cBG=C(0x020308);
const cFogN=C(0x141c34),cZD=C(0x3f82dc),cHD=C(0xbcd4e6),cZN=C(0x02050d),cHN=C(0x0b1226),cHDusk=C(0xff9a5a);
const _sd=new THREE.Vector3(),_c=new THREE.Color();
// ---------- Time of day: sky, sun/moon, ambient, fog ----------
function updateEnv(F){const h=ENV.clock,th=(h-6)/24*6.2832,el=Math.sin(th)*.8+DAYB,dayF=sst(-.02,.3,el);
 ENV.el=el;ENV.dayF=dayF;ENV.nightF=nightF=1-dayF;const dusk=Math.max(0,1-Math.abs(el-.04)/.2);
 if(el>0){_sd.set(Math.cos(th),Math.max(.14,el*1.4),.4).normalize();sun.color.copy(cWarm).lerp(cSun,sst(0,.4,el));sun.intensity=1.25*sst(0,.22,el)}
 else{_sd.set(-Math.cos(th),Math.max(.3,-el*1.4),-.4).normalize();sun.color.copy(cMoon);sun.intensity=.32*sst(0,.25,-el)}
 sun.target.position.set(F.x,0,F.z);sun.target.updateMatrixWorld();sun.position.copy(sun.target.position).addScaledVector(_sd,60);
 hemi.color.copy(cSkyN).lerp(cSkyD,dayF);hemi.groundColor.copy(cGrN).lerp(cGrD,dayF);hemi.intensity=.14+.33*dayF;
 const zen=skyU.uTop.value.copy(cZN).lerp(cZD,dayF),hor=skyU.uHor.value.copy(cHN).lerp(cHD,dayF).lerp(cHDusk,dusk*.55);
 skyU.uSun.value.set(Math.cos(th),el*1.25,.4).normalize();skyU.uMoon.value.set(-Math.cos(th),-el*1.25,-.4).normalize();
 skyU.uSunC.value.copy(cWarm).lerp(cSun,sst(0,.4,el));skyU.uNight.value=1-sst(-.25,.05,el);skyU.uDusk.value=dusk;
 S.fog.color.copy(cFogN).lerp(cHD,dayF);   // R4c: fog has NO dusk orange tint (that was the brown cast at dusk)
 S.fog.near=Math.max(6,cur.d-12+70*dayF);S.fog.far=cur.d+40+86*dayF;   // R5c: fog follows camera zoom (zoom-out never turns the screen fog-blue) - DO NOT make it a fixed distance
    // R4e: fog is measured from the CAMERA, so it follows zoom (zoomed out never turns everything fog-blue)
   // night = denser fog (natural darkness), day = far view

 VIS.open.value=ENV.dark?0:1;VIS.mist.value=.92-.12*dayF;VIS.dark.value.copy(cFogN).lerp(cHD,dayF);   // R5: mist in play, day AND night; editor = clear
 FXU.day.value=dayF}
function envApply(){R.toneMappingExposure=ENV.exposure;const on=ENV.shadows>0;if(R.shadowMap.enabled!==on){R.shadowMap.enabled=on;S.traverse(m=>{if(m.material)[].concat(m.material).forEach(x=>x.needsUpdate=true)})}}
function envLoad(e){if(e)Object.assign(ENV,e);envUI();envApply()}
