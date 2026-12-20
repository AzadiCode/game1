// PANEL: COMPOSE (R28) — the universal composition workspace. Sockets (named attachment points, edited with the main gizmo), attachments (attach any object to any object),
// per-child socket assignment + "Adjust fit", saving the whole composition as a reusable prefab. Data lives in o.comps (world-compose.js). | needs: EDSH, COMPOSE, sel, select, tool, prefabs, $
(function(){if(PLAY_ONLY)return;const h=EDSH.h;
EDSH.css(`.cp{display:flex;flex-direction:column;gap:10px}
.cp .sec{border:1px solid var(--ln);border-radius:10px;background:var(--pn2);padding:9px 10px}
.cp .st2{font-size:10px;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);font-weight:800;margin-bottom:7px;display:flex;justify-content:space-between;align-items:center}
.cp .st2 button{font-size:10px;letter-spacing:.05em;padding:4px 8px;border-radius:7px;background:var(--pn3);color:var(--fg);font-weight:750;text-transform:none}
.cp .st2 button:active{background:var(--trk)}
.cp .rw{display:flex;align-items:center;gap:6px;padding:5px 2px;font-size:12px;font-weight:600}
.cp .rw+.rw{border-top:1px solid var(--ln)}
.cp .rw .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cp .rw small{color:var(--mut);font-weight:550;flex:none}
.cp .rw button{padding:4px 8px;border-radius:7px;background:var(--pn3);font-size:10.5px;font-weight:700;flex:none}
.cp .rw button:active{background:var(--trk)}.cp .rw button.dg{color:var(--dng)}.cp .rw button.on{background:var(--ac);color:var(--acf)}
.cp .rw select{width:104px;height:26px;padding:2px 20px 2px 6px;font-size:11px;border-radius:7px;flex:none}
.cp .hint{font-size:11px;color:var(--mut);line-height:1.5;margin-top:6px}
.cp .ban{display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:10px;background:var(--pn3);border:1px solid var(--ac);font-size:12px;font-weight:650}
.cp .ban b{color:var(--ac)}.cp .ban button{margin-left:auto;padding:5px 10px;border-radius:8px;background:var(--ac);color:var(--acf);font-weight:750;font-size:11.5px}
.cp .big{width:100%;padding:9px 0;border-radius:9px;background:var(--ac);color:var(--acf);font-weight:800;font-size:12.5px;text-align:center}
.cp .big:active{transform:scale(.98)}`);
let U={},sig='';
const label=COMPOSE.label;
function row(nm,sub,btns){return h('div',{class:'rw'},h('span',{class:'nm'},nm),sub?h('small',{},sub):null,...btns)}
const btn=(txt,cls,fn)=>h('button',{class:cls||'',onclick:fn},txt);
function sockEditBanner(){return h('div',{class:'ban'},h('span',{},h('b',{},'Socket mode'),' — drag the arrows to move the point, rings to rotate'),btn('Done','',()=>{COMPOSE.closeSockEdit();sig=''}))}
function fitBanner(){return h('div',{class:'ban'},h('span',{},h('b',{},'Adjust fit'),' — move / rotate / scale the offset on its parent'),btn('Done','',()=>{COMPOSE.closeKidFit();sig=''}))}
function draw(){if(!U.fp)return;
 const o=sel;
 const s=o?o.id+'|'+(o.comps.sockets||[]).map(k=>k.name).join()+'|'+COMPOSE.kidsOf(o).length+'|'+(o.comps.parent?'p':'')+'|'+(window.gzObj?'g':''):'-';
 if(s===sig)return;sig=s;U.fp.replaceChildren();
 if(!o){U.fp.append(h('div',{class:'edempty'},'Nothing selected.',h('br'),'Select an object, then:',h('br'),'1 · add sockets (attachment points)',h('br'),'2 · attach other objects to them',h('br'),'3 · save the composition as a prefab'));return}
 if(window.gzObj&&window.gzObj.gzSock)U.fp.append(sockEditBanner());
 else if(window.gzObj&&window.gzObj.gzKid)U.fp.append(fitBanner());
 if(o.comps.parent){   // the selection IS an attachment: parent info + adjust + detach
  const par=COMPOSE.parentOf(o);
  const sec=h('div',{class:'sec'},h('div',{class:'st2'},'Attached to'),
   row(par?label(par):'missing parent',o.comps.parent.socket||'free offset',[
    btn('Select','',()=>{if(par)select(par);sig=''}),
    btn('Adjust fit','',()=>{COMPOSE.startKidFit(o);sig=''}),
    btn('Detach','dg',()=>{COMPOSE.detach(o);histMark('detach');sig=''})]));
  U.fp.append(sec,h('div',{class:'hint'},'The offset is stored on this object. Moving the parent moves it along; Detach leaves both objects independent.'));
  return}
 const sk=o.comps.sockets||[];
 // sockets section
 const sockSec=h('div',{class:'sec'},h('div',{class:'st2'},'Sockets · attachment points',
  btn('+ Add','',()=>{COMPOSE.addSocket(o);COMPOSE.startSockEdit(o,(o.comps.sockets||[]).length-1);histMark('add socket');sig=''})));
 if(!sk.length)sockSec.append(h('div',{class:'hint'},'No sockets yet — a socket is a named point (right hand, back, wheel mount…). Other objects attach to it and follow the parent.'));
 sk.forEach((k,i)=>{
  sockSec.append(row(k.name,'['+(+k.pos[0]).toFixed(1)+', '+(+k.pos[1]).toFixed(1)+', '+(+k.pos[2]).toFixed(1)+']',[
   btn('Edit',window.gzObj&&window.gzObj.gzSock&&window.gzObj.gzSock.si===i?'on':'',()=>{COMPOSE.startSockEdit(o,i);sig=''}),
   btn('Rename','',()=>{const nm=prompt('Socket name',k.name);if(nm&&nm.trim()){COMPOSE.renameSocket(o,i,nm.trim());histMark('rename socket');sig=''}}),
   btn('✕','dg',()=>{COMPOSE.delSocket(o,i);histMark('remove socket');sig=''})]))});
 U.fp.append(sockSec);
 // attachments section
 const kids=COMPOSE.kidsOf(o);
 const kidSec=h('div',{class:'sec'},h('div',{class:'st2'},'Attachments · '+kids.length,
  btn('+ Attach object…','',()=>{tool='attach';COMPOSE.pending=o;msg('Tap the object to attach → '+(sk.length?'it will land on socket "'+sk[0].name+'" (change the socket below)':'free offset — adjust with the gizmo'));sig=''})));
 if(!kids.length)kidSec.append(h('div',{class:'hint'},'No attachments. Place a second object (a weapon, a backpack, a wheel…), then “Attach object…” and tap it.'));
 kids.forEach(k=>{
  const skSel=h('select',{onchange:e=>{COMPOSE.attachAtSocket(o,k,e.target.value);histMark('attach to socket');sig=''}},
   h('option',{value:''},'free offset'),
   ...sk.map(s2=>h('option',{value:s2.name,selected:k.comps.parent.socket===s2.name},s2.name)));
  kidSec.append(row(label(k),k.type.replace('a:',''),[
   skSel,
   btn('Select','',()=>{select(k);sig=''}),
   btn('Fit','',()=>{COMPOSE.startKidFit(k);select(k);sig=''}),
   btn('Detach','dg',()=>{COMPOSE.detach(k);histMark('detach');sig=''})]))});
 U.fp.append(kidSec);
 // save composition
 const saveSec=h('div',{class:'sec'},h('div',{class:'st2'},'Composition prefab'),
  h('button',{class:'big',onclick:()=>{const nm=prompt('Prefab name','Composition '+(Object.keys(prefabs).length+1));if(!nm)return;
   prefabs[nm.trim()]=COMPOSE.serializeTree(o);
   const p=$('psel');if(![...p.options].some(x=>x.value===nm.trim()))p.add(new Option(nm.trim()+' · composition',nm.trim()));p.value=nm.trim();
   msg('Saved composition "'+nm.trim()+'" — place it from the Assets panel');histMark('save composition')}},'Save composition as prefab'),
  h('div',{class:'hint'},'Keeps the hierarchy, local transforms, sockets, capabilities, tags and materials. Place copies from the Assets panel — each copy is an independent instance.'));
 U.fp.append(saveSec);
 U.fp.append(h('div',{class:'hint'},'Composition workflow: select parent → add sockets → edit each socket with the gizmo (arrows = move, rings = rotate) → Attach object… and tap the child → pick its socket or adjust the fit → Save as prefab.'));
}
EDSH.register({id:'compose',title:'Compose',dock:'right',order:12,open:false,icon:'<circle cx="6" cy="6" r="2.6"/><circle cx="18" cy="8" r="2.6"/><circle cx="12" cy="18" r="2.6"/><path d="M8 7.4l7.4 .2M7 8.4L11 15.6M16.6 10l-3.4 6"/>',
 build(el){U.fp=h('div',{class:'cp'});el.append(U.fp);draw()},
 show(){sig='';draw()},select(){sig='';draw()},tick(o){if(window.gzObj)sig='';draw()}});
})();
