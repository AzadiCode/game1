// EDITOR SHELL (R28): dockable panel system + workspace switcher. Every editor panel is ONE file that calls EDSH.register({...}) — the shell owns docks, tabs, sizes, the Panels menu and the mobile sheet.
// provides: EDSH.register/open/close/toggle/isOpen/css/h/adopt/cleanHTML/work | needs: $, sel, playing, PLAY_ONLY, select (wrapped here to notify panels)
// Panel descriptor: {id,title,icon(svg inner paths, 24x24 stroke),dock:'left'|'right'|'bottom',order,open:true(default-open on desktop),build(el),show(),hide(),select(o),tick(o)}   — all hooks optional; build runs once, tick ≈6 Hz while visible.
// Desktop (>=820px): left / right / bottom docks (solid graphite, resizable edge). Mobile: ONE bottom sheet that tabs through every open panel (tap the active tab to collapse).
// Workspaces (top bar #wnav): EDSH.work('scene'|'assets'|'object'|'compose'|'flow'|'env'|'console') opens + focuses that area's panels. Switching never loses the scene or the selection.
// DOM rule: panels generate DOM only inside #edsh (emptied by cleanHTML() on Export; the game never needs it). Existing static markup a panel wants to reuse is moved with EDSH.adopt() and put back on export.
(function(){
if(PLAY_ONLY){window.EDSH={register(){},open(){},close(){},toggle(){},isOpen(){return false},css(){},h(){},adopt(){},work(){},cleanHTML(){return'<!doctype html>\n'+document.documentElement.outerHTML}};return}
const root=$('edsh'),B=document.body,mq=matchMedia('(min-width:820px) and (min-height:521px)'),LS='edsh.v2',P=[],open=new Set(),adopted=[];
let st={saved:false,act:{},w:{left:280,right:360,bottom:260,sheet:0},min:false};
try{const j=JSON.parse(localStorage.getItem(LS)||'null');if(j){st.saved=true;st.act=j.act||{};st.w=Object.assign(st.w,j.w);(j.open||[]).forEach(x=>open.add(x))}}catch(e){}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify({open:[...open],act:st.act,w:st.w}))}catch(e){}};
const h=(t,a,...k)=>{const e=document.createElement(t);for(const n in a||{}){const v=a[n];if(n==='class')e.className=v;else if(n==='html')e.innerHTML=v;else if(n.slice(0,2)==='on')e[n]=v;else if(v!==false&&v!=null)e.setAttribute(n,v===true?'':v)}k.flat(9).forEach(c=>c!=null&&e.append(c.nodeType?c:document.createTextNode(c)));return e};
const ico=p=>h('span',{class:'ei',html:'<svg class="ic" viewBox="0 0 24 24">'+p+'</svg>'});
const css=t=>document.head.appendChild(h('style',{'data-edsh':1,html:t}));
css(`#edsh{position:fixed;inset:0;z-index:16;pointer-events:none}#edsh *{pointer-events:auto}
#edsh .park{display:none}#edsh .dock{position:fixed;display:none;flex-direction:column;border-radius:12px;overflow:hidden;animation:rise .16s ease-out;min-width:0}
#edsh .dock.on{display:flex}
#edsh .dock-l{left:10px;top:calc(var(--sat) + 100px);bottom:12px;width:var(--wl,280px)}
#edsh .dock-r{right:52px;top:calc(var(--sat) + 52px);bottom:12px;width:var(--wr,360px)}
#edsh .dock-b{left:10px;right:52px;bottom:12px;height:var(--hb,260px)}
#edsh .dock-s{left:8px;right:8px;bottom:calc(var(--sab) + 86px);height:var(--hs,46vh);max-height:calc(100vh - var(--sat) - var(--sab) - 150px)}
#edsh .dock-s.min{height:auto}#edsh .dock-s.min .bd{display:none}
@media (min-width:820px) and (min-height:521px){#edsh .dock-s{display:none!important}}
@media (max-width:819px),(max-height:520px){#edsh .dock-l,#edsh .dock-r,#edsh .dock-b{display:none!important}body.sheet-open #edsh .dock-s{display:none!important}}
body.playing #edsh,body.play-only #edsh{display:none}
#edsh .tabs{display:flex;align-items:center;gap:2px;padding:5px 6px 0;flex:none;overflow-x:auto;scrollbar-width:none}#edsh .tabs::-webkit-scrollbar{display:none}
#edsh .tb{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:8px 8px 0 0;font-size:10.5px;font-weight:750;letter-spacing:.07em;text-transform:uppercase;color:var(--mut);white-space:nowrap;flex:none}
#edsh .tb .ic{width:14px;height:14px}#edsh .tb.on{color:var(--fg);background:var(--pn2);box-shadow:inset 0 -2px 0 var(--ac)}
#edsh .tabs .sp{flex:1}#edsh .tx{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;color:var(--mut);flex:none}#edsh .tx .ic{width:13px;height:13px}#edsh .tx:active{background:var(--trk)}
#edsh .bd{flex:1;min-height:0;position:relative;border-top:1px solid var(--ln)}
#edsh .pbody{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:10px 12px 14px}#edsh .pbody[hidden]{display:none}
#edsh .rz{position:absolute;z-index:3;touch-action:none}
#edsh .dock-l .rz{right:0;top:0;bottom:0;width:8px;cursor:ew-resize}#edsh .dock-r .rz{left:0;top:0;bottom:0;width:8px;cursor:ew-resize}
#edsh .dock-b .rz{left:0;right:0;top:0;height:8px;cursor:ns-resize}
#edsh .dock-s .rz{left:0;right:0;top:0;height:22px}#edsh .dock-s .rz::after{content:"";position:absolute;left:50%;top:6px;width:38px;height:4px;margin-left:-19px;border-radius:2px;background:var(--trk)}
#edsh .dock-s .tabs{padding-top:16px}
#edmenu{position:fixed;z-index:30;display:none;min-width:210px;padding:6px;border-radius:12px}#edmenu.on{display:block;animation:rise .15s ease-out}
#edmenu button{display:flex;align-items:center;gap:10px;width:100%;padding:8px 12px;border-radius:8px;font-size:12.5px;font-weight:650;text-align:left}#edmenu button:active{background:var(--trk)}
#edmenu button .ic{width:16px;height:16px}#edmenu button b{margin-left:auto;color:var(--ac)}#edmenu hr{border:0;border-top:1px solid var(--ln);margin:5px 4px}
body.ed-l #hint{left:calc(var(--wl,280px) + 24px)}
.edempty{display:grid;place-items:center;text-align:center;min-height:120px;color:var(--mut);font-size:12.5px;line-height:1.5;padding:20px}`);
const mk=(c)=>{const el=h('div',{class:'dock '+c.cls+' gl'}),tabs=h('div',{class:'tabs'}),bd=h('div',{class:'bd'}),rz=h('div',{class:'rz'});el.append(tabs,bd,rz);root.append(el);return{el,tabs,bd,rz,id:c.id}};
const park=h('div',{class:'park'});root.append(park);
const DK={left:mk({cls:'dock-l',id:'left'}),right:mk({cls:'dock-r',id:'right'}),bottom:mk({cls:'dock-b',id:'bottom'}),sheet:mk({cls:'dock-s',id:'sheet'})};
const vars=()=>{const s=root.style;s.setProperty('--wl',st.w.left+'px');s.setProperty('--wr',st.w.right+'px');s.setProperty('--hb',st.w.bottom+'px');if(st.w.sheet)s.setProperty('--hs',st.w.sheet+'px');
 document.documentElement.style.setProperty('--wl',st.w.left+'px');const bo=DK.bottom.el.classList.contains('on')&&mq.matches;s.setProperty('--bh',bo?(st.w.bottom+8)+'px':'0px');B.classList.toggle('ed-l',DK.left.el.classList.contains('on')&&mq.matches)};
const dockOf=p=>mq.matches?(p.dock||'right'):'sheet',byId=id=>P.find(p=>p.id===id);
function fire(p,on){if(!!p.vis===on)return;p.vis=on;try{if(on){p.show&&p.show();p.select&&p.select(sel)}else p.hide&&p.hide()}catch(e){console.error(p.id,e)}}
let qd=0;const queue=()=>{if(!qd){qd=1;queueMicrotask(()=>{qd=0;render()})}};
function render(){const placed=new Set();
 for(const d in DK){const D=DK[d],ps=P.filter(p=>open.has(p.id)&&dockOf(p)===d).sort((a,b)=>(a.order||50)-(b.order||50));let a=st.act[d];if(!ps.some(p=>p.id===a)){a=ps.length?ps[0].id:null;st.act[d]=a}
  D.el.classList.toggle('on',!!ps.length);D.el.classList.toggle('min',d==='sheet'&&st.min);
  D.tabs.replaceChildren(...ps.map(p=>h('button',{class:'tb'+(p.id===a?' on':''),'data-p':p.id},ico(p.icon),h('span',{},p.title))),h('i',{class:'sp'}),h('button',{class:'tx','data-x':1,title:'Close'},ico('<path d="M6 6l12 12M18 6L6 18"/>')));
  if(d==='sheet'&&ps.length){   // R43 phone: every section is one tap away in a strip
   D.tabs.replaceChildren(h('div',{class:'strip'},...P.slice().sort((x,y)=>(x.order||50)-(y.order||50)).map(p=>h('button',{class:'tb'+(p.id===a?' on':''),onclick:e=>{e.stopPropagation();api.open(p.id)}},ico(p.icon),h('span',{},p.title)))),D.tabs.lastChild);
   setTimeout(()=>{const s=D.tabs.firstChild,b=s.querySelector('.on');if(b)s.scrollLeft=b.offsetLeft-s.clientWidth/2+b.clientWidth/2})}
  for(const p of ps){if(!p.el){p.el=h('div',{class:'pbody','data-p':p.id});try{p.build&&p.build(p.el)}catch(e){console.error(p.id,e)}}D.bd.append(p.el);p.el.hidden=p.id!==a;placed.add(p.id)}
  for(const p of ps)fire(p,p.id===a&&!(d==='sheet'&&st.min))}
 for(const p of P)if(!placed.has(p.id)){if(p.el)park.append(p.el);fire(p,false)}
 vars();syncBtns();syncW()}
function syncBtns(){const on=id=>open.has(id)&&byId(id)&&st.act[dockOf(byId(id))]===id;const a=$('idrw'),b=$('imat');if(a)a.classList.toggle('on',on('inspector'));if(b)b.classList.toggle('on',on('material'))}
// ---------- workspaces (top bar #wnav) ----------
const WORKS={scene:['hier','inspector'],assets:['assets'],object:['inspector','traits'],compose:['compose','hier'],flow:['flow'],env:['env'],console:['console']};
let curW='scene';
function syncW(){document.querySelectorAll('#wnav .wn').forEach(b=>b.classList.toggle('on',b.dataset.w===curW))}
// ---------- tabs / close / resize ----------
for(const d in DK){const D=DK[d];
 D.tabs.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x){const a=st.act[d];if(a)api.close(a);return}const id=b.dataset.p;
  if(d==='sheet'&&st.act[d]===id)st.min=!st.min;else{st.act[d]=id;st.min=false}render();save()});
 let g=null;D.rz.addEventListener('pointerdown',e=>{g={x:e.clientX,y:e.clientY,w:st.w[d]||D.el.getBoundingClientRect().height};D.rz.setPointerCapture(e.pointerId);e.preventDefault()});
 D.rz.addEventListener('pointermove',e=>{if(!g)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(d==='left')st.w.left=Math.max(220,Math.min(innerWidth*.5,g.w+dx));else if(d==='right')st.w.right=Math.max(240,Math.min(innerWidth*.6,g.w-dx));else if(d==='bottom')st.w.bottom=Math.max(140,Math.min(innerHeight*.6,g.w-dy));else{st.w.sheet=Math.max(150,Math.min(innerHeight*.85,g.w-dy));st.min=false;D.el.classList.remove('min')}vars()});
 const end=()=>{if(g){g=null;save()}};D.rz.addEventListener('pointerup',end);D.rz.addEventListener('pointercancel',end)}
mq.addEventListener?mq.addEventListener('change',render):mq.addListener(render);
// ---------- Panels menu (launcher button #edbtn) ----------
const menu=h('div',{id:'edmenu',class:'gl'});root.append(menu);
css(`@media (max-width:819px),(max-height:520px){
#edsh .dock-s{height:min(var(--hs,42vh),50vh)}#edsh .dock-s.min{height:auto}
#edsh .dock-s .strip{display:flex;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none;gap:2px}
#edsh .dock-s .strip .tb{position:relative;flex-direction:column;gap:2px;min-width:58px;padding:4px 6px 6px;font-size:10px;text-transform:none;letter-spacing:0}
#edsh .dock-s .strip .ic{width:19px;height:19px}
#edsh .dock-s .tx{width:40px;height:40px}
#edsh .dock-s .pbody{padding:8px 10px}
#edsh .dock-s .ap{margin:-8px -10px}#edsh .dock-s .ap .grid{grid-template-columns:repeat(4,1fr)}}
@media (max-height:520px){#edsh .dock-s{left:auto;right:8px;top:calc(var(--sat) + 52px);bottom:8px;width:min(340px,46vw);height:auto;max-height:none}#edsh .dock-s.min{top:auto}#edsh .dock-s .rz{display:none}#edsh .dock-s .tabs{padding-top:4px}}`);
function openMenu(){menu.replaceChildren(...P.slice().sort((a,b)=>(a.order||50)-(b.order||50)).map(p=>h('button',{'data-p':p.id},ico(p.icon),p.title,open.has(p.id)?h('b',{},'✓'):null)),h('hr'),h('button',{'data-reset':1},ico('<path d="M20 12a8 8 0 11-2.6-5.9M20 4v4.5h-4.5"/>'),'Reset layout'));
 const r=$('edbtn').getBoundingClientRect();menu.style.top=(r.bottom+8)+'px';menu.style.left=Math.max(8,Math.min(innerWidth-226,r.left-140))+'px';menu.classList.add('on')}
$('edbtn').addEventListener('click',e=>{e.stopPropagation();menu.classList.contains('on')?menu.classList.remove('on'):openMenu()});
menu.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.reset){open.clear();st.act={};st.min=false;P.forEach(p=>{if(p.open&&mq.matches)open.add(p.id)});render();save()}else api.toggle(b.dataset.p);menu.classList.remove('on')});
addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&e.target!==$('edbtn')&&!$('edbtn').contains(e.target))menu.classList.remove('on')},true);
// ---------- public API ----------
const api=window.EDSH={h,css,adopt(s){const n=document.querySelector(s);if(!n)return null;n.parentNode.insertBefore(document.createComment('adopt:'+n.id),n);adopted.push(n.id);return n},
 register(p){const i=P.findIndex(x=>x.id===p.id);if(i>=0)P.splice(i,1);P.push(p);if(!st.saved&&p.open&&mq.matches)open.add(p.id);queue();return p},
 min(){st.min=true;render()},
 open(id){const p=byId(id);if(!p)return;open.add(id);st.act[dockOf(p)]=id;st.min=false;render();save()},
 close(id){const p=byId(id);open.delete(id);if(p&&st.act[dockOf(p)]===id)st.act[dockOf(p)]=null;render();save()},
 toggle(id){const p=byId(id);if(p&&open.has(id)&&st.act[dockOf(p)]===id&&!(dockOf(p)==='sheet'&&st.min))api.close(id);else api.open(id)},
 isOpen(id){const p=byId(id);return!!p&&open.has(id)&&st.act[dockOf(p)]===id&&!(dockOf(p)==='sheet'&&st.min)},
 work(w){curW=w;syncW();(WORKS[w]||[]).forEach(id=>api.open(id));if(!mq.matches&&WORKS[w]&&WORKS[w][0])st.act.sheet=WORKS[w][0];render();save()},
 // Export: the live DOM minus everything the shell generated; adopted static nodes go back to their original place
 cleanHTML(){const c=document.documentElement.cloneNode(true),ed=c.querySelector('#edsh');
  for(const id of adopted){const n=ed.querySelector('#'+id),w=document.createTreeWalker(c,NodeFilter.SHOW_COMMENT);let k;while((k=w.nextNode())){if(k.data==='adopt:'+id){if(n)k.replaceWith(n);break}}}
  ed.replaceChildren();ed.removeAttribute('style');ed.removeAttribute('class');c.querySelectorAll('style[data-edsh]').forEach(s=>s.remove());c.querySelector('body').classList.remove('ed-l');return'<!doctype html>\n'+c.outerHTML}};
// ---------- workspace nav + project dropdown buttons ----------
document.querySelectorAll('#wnav .wn').forEach(b=>b.addEventListener('click',()=>api.work(b.dataset.w)));
const pbtn=$('pbtn'),menu2=$('menu');
pbtn.addEventListener('click',e=>{e.stopPropagation();menu2.classList.toggle('open')});
addEventListener('pointerdown',e=>{if(menu2.classList.contains('open')&&!menu2.contains(e.target)&&e.target!==pbtn&&!pbtn.contains(e.target))menu2.classList.remove('open')},true);
// ---------- selection → panels ----------
const _sel=window.select;window.select=function(o){const r=_sel.apply(this,arguments);for(const p of P)if(p.vis&&p.select){try{p.select(sel)}catch(e){console.error(p.id,e)}}return r};
$('idrw').addEventListener('click',()=>{api.toggle('inspector')});
const mb=$('imat');if(mb)mb.addEventListener('click',()=>api.toggle('material'));
let lp=false;setInterval(()=>{if(playing){lp=true;return}if(lp){lp=false;render()}for(const p of P)if(p.vis&&p.tick){try{p.tick(sel)}catch(e){console.error(p.id,e)}}},160);
})();
