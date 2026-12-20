// EDITOR UNDO (R28): reliable editing history. Snapshot-based (whole object list, type/x/z/rot/s/comps with attachment-id remap via COMPOSE) — one entry per COMMITTED operation.
// Continuous drags are grouped by the gizmo (histMark on drag end) and by debounced property edits. Undo/redo restore the exact object set; assets/prefabs are untouched.
// provides: histMark(label) (call AFTER a committed change), HIST.undo/redo/clear/setUI | needs: COMPOSE (serObjs/deserObjs), objs, playing, PLAY_ONLY
(function(){
if(PLAY_ONLY){window.histMark=()=>{};window.HIST={undo(){},redo(){},clear(){}};return}
const MAX=48,stack=[],labels=[];let ptr=-1,quiet=0,tmr=null,lastSig='';
const snap=()=>{const a=COMPOSE.serObjs();return{a,prefabs:JSON.parse(JSON.stringify(prefabs))}};
const sigOf=s=>JSON.stringify(s);
function restore(s){const keep=sel;COMPOSE.deserObjs(s.a);
 for(const k in prefabs)delete prefabs[k];Object.assign(prefabs,s.prefabs);
 rebuildPs();select(keep&&objs.find(o=>o.id===keep.id)?objs.find(o=>o.id===keep.id):null)}
function rebuildPs(){const p=$('psel');const cur=p.value;[...p.options].forEach(o=>p.remove(0));for(const n in prefabs)p.add(new Option(n+(prefabs[n].kids?' · composition':''),n));p.value=prefabs[cur]?cur:''}
function histMark(label){if(playing||quiet)return;const s=snap(),sg=sigOf(s);if(sg===lastSig)return;lastSig=sg;
 stack.length=ptr+1;stack.push(s);labels.length=ptr+1;labels.push(label||'edit');
 if(stack.length>MAX){stack.shift();labels.shift()}ptr=stack.length-1;ui()}
function debounced(label){if(tmr)clearTimeout(tmr);tmr=setTimeout(()=>{tmr=null;histMark(label)},650)}
function step(d){if(playing)return;const np=ptr+d;if(np<0||np>=stack.length)return;
 quiet=1;restore(stack[np]);quiet=0;ptr=np;lastSig=sigOf(snap());ui();msg((d<0?'Undo':'Redo')+' · '+(labels[ptr+(d<0?1:0)]||'edit'))}
function ui(){const u=$('hundo'),r=$('hredo');if(u)u.disabled=ptr<=0;if(r)r.disabled=ptr>=stack.length-1}
window.histMark=histMark;
window.HIST={undo(){step(-1)},redo(){step(1)},clear(){stack.length=0;labels.length=0;ptr=-1;lastSig=sigOf(snap());ui()},
 setUI:ui,debounce:debounced};
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();step(-1)}
 else if((e.ctrlKey||e.metaKey)&&(e.key.toLowerCase()==='y'||(e.shiftKey&&e.key.toLowerCase()==='z'))){e.preventDefault();step(1)}});
ui();
})();
