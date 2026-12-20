// PANEL: HIERARCHY (R28 v2) — every object in the scene: search + filters, multi-select (Ctrl/Cmd + click, Shift = range), group sections (comps.grp), attached objects nested under their parent,
// row actions (eye = hide in editor, lock = not pickable), ops bar (duplicate / delete / hide / lock / group / ungroup), double-click = focus.
// state: o.comps.name/hide/lock/grp (saved with the object), window.selM (multi-selection, editor-only). | needs: EDSH, objs, sel, select, focus, isUnit, teamOf, COMPOSE, playing, histMark, remove, make
(function(){if(PLAY_ONLY)return;const h=EDSH.h;
EDSH.css(`.hp{display:flex;flex-direction:column;height:100%;margin:-10px -12px -14px}
.hp .hs{display:flex;gap:6px;padding:8px 10px 6px;flex:none}.hp .hs input{flex:1;min-width:0;height:32px;border-radius:8px;border:1px solid var(--ln);background:var(--pn2);color:var(--fg);padding:0 10px;font:550 12.5px system-ui;outline:0;-webkit-user-select:text;user-select:text}
.hp .hf{display:flex;gap:4px;padding:0 10px 8px;flex:none}.hp .hf button{flex:1;padding:5px 0;border-radius:7px;font-size:11px;font-weight:700;color:var(--mut);background:var(--pn2)}.hp .hf button.on{background:var(--ac);color:var(--acf)}
.hp .hl{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 6px 6px}
.hp .ops{display:flex;gap:4px;padding:6px 8px;border-top:1px solid var(--ln);flex:none}
.hp .ops button{flex:1;padding:6px 0;border-radius:7px;font-size:10.5px;font-weight:750;background:var(--pn2);color:var(--fg)}
.hp .ops button:active{background:var(--trk)}.hp .ops button.dg{color:var(--dng)}
.hr{display:flex;align-items:center;gap:8px;padding:5px 6px 5px 8px;border-radius:8px;font-size:12.5px;font-weight:600;cursor:pointer}.hr:active{background:var(--trk)}
.hr.on{background:var(--ac);color:var(--acf)}.hr.inm{background:var(--pn2)}
.hr .hi{width:22px;text-align:center;font-size:14px;flex:none}.hr .hn{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hr .hn small{opacity:.55;font-weight:500;margin-left:6px;font-size:10.5px}
.hr .bg{display:flex;gap:3px;flex:none}.hr .bg i{width:7px;height:7px;border-radius:50%;display:block}
.hr button{width:26px;height:26px;border-radius:7px;display:grid;place-items:center;flex:none;opacity:.75}.hr button .ic{width:15px;height:15px}.hr button.off{opacity:.35}.hr button.lk{color:#ffb347;opacity:1}
.hr.hid .hn,.hr.hid .hi{opacity:.4}
.hr.kid{margin-left:18px;font-size:11.5px;color:var(--mut)}.hr.kid.on{color:var(--acf)}.hr.kid .hi{font-size:11px}
.hgr{display:flex;align-items:center;gap:7px;padding:7px 8px 4px;font-size:10px;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);font-weight:800;cursor:pointer}
.hgr .cv{width:14px;height:14px;border-radius:4px;display:grid;place-items:center;background:var(--pn2)}
.hp .hc{flex:none;padding:6px 14px;font-size:11px;color:var(--mut);border-top:1px solid var(--ln);display:flex;justify-content:space-between}`);
const ICON={tree:'🌲',rock:'🪨',crate:'📦',fire:'🔥',lamp:'💡',zombie:'🧟',worker:'👷',wall:'🧱',tower:'🗼'},
 EYE='<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',EYEX=EYE+'<path d="M4 4l16 16"/>',
 LOCK='<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',UNLK='<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.4-2"/>';
const nameOf=o=>o.comps.name||(o.type.replace('a:','')+' #'+o.id),svg=p=>'<svg class="ic" viewBox="0 0 24 24">'+p+'</svg>';
const FIL={all:()=>true,units:o=>isUnit(o),props:o=>!isUnit(o)&&!o.comps.light,lights:o=>!!o.comps.light};
window.selM=window.selM||[];
let q='',f='all',sig='',L,C,S1;const collapsed=new Set();
const sigOf=()=>f+'|'+q+'|'+(sel?sel.id:0)+'|'+selM.length+'|'+objs.map(o=>o.id+(o.comps.name||'')+(o.comps.hide?'h':'')+(o.comps.lock?'l':'')+(o.comps.grp?'g'+o.comps.grp:'')+(o.comps.parent?'p'+o.comps.parent.id:'')+(o.comps.mats?'m':'')+(o.comps.flow?'f':'')+teamOf(o)).join(',');
function row(o,kid){const t=teamOf(o),dot=t==='enemy'?'#ff5a5a':t==='survivor'?'#5ccf54':null;
 const inM=selM.includes(o)&&sel!==o;
 return h('div',{class:'hr'+(kid?' kid':'')+(o===sel?' on':inM?' inm':'')+(o.comps.hide?' hid':''),'data-id':o.id},
  h('span',{class:'hi'},kid?'↳':(ICON[o.type]||(o.type[0]==='a'?'🧍':'◻️'))),
  h('span',{class:'hn'},nameOf(o),o.comps.name?h('small',{},o.type.replace('a:','')):null,o.comps.flow?h('small',{style:'color:var(--ok)'},'⚡'):null),
  h('span',{class:'bg'},dot?h('i',{style:'background:'+dot,title:t}):null,o.comps.light?h('i',{style:'background:#ffd27a',title:'light'}):null,o.comps.mats?h('i',{style:'background:#b58cff',title:'custom material'}):null),
  h('button',{'data-a':'eye',class:o.comps.hide?'off':'',title:'Show / hide',html:svg(o.comps.hide?EYEX:EYE)}),h('button',{'data-a':'lock',class:o.comps.lock?'lk':'off',title:'Lock',html:svg(o.comps.lock?LOCK:UNLK)}))}
function groupRow(g,n){const on=!collapsed.has(g);return h('div',{class:'hgr','data-g':g},h('span',{class:'cv'},on?'▾':'▸'),g,h('small',{style:'opacity:.6'},' · '+n))}
function draw(){const s=sigOf();if(s===sig||!L)return;sig=s;const k=q.toLowerCase();
 const list=objs.filter(o=>FIL[f](o)&&(!k||nameOf(o).toLowerCase().includes(k)||o.type.toLowerCase().includes(k)));
 const roots=list.filter(o=>!(o.comps.parent&&list.some(p=>p.id===o.comps.parent.id)));   // kids whose parent is filtered out still show (as roots)
 const groups=[...new Set(roots.map(o=>o.comps.grp).filter(Boolean))].sort(),free=roots.filter(o=>!o.comps.grp);
 const out=[];
 for(const g of groups){const mem=roots.filter(o=>o.comps.grp===g);out.push(groupRow(g,mem.length));if(!collapsed.has(g))mem.forEach(o=>{out.push(row(o));COMPOSE.kidsOf(o).forEach(kd=>{if(list.includes(kd))out.push(row(kd,true))})})}
 free.forEach(o=>{out.push(row(o));COMPOSE.kidsOf(o).forEach(kd=>{if(list.includes(kd))out.push(row(kd,true))})});
 L.replaceChildren(...out);if(!out.length)L.append(h('div',{class:'edempty'},objs.length?'No match':'Scene is empty — place something from the Assets panel'));
 S1.textContent=objs.length+' objects · '+(selM.length>1?selM.length+' selected':sel?'1 selected':'nothing selected');
 const on=L.querySelector('.on');if(on&&sel&&sel.id!==draw.last){on.scrollIntoView({block:'nearest'});draw.last=sel.id}}
EDSH.register({id:'hier',title:'Hierarchy',dock:'left',order:10,open:true,icon:'<path d="M4 5h6v4H4zM14 11h6v4h-6zM14 17h6v4h-6z"/><path d="M7 9v10h7M7 13h7"/>',
 build(el){const inp=h('input',{placeholder:'Search objects…',type:'search',oninput:e=>{q=e.target.value;draw()}});
  L=h('div',{class:'hl',onclick:e=>{const r=e.target.closest('.hr');const gr=e.target.closest('.hgr');
    if(gr){const g=gr.dataset.g;collapsed.has(g)?collapsed.delete(g):collapsed.add(g);draw();return}
    if(!r)return;const o=objs.find(x=>x.id==r.dataset.id);if(!o)return;const a=e.target.closest('[data-a]');
    if(a){const kk=a.dataset.a==='eye'?'hide':'lock';if(o.comps[kk])delete o.comps[kk];else o.comps[kk]=1;if(kk==='hide')o.mesh.visible=!o.comps.hide;sig='';draw();return}
    if(e.ctrlKey||e.metaKey){const i=selM.indexOf(o);i>=0?selM.splice(i,1):selM.push(o);sig='';draw();return}
    if(e.shiftKey&&sel){const vis=[...L.querySelectorAll('.hr')].map(x=>objs.find(y=>y.id==x.dataset.id)).filter(Boolean);
     const a2=vis.indexOf(sel),b2=vis.indexOf(o);if(a2>=0&&b2>=0){selM.length=0;for(let i2=Math.min(a2,b2);i2<=Math.max(a2,b2);i2++)selM.push(vis[i2]);sig='';draw();return}}
    selM.length=0;select(o)},
   ondblclick:e=>{const r=e.target.closest('.hr');if(r&&!e.target.closest('[data-a]')){const o=objs.find(x=>x.id==r.dataset.id);if(o){selM.length=0;select(o);focus()}}}});
  S1=h('span',{});
  C=h('div',{class:'hf'},...['all','units','props','lights'].map(kk=>h('button',{class:kk===f?'on':'','data-f':kk,onclick:()=>{f=kk;[...C.children].forEach(b=>b.classList.toggle('on',b.dataset.f===kk));sig='';draw()}},kk[0].toUpperCase()+kk.slice(1))));
  const ops=h('div',{class:'ops'},
   h('button',{title:'Duplicate selection',onclick:()=>{const T=selM.length?selM:(sel?[sel]:[]);if(!T.length)return;T.forEach(o=>make(o.type,o.x+1,o.z+1,o.rot,o.s,JSON.parse(JSON.stringify(Object.assign({},o.comps,{parent:undefined})))));histMark('duplicate');sig=''}},'Dup'),
   h('button',{title:'Group selection',onclick:()=>{const T=selM.length?selM:(sel?[sel]:[]);if(!T.length)return;const nm=prompt('Group name','Group '+(T[0].comps.grp||''));if(!nm)return;T.forEach(o=>o.comps.grp=nm.trim());histMark('group');sig=''}},'Group'),
   h('button',{title:'Remove group label',onclick:()=>{const T=selM.length?selM:(sel?[sel]:[]);T.forEach(o=>delete o.comps.grp);histMark('ungroup');sig=''}},'Ungroup'),
   h('button',{class:'dg',title:'Delete selection',onclick:()=>{const T=selM.length?selM:(sel?[sel]:[]);if(!T.length)return;if(!confirm('Delete '+(T.length>1?T.length+' objects':nameOf(T[0])+'?')))return;T.slice().forEach(o=>remove(o));selM.length=0;histMark('delete');sig=''}},'Del'));
  el.append(h('div',{class:'hp'},h('div',{class:'hs'},inp),C,L,ops,h('div',{class:'hc'},S1,h('span',{},'tap select · ctrl multi · dbl focus'))))},
 show(){sig='';draw()},select(){selM.length=0;draw()},tick(){draw()}});
// hide flag is editor-only: enforce it while editing, show everything while playing (works even with the panel closed)
let wp=false;setInterval(()=>{if(playing){if(!wp){wp=true;objs.forEach(o=>{if(!o.dead)o.mesh.visible=true})}return}wp=false;for(const o of objs){const v=!o.comps.hide;if(o.mesh.visible!==v)o.mesh.visible=v}},200);
})();
