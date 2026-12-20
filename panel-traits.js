// PANEL: TRAITS (R27/R28) — shows the traits (capabilities) of the selected object, lets you add/remove any trait and edit its fields. Fields are generated from the trait schemas in engine-traits.js,
// so a new trait appears here automatically. | needs: EDSH, TRAITS, TRAIT_ORDER, DEFS, traitHas/traitData/traitAdd/traitRemove/traitChanged, sel
(function(){if(PLAY_ONLY)return;const h=EDSH.h;
EDSH.css(`.tp{padding:10px 12px 14px;display:flex;flex-direction:column;gap:10px;overflow:auto;height:100%;box-sizing:border-box}
.tp .df{font-size:12px;color:var(--mut);line-height:1.45}.tp .df b{color:var(--fg);font-size:14px}
.tp .tc{background:var(--pn2);border:1px solid var(--ln);border-radius:14px;padding:10px 12px}
.tp .tc .hd{display:flex;align-items:center;gap:8px;font-weight:750;font-size:13px}.tp .tc .hd span{flex:1}
.tp .tc .hd button{width:26px;height:26px;border-radius:9px;color:var(--mut);display:grid;place-items:center}.tp .tc .hd button:active{background:var(--trk)}
.tp .tc .ds{font-size:11.5px;color:var(--mut);margin:4px 0 8px;line-height:1.4}
.tp .fr{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:12px}.tp .fr label{flex:1;color:var(--mut);font-weight:600}
.tp .fr input[type=number],.tp .fr input[type=text],.tp .fr select{width:116px;height:30px;border-radius:9px;border:1px solid var(--ln);background:var(--pn);color:var(--fg);padding:0 8px;font:600 12.5px system-ui;outline:0;-webkit-user-select:text;user-select:text}
.tp .fr input[type=color]{width:46px;height:30px;border:1px solid var(--ln);border-radius:9px;background:var(--pn);padding:2px}
.tp .tg{width:44px;height:26px;border-radius:13px;background:var(--trk);position:relative;transition:background .15s}.tp .tg i{position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .15s}
.tp .tg.on{background:var(--ac)}.tp .tg.on i{left:21px}
.tp .ad{display:flex;flex-wrap:wrap;gap:6px}.tp .ad button{padding:8px 12px;border-radius:11px;background:var(--pn2);border:1px dashed var(--ln);font-size:12px;font-weight:700;color:var(--fg)}.tp .ad button:active{background:var(--trk)}
.tp .pre{padding:10px 12px;border-radius:12px;background:var(--ac);color:var(--acf);font-weight:750;font-size:12.5px;text-align:left}
.tp .st{font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);font-weight:700;margin-top:2px}`);
let root,sigs='';
const hex=n=>'#'+('000000'+(n>>>0).toString(16)).slice(-6);
function field(o,id,f){const T=TRAITS[id],get=()=>{const d=traitData(o,id);return d?d[f.k]:undefined},set=v=>{const d=traitData(o,id);if(d){d[f.k]=v;traitChanged(o,id);if(window.HIST)HIST.debounce('capability '+id);if(f.k==='group'||f.k==='mode'||f.k==='cell')sigs=''}};
 let c;const v=get();
 if(f.type==='bool'){c=h('div',{class:'tg'+(v?' on':''),onclick:e=>{const on=!get();set(on);e.currentTarget.classList.toggle('on',on)}},h('i'))}
 else if(f.type==='sel'){c=h('select',{onchange:e=>set(e.target.value)},f.opts.map(op=>h('option',{value:op[0],selected:String(v==null?'':v)===String(op[0])},op[1])))}
 else if(f.type==='color'){c=h('input',{type:'color',value:hex(+v||0),oninput:e=>set(parseInt(e.target.value.slice(1),16))})}
 else if(f.type==='text'){c=h('input',{type:'text',value:v==null?'':v,onchange:e=>{const t=e.target.value.trim();if(t)set(t);else e.target.value=get()}})}
 else{c=h('input',{type:'number',min:f.min,max:f.max,step:f.step||1,value:v==null?'':+(+v).toFixed(3),onchange:e=>{let n=parseFloat(e.target.value);if(isNaN(n))return;if(f.min!==undefined)n=Math.max(f.min,n);if(f.max!==undefined)n=Math.min(f.max,n);e.target.value=n;set(n)}})}
 return h('div',{class:'fr'},h('label',{},f.label||f.k),c)}
function card(o,id){const T=TRAITS[id];return h('div',{class:'tc'},h('div',{class:'hd'},h('span',{},T.icon+' '+T.label),h('button',{title:'Remove trait',html:'✕',onclick:()=>{traitRemove(o,id);render(o)}})),h('div',{class:'ds'},T.desc),T.fields&&T.fields.length?T.fields.map(f=>field(o,id,f)):h('div',{class:'ds',style:'opacity:.7'},'No settings — this capability works on its own.'))}
function render(o){sigs=sig(o);root.replaceChildren();if(!o){root.append(h('div',{class:'edempty'},'Nothing selected.',h('br'),'Select an object to see and add its capabilities.'));return}
 const D=DEFS[o.type],has=TRAIT_ORDER.filter(id=>traitHas(o,id)),miss=TRAIT_ORDER.filter(id=>!traitHas(o,id));
 root.append(h('div',{class:'df'},h('b',{},D?D.icon+' '+D.name:(o.comps.name||o.type.replace('a:',''))),h('br'),D?D.desc:'Capabilities are independent: add any of them to ANY object — a model, a tree, a rock, a vehicle…'));
 if(!D&&!traitHas(o,'connect'))root.append(h('button',{class:'pre',onclick:()=>{o.comps.shape='box';traitAdd(o,'struct');traitAdd(o,'connect');o.comps.connect.fit=true;connMoved(o,true);render(o)}},'🧱 Make this a wall — auto-connect + structure'));
 if(has.length)root.append(h('div',{class:'st'},'Active capabilities'),has.map(id=>card(o,id)));
 if(miss.length)root.append(h('div',{class:'st'},'Add capability'),h('div',{class:'ad'},miss.map(id=>h('button',{onclick:()=>{traitAdd(o,id);render(o)}},'+ '+TRAITS[id].icon+' '+TRAITS[id].label))))}
const sig=o=>o?o.id+'|'+TRAIT_ORDER.filter(id=>traitHas(o,id)).join(',')+'|'+(o.comps.connect?o.comps.connect.mode:''):'-';
EDSH.register({id:'traits',title:'Traits',dock:'right',order:15,open:false,icon:'<path d="M9 4h6v4a2 2 0 104 0h1v6h-4a2 2 0 100 4v2H4v-5h2a2 2 0 100-4H4V4h5z"/>',
 build(el){root=h('div',{class:'tp'});el.append(root);render(sel)},select(o){if(root)render(o)},show(){if(root)render(sel)},tick(o){if(root&&sig(o)!==sigs)render(o)}});
})();
