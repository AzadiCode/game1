// SAVE / LOAD / EXPORT: IndexedDB project save/load, single-file HTML export (inlines local scripts).
// Objects are serialized through COMPOSE.serObjs() (attachment ids remapped positionally) so compositions survive save/load/export/undo.
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('engine',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function store(mode,fn){const db=await idb();return new Promise((res,rej)=>{const q=fn(db.transaction('projects',mode).objectStore('projects'));q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
const projData=()=>{const a={};for(const n in assets)if(!assets[n].builtin)a[n]=assets[n].buf;
 return{objs:COMPOSE.serObjs(),assets:a,prefabs:JSON.parse(JSON.stringify(prefabs)),flows:{list:FLOWS,n:flowN},cam:{t:cam.t.toArray(),yaw:cam.yaw,pitch:cam.pitch,d:cam.d},env:envSave(),mlib:matLibSave()}};
$('save').onclick=async()=>{try{await store('readwrite',s=>s.put(projData(),'main'));msg('Saved '+objs.length+' objects')}catch(e){msg('Save failed: '+e.message)}};
async function loadProject(p){for(const n in p.assets)await register(n,typeof p.assets[n]==='string'?b64(p.assets[n]):p.assets[n]);
 if(p.flows&&p.flows.list){for(const k in FLOWS)delete FLOWS[k];Object.assign(FLOWS,p.flows.list);flowN=p.flows.n||flowN;const ps=$('psel')}
 for(const n in p.prefabs||{}){prefabs[n]=p.prefabs[n];if(![...$('psel').options].some(x=>x.value===n))$('psel').add(new Option(n+(p.prefabs[n].kids?' · composition':''),n))}
 envLoad(p.env);matLibLoad(p.mlib);COMPOSE.deserObjs(p.objs);if(window.HIST)HIST.clear();cam.t.fromArray(p.cam.t);Object.assign(cam,{yaw:p.cam.yaw,pitch:p.cam.pitch,d:p.cam.d});Object.assign(cur,{t:cam.t.clone(),yaw:cam.yaw,pitch:cam.pitch,d:cam.d})}
$('load').onclick=async()=>{try{const p=await store('readonly',s=>s.get('main'));if(!p)return msg('Nothing saved yet');await loadProject(p);msg('Loaded '+p.objs.length+' objects')}catch(e){msg('Load failed: '+e.message)}};
const toB64=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
$('exp').onclick=async()=>{try{const P=projData();P.assets={};for(const n in assets)if(!assets[n].builtin)P.assets[n]=toB64(assets[n].buf);
 const mark='const PLAY_ONLY=false,PROJECT=null;';let html=EDSH.cleanHTML();for(const s of document.querySelectorAll('script[src]')){const u=s.getAttribute('src');if(/^https?:/.test(u))continue;const r=await fetch(u);if(!r.ok)throw new Error('cannot read '+u);const tx=await r.text();html=html.replace(s.outerHTML,()=>'<script>'+tx+'<\/script>')}if(!html.includes(mark))throw new Error('marker missing');
 html=html.replace(mark,()=>'const PLAY_ONLY=true,PROJECT='+JSON.stringify(P)+';');
 const f=new File([html],'my-game.html',{type:'text/html'});
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'my-game'});return msg('Exported')}}catch(e){if(e.name==='AbortError')return}
 const u=URL.createObjectURL(f),l=document.createElement('a');l.href=u;l.download='my-game.html';document.body.appendChild(l);l.click();l.remove();msg('Export started — if nothing downloads, this view blocks it')
}catch(e){msg('Export failed: '+e.message)}};

// ---------- AUTOSAVE (same slot as manual Save): saves ~4 s after any change, when the tab is hidden/closed; restored automatically at startup (app-main.js). Never while playing. ----------
let autoOn=false,autoSig='';
const projSnap=projData;
const projSig=()=>JSON.stringify([objs.map(o=>[o.type,o.x,o.z,o.rot,o.s,o.comps]),prefabs,FLOWS,envSave(),matLibSave(),Object.keys(assets)]);   // camera excluded: panning alone does not trigger a save
async function autoSave(){if(!autoOn||playing||PLAY_ONLY||PROJECT)return;const s=projSig();if(s===autoSig)return;try{await store('readwrite',st=>st.put(projSnap(),'main'));autoSig=s}catch(e){}}
async function autoLoad(){try{const p=await store('readonly',s=>s.get('main'));if(p&&p.objs&&p.objs.length){await loadProject(p);return p.objs.length}}catch(e){console.warn('autoload failed',e)}return 0}
setInterval(autoSave,4000);addEventListener('pagehide',autoSave);document.addEventListener('visibilitychange',()=>{if(document.hidden)autoSave()});
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}   // ask the browser not to evict the saved project
if($('newp'))$('newp').onclick=async()=>{if(!confirm('Start a new empty project? The saved project will be deleted.'))return;autoOn=false;try{await store('readwrite',s=>s.delete('main'))}catch(e){}location.reload()};
