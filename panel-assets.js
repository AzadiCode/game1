// PANEL: ASSETS (R28) — the asset browser: buildable objects (defs + primitives), imported GLB models (click to arm the Model tool), reusable prefabs/compositions, GLB import, search.
// replaces the old Build sheet. Engine state still lives in the hidden #asel / #psel selects (world-assets.js / world-objects.js read them). | needs: EDSH, DEFS, assets, prefabs, tool, $, msg
(function(){if(PLAY_ONLY)return;const h=EDSH.h;
EDSH.css(`.ap{display:flex;flex-direction:column;height:100%;margin:-10px -12px -14px}
.ap .hs{display:flex;gap:6px;padding:8px 10px 6px;flex:none}
.ap .hs input{flex:1;min-width:0;height:32px;border-radius:8px;border:1px solid var(--ln);background:var(--pn2);color:var(--fg);padding:0 10px;font:550 12.5px system-ui;outline:0;-webkit-user-select:text;user-select:text}
.ap .hs button{flex:none;height:32px;padding:0 12px;border-radius:8px;background:var(--ac);color:var(--acf);font-size:12px;font-weight:750;display:flex;align-items:center;gap:6px}
.ap .ls{flex:1;min-height:0;overflow-y:auto;padding:0 10px 10px}
.ap h6{margin:10px 2px 6px;font-size:10px;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);font-weight:800}
.ap .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:6px}
.ap .tile{aspect-ratio:1/.96;padding:6px 4px}
.ap .tile small{font-size:9px;color:var(--mut);font-weight:550;line-height:1.1;text-align:center}
.ap .pr{display:flex;align-items:center;gap:6px;padding:5px 2px;font-size:12px;font-weight:650}
.ap .pr+.pr{border-top:1px solid var(--ln)}
.ap .pr .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ap .pr small{color:var(--mut);font-weight:550;flex:none}
.ap .pr button{padding:4px 9px;border-radius:7px;background:var(--pn3);font-size:10.5px;font-weight:700;flex:none}
.ap .pr button:active{background:var(--trk)}.ap .pr button.on{background:var(--ac);color:var(--acf)}.ap .pr button.dg{color:var(--dng)}`);
let U={},q='',sig='';
const BASICS=['tree','rock','crate','fire','lamp','zombie','worker'];
const ICONS={tree:'🌲',rock:'🪨',crate:'📦',fire:'🔥',lamp:'💡',zombie:'🧟',worker:'👷',wall_stone:'🧱',wall_wood:'🪵',wall_metal:'🔩',tower_stone:'🏰',tower_wood:'🗼'};
function tile(t,label,icon){return h('button',{class:'tile','data-t':t,onclick:()=>{tool=t;msg('Placing '+label+' — tap the world');if(innerWidth<820||innerHeight<=520)EDSH.min()}},h('em',{},icon||'◆'),h('span',{},label))}
function draw(){const s=q+'|'+Object.keys(assets).join()+'|'+Object.keys(prefabs).join()+'|'+Object.keys(DEFS).join()+'|'+tool;if(s===sig)return;sig=s;
 const L=U.ls,k=q.toLowerCase();
 const objs=[...new Set([...BASICS.filter(t=>!DEFS[t]),...Object.keys(DEFS)])].filter(t=>!k||t.toLowerCase().includes(k));
 const models=Object.keys(assets).filter(n=>!k||n.toLowerCase().includes(k));
 const pfs=Object.keys(prefabs).filter(n=>!k||n.toLowerCase().includes(k));
 L.replaceChildren();
 L.append(h('h6',{},'Objects · tap, then tap the world'));
 if(objs.length)L.append(h('div',{class:'grid'},...objs.map(t=>tile(t,(DEFS[t]&&DEFS[t].name)||t[0].toUpperCase()+t.slice(1),ICONS[t]||'◆'))));
 L.append(h('h6',{},'Models · imported GLB + built-in characters'));
 if(models.length)L.append(h('div',{class:'grid'},...models.map(n=>{const a=assets[n];
   return h('button',{class:'tile','data-t':'asset',onclick:()=>{$('asel').value=n;tool='asset';msg('Placing model '+n+' — tap the world')}},
    h('em',{},'🧍'),h('span',{},n.replace('a:','')),h('small',{},a.clips?a.clips+' clips':'model'))})));
 else L.append(h('div',{class:'edempty',style:'min-height:60px'},'No models yet — import a GLB below.'));
 L.append(h('h6',{},'Prefabs & compositions'));
 if(pfs.length){for(const n of pfs){const p=prefabs[n],kids=p.kids?p.kids.length:0;
   L.append(h('div',{class:'pr'},h('span',{class:'nm'},'⭐ '+n),h('small',{},kids?kids+' parts':p.type.replace('a:','')),
    h('button',{onclick:()=>{$('psel').value=n;tool='prefab';msg('Placing prefab '+n+' — tap the world')}},'Place'),
    h('button',{class:'dg',onclick:e=>{if(!confirm('Delete prefab "'+n+'"?'))return;delete prefabs[n];const ps=$('psel');[...ps.options].forEach(o=>{if(o.value===n)ps.remove(ps.selectedIndex)});sig='';draw()}},'✕')))}}
 else L.append(h('div',{class:'edempty',style:'min-height:60px'},'No prefabs yet — select a composed object and save it from the Compose panel (or the ★ rail button).'))}
EDSH.register({id:'assets',title:'Assets',dock:'left',order:15,open:false,icon:'<rect x="3.5" y="6" width="17" height="14" rx="2"/><path d="M3.5 10h17M8 6V4.5A1.5 1.5 0 019.5 3h5A1.5 1.5 0 0116 4.5V6"/>',
 build(el){U.ls=h('div',{class:'ls'});
  const inp=h('input',{placeholder:'Search assets…',oninput:e=>{q=e.target.value;sig='';draw()}});
  const imp=h('button',{onclick:()=>$('file').click()},h('span',{},'⬆ Import GLB'));
  el.append(h('div',{class:'ap'},h('div',{class:'hs'},inp,imp),U.ls));draw()},
 show(){sig='';draw()},tick(){draw()}});
})();
