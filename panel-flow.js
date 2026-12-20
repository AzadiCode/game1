// PANEL: FLOW (R28) — the visual behaviour editor. Reusable node graphs (FLOWS registry, data in game-flow.js): searchable node library, drag nodes, connect ports, edit params, validation,
// assign a flow to any selected object; while playing, nodes that executed light up. | provides: (registers panel 'flow') | needs: EDSH, FLOW_NODES, FLOWS, flowNew/flowDel, FLOW_ACT, sel, playing, TAG_CHIPS
(function(){if(PLAY_ONLY)return;const h=EDSH.h;
EDSH.css(`.fp{display:flex;flex-direction:column;height:100%;margin:-10px -12px -14px}
.fp .ft{display:flex;align-items:center;gap:5px;padding:8px 10px;flex:none;flex-wrap:wrap;border-bottom:1px solid var(--ln)}
.fp .ft select{width:auto;min-width:130px;height:30px;padding:4px 24px 4px 8px;font-size:12px}
.fb{height:30px;padding:0 10px;border-radius:8px;background:var(--pn2);font-size:11.5px;font-weight:700;color:var(--fg);white-space:nowrap}
.fb:active{background:var(--trk)}.fb.acc2{background:var(--ac);color:var(--acf)}.fb.dg{color:var(--dng)}.fb[disabled]{opacity:.4}
.fp .chip{font-size:11px;color:var(--mut);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px}
.fp .fmain{display:flex;flex:1;min-height:0}
.fp .flib{width:168px;flex:none;border-right:1px solid var(--ln);display:flex;flex-direction:column;min-height:0}
.fp .flib input{margin:8px;height:28px;border-radius:8px;border:1px solid var(--ln);background:var(--pn2);color:var(--fg);padding:0 8px;font:550 12px system-ui;outline:0;-webkit-user-select:text;user-select:text}
.fp .flib .ls{flex:1;overflow-y:auto;padding:0 6px 8px}
.fp .lcat{font-size:9.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);font-weight:800;margin:8px 4px 3px}
.fp .ln{display:flex;align-items:center;gap:7px;width:100%;padding:5px 8px;border-radius:7px;font-size:11.5px;font-weight:650;color:var(--fg);text-align:left}
.fp .ln:active{background:var(--trk)}
.fp .fgr{flex:1;position:relative;min-width:0;background:radial-gradient(circle at 1px 1px,var(--trk) 1px,transparent 0) 0 0/22px 22px,var(--bg);overflow:hidden;touch-action:none}
.fp .fworld{position:absolute;left:0;top:0;will-change:transform}
.fp .fn{position:absolute;width:186px;background:var(--pn);border:1px solid var(--ln);border-radius:9px;box-shadow:0 6px 18px rgba(0,0,0,.35);font-size:11.5px;user-select:none;-webkit-user-select:none}
.fp .fn.bad{border-color:#c98a2c}.fp .fn.act{border-color:var(--ok);box-shadow:0 0 0 1px var(--ok)}
.fp .fn .fh{display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid var(--ln);cursor:grab;font-weight:750}
.fp .fn .fh b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}
.fp .fn .fh .dx{width:18px;height:18px;border-radius:5px;display:grid;place-items:center;color:var(--mut);font-size:11px}
.fp .fn .fh .dx:active{background:var(--trk);color:var(--dng)}
.fp .fn .fb2{padding:5px 8px 7px;display:flex;flex-direction:column;gap:4px}
.fp .fn .fb2 label{display:flex;align-items:center;justify-content:space-between;gap:6px;color:var(--mut);font-weight:600;font-size:10.5px}
.fp .fn .fb2 input{width:92px;height:22px;border-radius:6px;border:1px solid var(--ln);background:var(--pn2);color:var(--fg);padding:0 6px;font:600 11px system-ui;outline:0;-moz-appearance:textfield}
.fp .fn .fb2 input::-webkit-outer-spin-button,.fp .fn .fb2 input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.fp .fp2{display:flex;justify-content:space-between;gap:8px;padding:0 8px 7px}
.fp .fp2 .col{display:flex;flex-direction:column;gap:5px}
.fp .prt{display:flex;align-items:center;gap:5px;font-size:10px;font-weight:700;color:var(--mut)}
.fp .prt.o{flex-direction:row-reverse}
.fp .pd{width:12px;height:12px;border-radius:50%;background:var(--pn3);border:2px solid var(--mut);flex:none;touch-action:none}
.fp .pd:hover{border-color:var(--ac)}.fp .pd.hot{border-color:var(--ok);background:var(--ok)}
.fp .fsvg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fp .fsvg path.w{stroke:transparent;stroke-width:14;pointer-events:stroke;cursor:pointer}
.fp .fst{font-size:11px;color:var(--mut);padding:6px 10px;border-top:1px solid var(--ln);flex:none;display:flex;gap:14px}
.fp .fst b{color:var(--fg)}`);
const CATC={Event:'#e8b34d',Logic:'#b48ce8',Condition:'#4dc3e8',Action:'#5fd08a'};
let U={},cur=null,view={x:20,y:14},sel=null,drag=null,linkDrag=null,pan=null,sig='',dirty=true;
const nid=()=>'n'+Math.random().toString(36).slice(2,8);
const svgE=(t,a)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a||{})e.setAttribute(k,a[k]);return e};
// ---------- graph DOM ----------
function portRow(n,name,isOut){const dot=h('span',{class:'pd'+(isOut?'':''),onpointerdown:e=>{if(!isOut)return;e.stopPropagation();e.preventDefault();
  const r=dot.getBoundingClientRect();linkDrag={from:[n.id,name],x:r.left+r.width/2,y:r.top+r.height/2,gx:0,gy:0};U.gr.setPointerCapture(e.pointerId)}});
 return h('div',{class:'prt'+(isOut?' o':'')},isOut?h('span',{},name):null,dot,isOut?null:h('span',{},name))}
function nodeEl(n){const nd=FLOW_NODES[n.type];if(!nd)return null;
 const el=h('div',{class:'fn','data-id':n.id});
 const hd=h('div',{class:'fh'},h('span',{style:'font-size:13px'},nd.icon),h('b',{},nd.label),h('button',{class:'dx',title:'Delete node',onclick:e=>{e.stopPropagation();delNode(n.id)}},'✕'));
 hd.addEventListener('pointerdown',e=>{if(e.target.closest('.dx'))return;e.stopPropagation();drag={n,dx:e.clientX-n.x-view.x,dy:e.clientY-n.y-view.y};U.gr.setPointerCapture(e.pointerId)});
 el.append(hd);
 const body=h('div',{class:'fb2'});
 if(nd.params)for(const k in nd.params){const P=nd.params[k],inp=P.txt?h('input',{type:'text',list:'fltags',value:n.p&&n.p[k]!=null?n.p[k]:P.def}):h('input',{type:'number',min:P.min,max:P.max,step:P.step,value:n.p&&n.p[k]!=null?n.p[k]:P.def});
  inp.addEventListener('change',()=>{const v=P.txt?inp.value.trim():parseFloat(inp.value);if(isNaN(v)&&!P.txt)return;n.p=n.p||{};if(v===''||(!P.txt&&isNaN(v)))delete n.p[k];else n.p[k]=v;cur.v=(cur.v||0)+1});
  body.append(h('label',{},h('span',{},P.label),inp))}
 const ports=h('div',{class:'fp2'});
 const pin=h('div',{class:'col'},...(nd.ins||[]).map(p=>portRow(n,p,false)));
 const pout=h('div',{class:'col'},...(nd.outs||[]).map(p=>portRow(n,p,true)));
 if((nd.ins||[]).length&&(nd.outs||[]).length){ports.append(pin,pout)}else if((nd.ins||[]).length){ports.append(pin)}else if((nd.outs||[]).length){ports.append(pout)}
 el.append(body,ports);return el}
function delNode(id){if(!cur)return;cur.nodes=cur.nodes.filter(n=>n.id!==id);cur.links=(cur.links||[]).filter(l=>l.a[0]!==id&&l.b[0]!==id);cur.v=(cur.v||0)+1;dirty=true;draw()}
function addNode(type,x,y){if(!cur)return;cur.nodes.push({id:nid(),type,x:x||40,y:y||30,p:{}});cur.v=(cur.v||0)+1;dirty=true;draw()}
// ---------- links ----------
function portPos(nodeId,port,isOut){const dot=U.wd.querySelector('.fn[data-id="'+nodeId+'"] .pd');   // approximate: first matching dot via port order
 if(!dot)return null;const nd=FLOW_NODES[(cur.nodes.find(n=>n.id===nodeId)||{}).type];if(!nd)return null;
 const list=isOut?nd.outs:nd.ins,i=Math.max(0,list.indexOf(port));
 const dots=U.wd.querySelectorAll('.fn[data-id="'+nodeId+'"] .'+(isOut?'fp2 .col:last-child':'fp2 .col:first-child')+' .prt .pd');
 const d=dots[i]||dot,r=d.getBoundingClientRect(),g=U.gr.getBoundingClientRect();
 return{x:r.left+r.width/2-g.left,y:r.top+r.height/2-g.top}}
function drawLinks(){const svg=U.svg;while(svg.firstChild)svg.removeChild(svg.firstChild);
 if(!cur)return;for(const l of cur.links){const a=portPos(l.a[0],l.a[1],true),b=portPos(l.b[0],l.b[1],false);if(!a||!b)continue;
  const mx=(a.x+b.x)/2;const d='M'+a.x+' '+a.y+' C'+mx+' '+a.y+' '+mx+' '+b.y+' '+b.x+' '+b.y;
  const p=svgE('path',{d,fill:'none',stroke:CATC[(FLOW_NODES[(cur.nodes.find(n=>n.id===l.a[0])||{}).type]||{}).cat]||'#7aa','stroke-width':2,'pointer-events':'none'});
  const w=svgE('path',{d,class:'w'});w.addEventListener('pointerdown',e=>{e.stopPropagation();cur.links=cur.links.filter(x=>x!==l);cur.v=(cur.v||0)+1;dirty=true;draw()});
  svg.append(w,p)}
 if(linkDrag&&linkDrag.x!=null){const a=linkDrag.p0||{x:0,y:0};const d='M'+a.x+' '+a.y+' L'+linkDrag.gx+' '+linkDrag.gy;svg.append(svgE('path',{d,fill:'none',stroke:'var(--ok)','stroke-width':2,'stroke-dasharray':'5 4','pointer-events':'none'}))}}
function draw(){if(!U.fp)return;
 const names=Object.keys(FLOWS);
 if(!cur&&names.length)cur=FLOWS[names[0]];
 U.sel.replaceChildren(...names.map(k=>h('option',{value:k,selected:cur===FLOWS[k]},FLOWS[k].name)));
 if(!cur){U.gr.style.display='none';U.lib.style.display='none';U.empty.style.display='grid';U.st.innerHTML='';return}
 U.gr.style.display='';U.lib.style.display='';U.empty.style.display='none';
 const sig2=cur.id+'|'+cur.nodes.map(n=>n.id+n.type+JSON.stringify(n.p||{})).join()+'|'+JSON.stringify(cur.links||[]);
 if(sig2!==sig){sig=sig2;U.wd.replaceChildren(...cur.nodes.map(n=>nodeEl(n)).filter(Boolean))}
 else{for(const n of cur.nodes){const el=U.wd.querySelector('.fn[data-id="'+n.id+'"]');if(el){el.style.left=n.x+'px';el.style.top=n.y+'px'}}}
 U.wd.style.transform='translate('+view.x+'px,'+view.y+'px)';
 drawLinks();validate()}
function validate(){if(!cur)return U.st.textContent='';let bad=0;
 for(const n of cur.nodes){const nd=FLOW_NODES[n.type],el=U.wd.querySelector('.fn[data-id="'+n.id+'"]');if(!el)continue;
  const has=(nd.ins||[]).length===0||(cur.links||[]).some(l=>l.b[0]===n.id);
  el.classList.toggle('bad',!has);if(!has)bad++;
  const ev=cur.nodes.some(x=>FLOW_NODES[x.type]&&FLOW_NODES[x.type].cat==='Event');el.classList.toggle('bad',!has)}
 const nEv=cur.nodes.filter(x=>FLOW_NODES[x.type]&&FLOW_NODES[x.type].cat==='Event').length;
 U.st.replaceChildren(h('span',{},cur.nodes.length+' nodes'),h('span',{},bad?h('b',{style:'color:#e8b34d'},bad+' unconnected'):h('span',{},'all connected')),h('span',{},nEv?'':'⚠ no event node — the flow never starts'));
 const asg=sel&&sel.comps.flow===cur.name;U.asg.textContent=asg?'Assigned ✓':'Assign to selected';U.asg.classList.toggle('acc2',!!asg);
 U.who.textContent=sel?('→ '+(sel.comps.name||sel.type.replace('a:','')+' #'+sel.id)+(sel.comps.flow?' ('+sel.comps.flow+')':'')):''}
// ---------- interaction ----------
function bindGraph(){const gr=U.gr;
 gr.addEventListener('pointerdown',e=>{if(e.target.closest('.fn'))return;pan={x:e.clientX-view.x,y:e.clientY-view.y};gr.setPointerCapture(e.pointerId)});
 gr.addEventListener('pointermove',e=>{if(pan){view.x=e.clientX-pan.x;view.y=e.clientY-pan.y;U.wd.style.transform='translate('+view.x+'px,'+view.y+'px)';drawLinks()}
  else if(drag){drag.n.x=Math.round(e.clientX-drag.dx-view.x);drag.n.y=Math.round(e.clientY-drag.dy-view.y);const el=U.wd.querySelector('.fn[data-id="'+drag.n.id+'"]');if(el){el.style.left=drag.n.x+'px';el.style.top=drag.n.y+'px'}drawLinks()}
  else if(linkDrag){const g=gr.getBoundingClientRect();linkDrag.gx=e.clientX-g.left;linkDrag.gy=e.clientY-g.top;
   linkDrag.p0=portPos(linkDrag.from[0],linkDrag.from[1],true)||{x:0,y:0};drawLinks();
   const dots=gr.querySelectorAll('.pd');let hot=null;for(const d of dots){const r=d.getBoundingClientRect();const on=e.clientX>=r.left-4&&e.clientX<=r.right+4&&e.clientY>=r.top-4&&e.clientY<=r.bottom+4;d.classList.toggle('hot',on);if(on)hot=d}
   linkDrag.hot=hot}
  else if(playing&&sel&&sel.comps.flow===cur.name)drawLinks()});
 const up=e=>{if(linkDrag){const d=linkDrag.hot;if(d){const fn=d.closest('.fn'),nd=fn?fn.dataset.id:null;const isOut=!!d.closest('.fp2 .col:last-child');
   if(nd&&nd!==linkDrag.from[0]&&!isOut){const ndD=FLOW_NODES[(cur.nodes.find(n=>n.id===nd)||{}).type];const ports=Array.from(d.closest('.col').querySelectorAll('.prt .pd'));const i=ports.indexOf(d);const pname=ndD?ndD.ins[i]:null;
    if(pname){cur.links=(cur.links||[]).filter(l=>!(l.b[0]===nd&&l.b[1]===pname));cur.links.push({a:[linkDrag.from[0],linkDrag.from[1]],b:[nd,pname]});cur.v=(cur.v||0)+1;dirty=true}}}
  gr.querySelectorAll('.pd.hot').forEach(x=>x.classList.remove('hot'));linkDrag=null;draw()}
  if(pan){pan=null;dirty=true;draw()}if(drag)drag=null};
 gr.addEventListener('pointerup',up);gr.addEventListener('pointercancel',up)}
// ---------- toolbar actions ----------
function toolbar(){
 U.sel=h('select',{onchange:e=>{cur=FLOWS[e.target.value];sig='';view={x:20,y:14};draw()}});
 const nb=h('button',{class:'fb',onclick:()=>{const nm=prompt('New behaviour name','Behaviour '+(Object.keys(FLOWS).length+1));if(!nm)return;cur=flowNew(nm.trim());sig='';view={x:20,y:14};draw()}},'+ New');
 const rn=h('button',{class:'fb',onclick:()=>{if(!cur)return;const nm=prompt('Rename behaviour',cur.name);if(nm&&nm.trim()){for(const k in FLOWS)if(FLOWS[k]!==cur&&FLOWS[k].name===nm.trim())return msg('Name already used');cur.name=nm.trim();for(const o of objs)if(o.comps.flow){const f=flowByName(o.comps.flow);if(f)o.comps.flow=f.name}dirty=true;draw()}}},'Rename');
 const db=h('button',{class:'fb dg',onclick:()=>{if(!cur||!confirm('Delete behaviour "'+cur.name+'"?'))return;flowDel(cur.id);cur=null;sig='';draw()}},'Delete');
 U.asg=h('button',{class:'fb acc2',onclick:()=>{if(!cur)return;if(!sel)return msg('Select an object first');sel.comps.flow=cur.name;msg('Behaviour "'+cur.name+'" assigned — press Play to watch it run');validate()}},'Assign to selected');
 const cl=h('button',{class:'fb',onclick:()=>{if(sel&&sel.comps.flow){delete sel.comps.flow;msg('Behaviour removed from object');validate()}}},'Clear');
 const pr=h('button',{class:'fb',onclick:()=>{if(!cur)return;preset();draw()}},'Gatherer preset');
 U.who=h('span',{class:'chip'});
 return h('div',{class:'ft'},U.sel,nb,rn,db,U.asg,cl,pr,U.who)}
function preset(){const A=nid(),B=nid(),C=nid(),D=nid(),E=nid();
 cur.nodes=[{id:A,type:'see',x:16,y:26,p:{tag:'resource',range:12}},{id:B,type:'dist',x:250,y:26,p:{max:3}},{id:C,type:'move',x:480,y:26,p:{speed:2.2,stop:1.4}},{id:D,type:'collect',x:710,y:26,p:{}},{id:E,type:'store',x:930,y:26,p:{wood:1}}];
 cur.links=[{a:[A,'then'],b:[B,'target']},{a:[B,'yes'],b:[C,'target']},{a:[C,'done'],b:[D,'do']},{a:[D,'done'],b:[E,'do']}];cur.v=(cur.v||0)+1}
// ---------- library ----------
function library(){const inp=h('input',{placeholder:'Search nodes…',oninput:()=>drawLib(inp.value.toLowerCase())});
 const ls=h('div',{class:'ls'});U.libList=ls;
 const drawLib=q=>{ls.replaceChildren();let last='';
  for(const t in FLOW_NODES){const nd=FLOW_NODES[t];if(q&&!(nd.label+' '+nd.cat).toLowerCase().includes(q))continue;
   if(nd.cat!==last){last=nd.cat;ls.append(h('div',{class:'lcat',style:'color:'+CATC[nd.cat]},nd.cat))}
   ls.append(h('button',{class:'ln',onclick:()=>{addNode(t,40-view.x+120,40-view.y+60);msg('Added '+nd.label+' — drag from a ● output to a ● input')}},h('span',{style:'font-size:13px'},nd.icon),nd.label))}};
 drawLib('');return h('div',{class:'flib'},inp,ls)}
// ---------- panel ----------
EDSH.register({id:'flow',title:'Flow',dock:'bottom',order:20,open:false,icon:'<rect x="3" y="3" width="7" height="6" rx="1.5"/><rect x="14" y="15" width="7" height="6" rx="1.5"/><path d="M10 6h4a3 3 0 013 3v6M10 6H7a3 3 0 00-3 3v6"/>',
 build(el){U.fp=h('div',{class:'fp'});
  U.empty=h('div',{class:'edempty'},'No behaviours yet.',h('br'),h('button',{class:'fb acc2',style:'margin-top:10px',onclick:()=>{cur=flowNew();sig='';draw()}},'+ New behaviour'));
  U.svg=svgE('svg',{class:'fsvg'});
  U.wd=h('div',{class:'fworld'});
  U.gr=h('div',{class:'fgr'},U.wd,U.svg,h('datalist',{id:'fltags'},TAG_CHIPS.map(t=>h('option',{value:t}))));
  U.st=h('div',{class:'fst'});
  U.lib=library();
  U.fp.append(toolbar(),h('div',{class:'fmain'},U.lib,U.gr),U.st);
  el.append(U.empty,U.fp);bindGraph();draw()},
 show(){dirty=true;draw()},
 select(o){sel=o;validate()},
 tick(o){sel=o;if(!cur)return;validate();
  if(playing){const act=typeof FLOW_ACT!=='undefined'?FLOW_ACT:null;
   U.wd.querySelectorAll('.fn').forEach(el=>el.classList.toggle('act',!!act&&act.has(el.dataset.id)))}
  else U.wd.querySelectorAll('.fn.act').forEach(el=>el.classList.remove('act'))}});
// open the flow panel directly on a named behaviour (used by the Inspector behaviour section)
window.flowOpenByName=n=>{const f=flowByName(n);if(f){cur=f;sig='';draw()}};
})();
