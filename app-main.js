// APP MAIN (LAST script): main loop `loop()`, physics init, startup. Must stay the last script in index.html.
// ---------- Main loop ----------
const clock=new THREE.Clock();
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.1);
 if(!playing){const k=cam.d*dt*.8,r=(keys.d?1:0)-(keys.a?1:0),f=(keys.s?1:0)-(keys.w?1:0);if(r||f){pan(-r*k/.0016,-f*k/.0016)}if(keys.q)cam.yaw+=dt;if(keys.e)cam.yaw-=dt;updEdit(dt);engineFX(dt);traitsTick(dt);gizmoTick();COMPOSE.composeTick();R.render(S,editCam)}
 else{runtime(dt);updEdit(dt);engineFX(dt);traitsTick(dt);gizmoTick();COMPOSE.composeTick();R.render(S,gameCam)}}
let physMsg='',restored=0;
function physInit(){return (window.rapierReady||Promise.resolve()).then(physInit0)}
function physInit0(){const set=t=>{physMsg=t;const m=$('msg');if(m.textContent.startsWith('Editor'))m.textContent+=t};
 try{const X=module.exports.default||module.exports;return Promise.race([X.init(),new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),10000))]).then(()=>{RAPIER=X;set(' · physics ready')}).catch(e=>set(' · ⚠ physics: '+e.message))}catch(e){set(' · ⚠ physics: '+e.message)}}
(async()=>{let ph='';const physP=physInit();
 try{await register('soldier',b64(GLB),true);addWeaponAssets();if(PROJECT)await loadProject(PROJECT);else{restored=PLAY_ONLY?0:await autoLoad();if(!restored)select(make('a:soldier',0,0,0,1))}autoSig=projSig();autoOn=true;if(window.HIST)HIST.clear();if(PLAY_ONLY){loop();await physP;$('bar').style.display='none';$('play').onclick();return}msg('Editor'+(restored?' · restored '+restored+' objects':'')+physMsg+' · workspaces in the top bar · Assets = Build');loop()}catch(e){msg('Startup error: '+e.message);console.error(e)}})();
