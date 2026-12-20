// UI INSPECTOR: object selection (`select`), inspector panel bindings (rotation/scale/physics/hp/speed/prefab/duplicate), Brain UI, Light component UI (`lightUI`), Env panel bindings (`envUI`).
// Pure UI bindings on the static markup in index.html; engine logic stays in engine-*.js / world-*.js. Panel chrome lives in the EDSH panels (editor-shell.js).
function select(o){if(window.gzObj&&o!==window.gzObj){COMPOSE.closeSockEdit();COMPOSE.closeKidFit()}   // leaving socket / fit mode when another object is picked
 sel=o;ring.visible=!!o&&!playing;$('insp').style.display=o&&!playing?'block':'none';if(o){$('iname').textContent=o.comps.name||o.type.replace('a:','')+' #'+o.id;$('irot').value=o.rot;$('isc').value=o.s;$('ibody').value=o.comps.body;$('ishape').value=o.comps.shape;$('zf').style.display=isUnit(o)?'block':'none';$('brole').value=teamOf(o);$('bstyle').value=(o.comps.brain&&((o.comps.brain.weapon&&o.comps.brain.weapon!=='std')?o.comps.brain.weapon:o.comps.brain.style))||'';$('bgoal').value=goalOf(o);$('ihp').value=o.comps.hp;$('ispd').value=o.comps.speed;apply(o)}lightUI(o)}
$('irot').oninput=e=>{if(sel){sel.rot=+e.target.value;apply(sel)}};$('isc').oninput=e=>{if(sel){sel.s=+e.target.value;apply(sel)}};
$('idup').onclick=()=>{if(!sel)return;const c2=JSON.parse(JSON.stringify(sel.comps));delete c2.parent;   // a duplicate is an INDEPENDENT copy (attachments are not cloned)
 select(make(sel.type,sel.x+1,sel.z+1,sel.rot,sel.s,c2));histMark('duplicate')};
$('ibody').onchange=e=>{if(sel)sel.comps.body=e.target.value};$('ishape').onchange=e=>{if(sel){sel.comps.shape=e.target.value;delete sel.comps.r;delete sel.comps.h}};$('ifoc').onclick=focus;
$('ihp').oninput=e=>{if(sel)sel.comps.hp=+e.target.value};$('ispd').oninput=e=>{if(sel)sel.comps.speed=+e.target.value};
$('ihp').onchange=()=>histMark('health');$('ispd').onchange=()=>histMark('speed');
$('ipf').onclick=()=>{if(!sel)return;const n=sel.type.replace('a:','')+' #'+pn++;prefabs[n]={type:sel.type,s:sel.s,comps:JSON.parse(JSON.stringify(sel.comps))};$('psel').add(new Option(n,n));$('psel').value=n;histMark('save prefab');msg('Saved prefab '+n+' — place it from the Assets panel · compositions with attachments: Compose panel')};
// ---------- Brain UI: role + goal on ANY object (model-independent) ----------
$('brole').onchange=e=>{if(!sel)return;const t=e.target.value,c=sel.comps;
 if(t==='none'){if(sel.type==='zombie'||sel.type==='worker'){c.brain={team:'none'};c.body='static'}else delete c.brain}
 else{c.brain={team:t,goal:''};c.body='dynamic';if(c.shape==='box'||c.shape==='cylinder'||!c.shape)c.shape='capsule';if(!c.hp)c.hp=3;if(t==='enemy'){c.speed=c.speed||1.6;c.dmg=c.dmg||1;c.range=c.range||12}}
 select(sel)};
$('bgoal').onchange=e=>{if(sel&&sel.comps.brain)sel.comps.brain.goal=e.target.value};
$('bstyle').onchange=e=>{if(!sel||!sel.comps.brain)return;const v=e.target.value,b=sel.comps.brain;if(v==='ak'||v==='colt'){b.style='ranged';b.weapon=v}else{b.style=v;delete b.weapon}};   // AK / Colt are chosen per selected soldier from Inspector > Brain > Style
// ---------- Editor UI: light inspector + Env panel ----------
function lightUI(o){const L=o&&o.comps.light;$('lkind').value=L?(LP[L.kind]?L.kind:'custom'):'none';$('lbox').style.display=L?'block':'none';
 if(L){$('lcol').value='#'+C(L.color).getHexString();$('lint').value=L.intensity;$('lrng').value=L.range;$('lfl').value=L.flicker;$('lsh').checked=!!L.shadow;$('lvis').checked=!!L.vision}}
$('lkind').onchange=e=>{if(!sel)return;const k=e.target.value;if(k==='none')delete sel.comps.light;else if(LP[k])sel.comps.light=newLight(k);lightUI(sel)};
const lset=(id,f)=>$(id).oninput=e=>{if(sel&&sel.comps.light){f(sel.comps.light,e.target);sel.comps.light.kind='custom'}};
lset('lcol',(L,t)=>L.color=parseInt(t.value.slice(1),16));lset('lint',(L,t)=>L.intensity=+t.value);lset('lrng',(L,t)=>L.range=+t.value);lset('lfl',(L,t)=>L.flicker=+t.value);
$('lsh').onchange=e=>{if(sel&&sel.comps.light)sel.comps.light.shadow=e.target.checked?1:0};$('lvis').onchange=e=>{if(sel&&sel.comps.light)sel.comps.light.vision=e.target.checked?1:0};
const hh=h=>{const m=Math.round(h*60)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
function envUI(){$('etime').value=ENV.hour;$('etl').textContent=hh(ENV.hour);$('eauto').checked=ENV.playAuto;$('edark').checked=ENV.playDark;$('ecyc').value=ENV.cycle;$('eexp').value=ENV.exposure;$('esh').value=ENV.shadows}
$('etime').oninput=e=>{ENV.hour=+e.target.value;$('etl').textContent=hh(ENV.hour)};$('eauto').onchange=e=>ENV.playAuto=e.target.checked;$('edark').onchange=e=>ENV.playDark=e.target.checked;
$('ecyc').oninput=e=>ENV.cycle=Math.max(20,+e.target.value||170);$('eexp').oninput=e=>{ENV.exposure=+e.target.value;envApply()};$('esh').onchange=e=>{ENV.shadows=+e.target.value;envApply()};
$('eday').onclick=()=>{ENV.hour=12;envUI()};$('enight').onclick=()=>{ENV.hour=0;envUI()};
envUI();envApply();
