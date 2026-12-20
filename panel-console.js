// PANEL: CONSOLE (R28) — diagnostics: engine messages, errors/warnings, flow logs, FPS + render stats. Editor-only.
// provides: CONSOLE_LOG(kind,text) (global, safe to call from anywhere incl. index.html onerror) | needs: EDSH, R, objs, playing
(function(){if(PLAY_ONLY){window.CONSOLE_LOG=()=>{};return}
const h=EDSH.h;const LOGS=[];let U={},lastMsg='',lastKind='info',fr=0,fps=0;
window.CONSOLE_LOG=(kind,text)=>{LOGS.push({t:new Date(),kind:kind||'info',text:String(text).slice(0,300)});if(LOGS.length>220)LOGS.splice(0,LOGS.length-220);
 if(U.ls&&U.fp&&EDSH.isOpen('console')){U.dirty=true}};
(()=>{const c=()=>{fr++;requestAnimationFrame(c)};requestAnimationFrame(c)})();
try{const ce=console.error.bind(console),cw=console.warn.bind(console);
 console.error=(...a)=>{window.CONSOLE_LOG('error',a.map(x=>x&&x.message?x.message:String(x)).join(' '));ce(...a)};
 console.warn=(...a)=>{window.CONSOLE_LOG('warn',a.map(x=>x&&x.message?x.message:String(x)).join(' '));cw(...a)}}catch(e){}
EDSH.register({id:'console',title:'Console',dock:'bottom',order:30,open:false,icon:'<path d="M4 5h16v14H4z"/><path d="M7.5 9l3 3-3 3M12.5 15H17"/>',
 build(el){U.ls=h('div',{class:'lgs'});U.dirty=true;let f='all';
  const bar=h('div',{class:'cbar'},
   h('span',{class:'stat',id:'cfps'},'—'),
   h('span',{class:'stat',id:'cobj'},'—'),
   h('button',{class:'fb',onclick:()=>{f=f==='all'?'warn':'all';draw()}},'Errors'),
   h('button',{class:'fb',onclick:()=>{LOGS.length=0;draw()}},'Clear'));
  el.append(h('div',{class:'con'},bar,U.ls));
  EDSH.css(`.con{display:flex;flex-direction:column;height:100%;margin:-10px -12px -14px}
.con .cbar{display:flex;gap:6px;align-items:center;padding:7px 10px;border-bottom:1px solid var(--ln);flex:none}
.con .stat{font:600 11px ui-monospace,monospace;color:var(--mut);background:var(--pn2);padding:4px 9px;border-radius:7px;white-space:nowrap}
.con .lgs{flex:1;overflow-y:auto;font:500 11.5px ui-monospace,monospace;padding:6px 10px}
.con .lg{display:flex;gap:8px;padding:2.5px 0;border-bottom:1px solid rgba(255,255,255,.03)}
.con .lg .tm{color:var(--mut);flex:none}
.con .lg .kb{flex:none;width:44px;font-weight:700;text-align:center;border-radius:5px;font-size:10px;padding:1px 0}
.con .lg .kb.info{background:var(--pn2);color:var(--mut)}.con .lg .kb.warn{background:#3a2f14;color:#e8b34d}.con .lg .kb.error{background:#3a1a1a;color:var(--dng)}
.con .lg .tx{white-space:pre-wrap;word-break:break-word;color:var(--fg)}`);
  const stat=(id,v)=>{const e=el.querySelector(id);if(e)e.textContent=v};
  function draw(){U.ls.replaceChildren(...LOGS.filter(l=>f==='all'||l.kind!=='info').slice(-160).map(l=>
   h('div',{class:'lg'},h('span',{class:'tm'},(''+l.t.getHours()).padStart(2,'0')+':'+(''+l.t.getMinutes()).padStart(2,'0')+':'+(''+l.t.getSeconds()).padStart(2,'0')),
    h('span',{class:'kb '+l.kind},l.kind),h('span',{class:'tx'},l.text))))}
  U.draw=draw;U.setF=v=>{f=v}},
 show(){U.dirty=true;if(U.draw)U.draw()},
 tick(){fps=Math.round(fr*6.25);fr=0;
  const a=$('cfps'),b=$('cobj');
  if(a)a.textContent=fps+' fps';if(b)b.textContent=objs.length+' objects · '+(playing?'PLAY':'editor');
  const m=$('msg');if(m&&m.textContent!==lastMsg){lastMsg=m.textContent;if(lastMsg&&lastMsg!=='Loading…'){LOGS.push({t:new Date(),kind:'info',text:lastMsg});if(LOGS.length>220)LOGS.splice(0,LOGS.length-220);U.dirty=true}}
  if(U.dirty){U.dirty=false;U.draw()}}});
})();
