// PANEL: INSPECTOR (R28 v2) — context-aware: nothing selected = scene summary + workspace actions; object selected = identity (name, badges, TAGS), quick actions, materials summary,
// section links (Capabilities → Traits, Composition → Compose), Behaviour (brain + flow assignment), then the engine details (#drawer: Transform / Physics / Brain / Light) adopted from index.html.
// needs: EDSH, sel, select, $, COMPOSE, FLOWS, flowByName, hasTag, TAG_CHIPS, teamOf, isUnit, matSlots/matGet, DEFS
(function(){if(PLAY_ONLY)return;const h=EDSH.h;
EDSH.css(`#edsh #drawer{display:block;position:static;width:auto;animation:none;border:0;box-shadow:none;background:none;border-radius:0;-webkit-backdrop-filter:none;backdrop-filter:none;overflow:visible}
#edsh #drawer #ih{display:none}#edsh #drawer .sh-b{max-height:none;overflow:visible;padding:0}
#edsh #drawer .xr input{height:30px;font-size:12.5px}#edsh #drawer .xr>button{height:30px}#edsh #drawer .acc>summary{font-size:11px;padding:12px 1px}
#edsh #drawer .f{margin:0 0 12px}#edsh #drawer .l{font-size:12px}#edsh #drawer .seg button{padding:8px 2px;font-size:12px}#edsh #drawer select{font-size:13px}
.ip{margin:-2px 0 10px}.ip .nm{width:100%;height:36px;border-radius:9px;border:1px solid var(--ln);background:var(--pn2);color:var(--fg);padding:0 12px;font:700 14px system-ui;outline:0;-webkit-user-select:text;user-select:text}
.ip .nm:focus{border-color:var(--ac)}.ip .mt{display:flex;align-items:center;gap:5px;margin:8px 0 2px;font-size:11px;color:var(--mut);font-weight:600;flex-wrap:wrap}.ip .mt span{padding:3px 8px;border-radius:7px;background:var(--pn2)}
.ip .ac{display:flex;gap:4px;margin-top:8px}.ip .ac button{flex:1;height:34px;border-radius:9px;background:var(--pn2);display:grid;place-items:center;color:var(--fg)}.ip .ac button .ic{width:16px;height:16px}.ip .ac button:active{transform:scale(.93)}
.ip .ac button.on{background:var(--ac);color:var(--acf)}.ip .ac button.dng{color:var(--dng)}
.ip .mm{display:flex;align-items:center;gap:6px;padding:10px 0 4px;border-top:1px solid var(--ln);margin-top:10px}.ip .mm b{font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);flex:1}
.ip .sw2{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 4px}.ip .sw2 button{width:28px;height:28px;border-radius:50%;border:2px solid var(--ln);box-shadow:inset 0 0 0 2px rgba(0,0,0,.25)}
.ip .mm .go{padding:5px 11px;border-radius:8px;background:var(--pn2);font-size:11.5px;font-weight:700}.ip .mm .go:active{background:var(--trk)}
.ip .sec2{display:flex;align-items:center;gap:6px;padding:9px 0;border-top:1px solid var(--ln);margin-top:8px}
.ip .sec2 b{font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);flex:1}
.ip .sec2 .go{padding:5px 11px;border-radius:8px;background:var(--pn2);font-size:11.5px;font-weight:700}.ip .sec2 .go:active{background:var(--trk)}
.ip .sec2 .cnt{font-size:11px;color:var(--ac);font-weight:800}
.ip .tgs{display:flex;gap:5px;flex-wrap:wrap;margin:8px 0 2px}
.ip .tgs button{padding:4px 10px;border-radius:20px;background:var(--pn2);font-size:11px;font-weight:650;color:var(--mut);border:1px solid transparent}
.ip .tgs button.on{background:var(--pn3);color:var(--fg);border-color:var(--ac)}
.ip .tadd{display:flex;gap:5px;margin-top:6px}.ip .tadd input{flex:1;min-width:0;height:28px;border-radius:8px;border:1px solid var(--ln);background:var(--pn2);color:var(--fg);padding:0 9px;font:550 12px system-ui;outline:0;-webkit-user-select:text;user-select:text}
.ip .tadd button{height:28px;padding:0 10px;border-radius:8px;background:var(--pn2);font-size:11px;font-weight:700}
.ip .flw{display:flex;gap:5px;align-items:center;margin-top:6px}.ip .flw select{flex:1;min-width:0;height:30px;font-size:12px}
.ip .flw button{height:30px;padding:0 10px;border-radius:8px;background:var(--pn2);font-size:11px;font-weight:700}
.sc0{display:flex;flex-direction:column;gap:8px;padding:4px 0}
.sc0 .row2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.sc0 button{height:34px;border-radius:9px;background:var(--pn2);font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:7px}
.sc0 button:active{background:var(--trk)}
.sc0 .stx{display:flex;gap:6px;flex-wrap:wrap}.sc0 .stx span{padding:4px 9px;border-radius:7px;background:var(--pn2);font-size:11px;color:var(--mut);font-weight:650}
.sc0 .stx span b{color:var(--fg)}`);
const svg=p=>'<svg class="ic" viewBox="0 0 24 24">'+p+'</svg>',
 EYE='<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 LOCK='<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>';
let nm,mt,ev,lk,sw,tgs,tadd,secCap,secComp,secBeh,flwSel,msig='',tsig='',wrap,empty,dr,sceneN=-1;
const click=id=>()=>{const b=$(id);if(b)b.click()};
const label=o=>o.comps.name||o.type.replace('a:','')+' #'+o.id;
function tagsUI(o){const tags=o.comps.tags||(o.comps.tags=[]);
 tgs.replaceChildren(...TAG_CHIPS.map(t=>h('button',{class:tags.includes(t)?'on':'',onclick:()=>{const i=tags.indexOf(t);i>=0?tags.splice(i,1):tags.push(t);if(!tags.length)delete o.comps.tags;histMark('tag');tsig='';tagsUI(o);if(window.hierSig)window.hierSig()}},
  (tags.includes(t)?'✓ ':'')+t)));
 const cust=tags.filter(t=>!TAG_CHIPS.includes(t));cust.forEach(t=>tgs.append(h('button',{class:'on',title:'custom tag',onclick:()=>{tags.splice(tags.indexOf(t),1);if(!tags.length)delete o.comps.tags;tsig='';tagsUI(o)}},'✓ '+t)))}
function behUI(o){const names=Object.keys(FLOWS).map(k=>FLOWS[k].name);
 flwSel.replaceChildren(h('option',{value:''},'none (natural AI)'),...names.map(n=>h('option',{value:n,selected:o.comps.flow===n},n)))}
function fill(o){wrap.style.display=o?'block':'none';empty.style.display=o?'none':'grid';if(dr)dr.style.display=o?'block':'none';if(!o)return;
 if(document.activeElement!==nm)nm.value=o.comps.name||'';nm.placeholder=o.type.replace('a:','')+' #'+o.id;
 mt.replaceChildren(...[
  h('span',{},o.type.replace('a:','')),h('span',{},'id '+o.id),
  teamOf(o)!=='none'?h('span',{},teamOf(o)):null,
  o.comps.parent?h('span',{style:'color:var(--ac)'},'attached'):null,
  COMPOSE.kidsOf(o).length?h('span',{style:'color:var(--ac)'},'parent'):null].filter(Boolean));
 ev.classList.toggle('on',!o.comps.hide);lk.classList.toggle('on',!!o.comps.lock);
 const nt=o.id+'|'+JSON.stringify(o.comps.tags||[]);if(nt!==tsig){tsig=nt;tagsUI(o)}
 behUI(o);mats(o,true)}
function mats(o,force){if(!o)return;const ss=typeof matSlots==='function'?matSlots(o):[];const s=ss.map((x,i)=>i+x.name+matGet(o,i).c).join('|')+(o.comps.mats?JSON.stringify(Object.keys(o.comps.mats)):'');if(!force&&s===msig)return;msig=s;
 sw.replaceChildren(...ss.slice(0,12).map((x,i)=>h('button',{title:x.name,style:'background:'+matGet(o,i).c,onclick:()=>{EDSH.open('material');if(window.matPanelSlot)matPanelSlot(i)}})));if(!ss.length)sw.append(h('small',{style:'color:var(--mut)'},'No editable material'))}
function sceneFill(){const units=objs.filter(isUnit).length,lights=objs.filter(o=>o.comps.light).length,structs=objs.filter(o=>o.comps.struct).length,kids=objs.filter(o=>o.comps.parent).length;
 empty.replaceChildren(h('div',{class:'sc0'},
  h('div',{class:'stx'},h('span',{},h('b',{},objs.length),' objects'),h('span',{},h('b',{},units),' units'),h('span',{},h('b',{},lights),' lights'),h('span',{},h('b',{},structs),' structures'),h('span',{},h('b',{},kids),' attached'),h('span',{},h('b',{},Object.keys(FLOWS).length),' behaviours')),
  h('div',{class:'row2'},
   h('button',{onclick:()=>{EDSH.open('assets');EDSH.work('assets')}},'＋ Place objects'),
   h('button',{onclick:()=>$('file').click()},'⬆ Import GLB'),
   h('button',{onclick:()=>EDSH.work('env')},'☀ Environment'),
   h('button',{onclick:()=>EDSH.work('flow')},'⚡ Behaviours')),
  h('div',{style:'font-size:11.5px;color:var(--mut);line-height:1.55'},'Select an object in the world or in the Hierarchy to edit its transform, materials, capabilities, tags, composition and behaviour.')))}
EDSH.register({id:'inspector',title:'Inspector',dock:'right',order:10,open:true,icon:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
 build(el){dr=EDSH.adopt('#drawer');
  nm=h('input',{class:'nm',placeholder:'Name',oninput:e=>{if(!sel)return;const v=e.target.value.trim();if(v)sel.comps.name=v;else delete sel.comps.name;const t=$('iname');if(t)t.textContent=v||sel.type.replace('a:','')+' #'+sel.id;if(typeof histMark==='function')histMark('rename')}});
  mt=h('div',{class:'mt'});
  ev=h('button',{title:'Visible',html:svg(EYE),onclick:()=>{if(!sel)return;if(sel.comps.hide)delete sel.comps.hide;else sel.comps.hide=1;sel.mesh.visible=!sel.comps.hide;fill(sel)}});
  lk=h('button',{title:'Locked (cannot be picked in the viewport)',html:svg(LOCK),onclick:()=>{if(!sel)return;if(sel.comps.lock)delete sel.comps.lock;else sel.comps.lock=1;fill(sel)}});
  sw=h('div',{class:'sw2'});
  tgs=h('div',{class:'tgs'});
  tadd=h('div',{class:'tadd'},(function(){const inp=h('input',{placeholder:'custom tag…',onkeydown:e=>{if(e.key!=='Enter')return;const v=inp.value.trim();if(!v||!sel)return;sel.comps.tags=sel.comps.tags||[];if(!sel.comps.tags.includes(v))sel.comps.tags.push(v);inp.value='';tsig='';tagsUI(sel);histMark('tag')}});return inp})(),
   h('button',{onclick:()=>{const inp=tadd.querySelector('input');const v=(inp.value||'').trim();if(!v||!sel)return;sel.comps.tags=sel.comps.tags||[];if(!sel.comps.tags.includes(v))sel.comps.tags.push(v);inp.value='';tsig='';tagsUI(sel);histMark('tag');if(window.hierSig)window.hierSig()}},'Add'));
  const act=(t,p,id,c)=>h('button',{title:t,class:c||'',html:svg(p),onclick:click(id)});
  secCap=h('div',{class:'sec2'},h('b',{},'Capabilities'),h('span',{class:'cnt'}),h('button',{class:'go',onclick:()=>EDSH.open('traits')},'Edit'));
  secComp=h('div',{class:'sec2'},h('b',{},'Composition'),h('span',{class:'cnt'}),h('button',{class:'go',onclick:()=>{EDSH.open('compose');EDSH.work('compose')}},'Open'));
  flwSel=h('select',{onchange:e=>{if(!sel)return;if(e.target.value){sel.comps.flow=e.target.value;msg('Behaviour assigned — Play to run it')}else delete sel.comps.flow;histMark('assign behaviour')}});
  secBeh=h('div',{class:'sec2'},h('b',{},'Behaviour'),h('button',{class:'go',onclick:()=>{if(sel&&sel.comps.flow&&window.flowOpenByName)flowOpenByName(sel.comps.flow);EDSH.open('flow');EDSH.work('flow')}},'Edit'));
  wrap=h('div',{class:'ip'},nm,mt,h('div',{class:'ac'},ev,lk,act('Duplicate','<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6A1.5 1.5 0 0014 4.5H6A1.5 1.5 0 004.5 6v8A1.5 1.5 0 006 15.5h2.5"/>','idup'),act('Focus','<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>','ifoc'),act('Save as prefab','<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9-4.3-4.1 5.9-.8z"/>','ipf'),act('Delete','<path d="M4 7h16M9.5 11v6M14.5 11v6M6 7l.8 12.2a1 1 0 001 .8h8.4a1 1 0 001-.8L18 7M9 7V4.5h6V7"/>','idel','dng')),
   h('div',{class:'mm'},h('b',{},'Materials'),h('button',{class:'go',onclick:()=>{EDSH.open('material');EDSH.work('object')}},'Edit')),sw,
   h('div',{class:'mm'},h('b',{},'Tags · identity'),null),tgs,tadd,
   secCap,secComp,secBeh,h('div',{class:'flw'},flwSel));
  empty=h('div',{class:'edempty'});sceneFill();
  el.append(empty,wrap);if(dr){dr.style.display='none';el.append(dr)}fill(sel)},
 select(o){if(!wrap)return;fill(o)},
 show(){if(empty)sceneFill();if(wrap)fill(sel)},
 tick(o){if(!o){if(empty&&objs.length!==sceneN){sceneN=objs.length;sceneFill()}return}mats(o);
  if(secCap){const n=TRAIT_ORDER.filter(id=>traitHas(o,id)).length;
   secCap.querySelector('.cnt').textContent=n?n+' active':'none';
   secComp.querySelector('.cnt').textContent=COMPOSE.kidsOf(o).length+' children · '+(o.comps.sockets?o.comps.sockets.length:0)+' sockets'}}});
})();
