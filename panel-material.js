// PANEL: MATERIAL — edit the look of the selected object, per part (slot) or all parts at once: live preview ball, presets (+ your own), colour, roughness/metalness/opacity, emission,
// 5 texture channels (image upload or procedural pattern) with tiling/offset/rotation, double-sided/flat/wireframe/shadows, copy/paste/reset.  All logic is in world-materials.js; this file is only UI.
// provides: (registers panel 'material' in EDSH), matPanelSlot(i) | needs: EDSH, sel, matSlots/matGet/matSet/matReset/matBlink/MAT_PRESETS/MAT_PATTERNS/matUser/matShade/matMix
(function(){if(PLAY_ONLY)return;const h=EDSH.h;
EDSH.css(`.mp .top{display:flex;gap:12px;align-items:center;margin-bottom:10px}.mp .top canvas{width:76px;height:76px;flex:none;border-radius:50%;background:var(--pn2)}
.mp .top b{display:block;font-size:15px;font-weight:750}.mp .top small{color:var(--mut);font-size:11.5px}
.mp .chs{display:flex;gap:5px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.mp .chs::-webkit-scrollbar{display:none}
.mp .ch{display:flex;align-items:center;gap:6px;flex:none;padding:7px 11px;border-radius:11px;background:var(--pn2);font-size:12px;font-weight:650;color:var(--mut);max-width:150px;white-space:nowrap}.mp .ch span{overflow:hidden;text-overflow:ellipsis}
.mp .ch i{width:13px;height:13px;border-radius:50%;border:1.5px solid rgba(255,255,255,.35);flex:none}.mp .ch.on{background:var(--ac);color:var(--acf)}
.mp h6{margin:6px 0 6px;font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--mut);font-weight:750}
.mp .prs{display:flex;gap:6px;overflow-x:auto;padding:0 0 10px;scrollbar-width:none}.mp .prs::-webkit-scrollbar{display:none}
.mp .pc{display:flex;flex-direction:column;align-items:center;gap:4px;flex:none;width:58px;font-size:10.5px;font-weight:650;color:var(--mut)}.mp .pc canvas{width:50px;height:50px;border-radius:50%;background:var(--pn2)}.mp .pc:active canvas{transform:scale(.92)}
.mp .cr{display:flex;align-items:center;gap:8px}.mp .cr code{font:600 11.5px ui-monospace,monospace;color:var(--mut)}
.mp .tr{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--ln)}.mp .tr:first-of-type{border-top:0}.mp .tth{width:42px;height:42px;border-radius:10px;background:var(--pn2);flex:none}
.mp .tl{flex:1;min-width:0}.mp .tl b{display:block;font-size:12.5px}.mp .tl small{color:var(--mut);font-size:11px}
.mp .ta{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}.mp .ta button,.mp .ta select{height:28px;padding:0 9px;border-radius:8px;background:var(--pn2);font-size:11.5px;font-weight:650;border:0;color:var(--fg)}
.mp .ta select{padding:0 22px 0 8px;width:auto;background-position:right 7px center;background-size:9px}.mp .ta input[type=color]{width:28px;height:28px}.mp .ta .x{color:var(--dng)}
.mp .uv{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin:8px 0 4px}.mp .uv label{display:block;font-size:10px;color:var(--mut);font-weight:700;text-align:center}
.mp .uv input{width:100%;min-width:0;height:32px;margin-top:3px;text-align:center;border-radius:8px;border:1px solid var(--ln);background:var(--pn2);color:var(--fg);font:600 12.5px system-ui;outline:0;-moz-appearance:textfield}
.mp .uv input::-webkit-outer-spin-button,.mp .uv input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.mp .acts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:12px}.mp .acts button{height:38px;border-radius:11px;background:var(--pn2);font-size:12.5px;font-weight:700}.mp .acts button:active{background:var(--trk)}.mp .acts .dg{color:var(--dng)}`);
const LB={map:'Albedo',normalMap:'Normal',roughnessMap:'Roughness',metalnessMap:'Metalness',emissiveMap:'Emission'},STX={none:'none',orig:'from model',pat:'pattern',img:'image'};
let o=null,cur=0,pend=null,clip=null,csig='',U={},syn=[];
const n3=x=>(+x).toFixed(2),cap=s=>s[0].toUpperCase()+s.slice(1);
// ---------- 2D preview ball (shaded from the material numbers: no extra WebGL context) ----------
function ball(cv,v){const s=cv.width,g=cv.getContext('2d'),R=s/2-2,m=v.m||0,r=v.r===undefined?.6:v.r,c=v.c||'#cccccc',op=v.op===undefined?1:v.op;g.clearRect(0,0,s,s);g.save();g.beginPath();g.arc(s/2,s/2,R,0,7);g.clip();
 if(op<.99){const n=s/8;for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=(x+y)%2?'#8a8f98':'#555a62';g.fillRect(x*n,y*n,n,n)}}
 const gr=g.createRadialGradient(s*.36,s*.3,R*.05,s/2,s/2,R*1.05);gr.addColorStop(0,matShade(c,.45-m*.25));gr.addColorStop(.55,matShade(c,-m*.7));gr.addColorStop(1,matShade(c,-.68));g.globalAlpha=Math.max(.3,op);g.fillStyle=gr;g.fillRect(0,0,s,s);g.globalAlpha=1;
 if(m>.05){const e=g.createLinearGradient(0,0,0,s);e.addColorStop(0,matMix('#e6f0ff',c,.3));e.addColorStop(.48,matMix('#ffffff',c,.45));e.addColorStop(.5,'#18181a');e.addColorStop(1,matMix('#7a6a58',c,.5));g.globalAlpha=m*(1-r*.55)*.85;g.fillStyle=e;g.fillRect(0,0,s,s);g.globalAlpha=1}
 if(r<.95){const k=R*(.1+r*.6),sg=g.createRadialGradient(s*.34,s*.28,0,s*.34,s*.28,k);sg.addColorStop(0,'rgba(255,255,255,'+(.95*(1-r*.75))+')');sg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sg;g.fillRect(0,0,s,s)}
 if(v.e&&v.ei>0&&v.e!=='#000000'){g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(.85,v.ei*.28);g.fillStyle=v.e;g.fillRect(0,0,s,s);g.globalCompositeOperation='source-over';g.globalAlpha=1}
 g.restore();g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1.5;g.beginPath();g.arc(s/2,s/2,R,0,7);g.stroke()}
// ---------- editing ----------
const idx=()=>cur==='all'?0:cur,vals=()=>o?matGet(o,Math.min(idx(),matSlots(o).length-1)):null;
function set(p){if(!o)return;matSet(o,cur,p);refresh();if(window.HIST)HIST.debounce('material')}
function snapPatch(v){const p={c:v.c,op:v.op,ds:v.ds,fs:v.fs,ws:v.ws,ns:v.ns,uv:v.uv.slice(),tx:{}};if(v.r!==undefined)p.r=v.r;if(v.m!==undefined)p.m=v.m;if(v.e!==null){p.e=v.e;p.ei=v.ei}
 for(const k in v.tx){const t=v.tx[k];if(t==='none')p.tx[k]=null;else if(t==='pat'||t==='img')p.tx[k]=Object.assign({},v.spec[k])}return p}
const BASE=()=>({e:'#000000',ei:1,op:1,ds:0,fs:0,ws:0,r:.5,m:0,ns:1});
function applyPreset(x){const p=Object.assign(BASE(),x.p);if(!x.keepc&&!x.user)p.tx=Object.assign({map:null,normalMap:null,roughnessMap:null,metalnessMap:null,emissiveMap:null},x.p.tx||{});if(x.keepc)delete p.c;if(x.user)delete p.uv;set(p)}
// ---------- control factories (each registers a sync fn that refreshes it from the live material) ----------
function range(lbl,key,mn,mx,st,fmt){const val=h('b',{}),inp=h('input',{type:'range',min:mn,max:mx,step:st}),upd=()=>{inp.style.setProperty('--p',((inp.value-mn)/(mx-mn)*100)+'%');val.textContent=fmt(+inp.value)};
 inp.oninput=()=>{upd();set({[key]:+inp.value})};const f=h('div',{class:'f'},h('div',{class:'l'},h('span',{},lbl),val),inp);
 syn.push(v=>{const x=v[key];f.style.display=x===undefined?'none':'';if(x!==undefined&&document.activeElement!==inp){inp.value=x;upd()}});return f}
function color(lbl,key){const inp=h('input',{type:'color'}),hex=h('code',{});inp.oninput=()=>{hex.textContent=inp.value;set({[key]:inp.value})};const r=h('div',{class:'sw'},h('span',{},lbl),h('span',{class:'cr'},hex,inp));
 syn.push(v=>{const x=v[key];r.style.display=x==null?'none':'';if(x!=null){if(document.activeElement!==inp)inp.value=x;hex.textContent=x}});return r}
function tog(lbl,key){const inp=h('input',{type:'checkbox',onchange:()=>set({[key]:inp.checked?1:0})});syn.push(v=>{inp.checked=!!v[key]});return h('label',{class:'sw'},h('span',{},lbl),inp)}
function texRow(k){const th=h('canvas',{class:'tth',width:84,height:84}),st=h('small',{}),c1=h('input',{type:'color',title:'Pattern colour 1'}),c2=h('input',{type:'color',title:'Pattern colour 2'}),
 pt=h('select',{onchange:()=>{const g=pt.value;pt.value='';if(!g)return;const d=k==='normalMap'?['#ffffff','#000000']:k==='map'?['#ffffff','#7d7d7d']:['#ffffff','#555555'];set({tx:{[k]:{g,c1:d[0],c2:d[1]}}})}},h('option',{value:''},'Pattern…'),...Object.keys(MAT_PATTERNS).map(n=>h('option',{value:n},cap(n)))),
 pc=()=>{const sp=(o&&matGet(o,idx()).spec[k])||{};if(sp.g)set({tx:{[k]:{g:sp.g,c1:c1.value,c2:c2.value}}})};c1.onchange=pc;c2.onchange=pc;
 const rw=h('div',{class:'tr'},th,h('div',{class:'tl'},h('b',{},LB[k]),st,h('div',{class:'ta'},h('button',{onclick:()=>{pend=k;U.file.click()}},'Image'),pt,c1,c2,h('button',{class:'x',onclick:()=>set({tx:{[k]:null}})},'✕'))));
 syn.push(v=>{const s=v.tx[k];rw.style.display=s===undefined?'none':'';if(s===undefined)return;st.textContent=STX[s];const sp=v.spec[k]||{},pat=s==='pat';c1.style.display=c2.style.display=pat?'':'none';if(pat){c1.value=sp.c1;c2.value=sp.c2}
  const g=th.getContext('2d'),t=v.tex(k);g.clearRect(0,0,84,84);if(t&&t.image){try{g.drawImage(t.image,0,0,84,84)}catch(e){}}else{g.fillStyle='rgba(128,128,128,.25)';for(let i=-84;i<84;i+=14){g.beginPath();g.moveTo(i,84);g.lineTo(i+84,0);g.lineTo(i+90,0);g.lineTo(i+6,84);g.fill()}}});return rw}
function uvRow(){const L=['Tile X','Tile Y','Off X','Off Y','Rot °'],I=L.map((t,i)=>h('input',{type:'number',step:i<2?.25:i<4?.05:5,oninput:()=>{const u=I.map(x=>parseFloat(x.value));if(u.every(isFinite)&&u[0]>0&&u[1]>0)set({uv:u})}}));
 syn.push(v=>I.forEach((x,i)=>{if(document.activeElement!==x)x.value=+(+v.uv[i]).toFixed(3)}));return h('div',{class:'uv'},...L.map((t,i)=>h('div',{},h('label',{},t),I[i])))}
// ---------- slot chips + presets ----------
function chips(){if(!o)return;const ss=matSlots(o),sg=ss.map((s,i)=>s.name+matGet(o,i).c).join('|')+'#'+cur;if(sg===csig)return;csig=sg;
 U.chs.replaceChildren(h('button',{class:'ch'+(cur==='all'?' on':''),onclick:()=>pick('all')},h('span',{},'All parts')),...ss.map((s,i)=>h('button',{class:'ch'+(cur===i?' on':''),onclick:()=>pick(i)},h('i',{style:'background:'+matGet(o,i).c}),h('span',{},s.name))))}
function pick(i){cur=i;csig='';matBlink(o,i);chips();refresh()}
window.matPanelSlot=i=>{cur=i;csig='';if(o){chips();refresh()}};
function presets(){const all=[...MAT_PRESETS,...matUser.map(x=>({n:x.n,p:x.p,user:1}))];
 U.prs.replaceChildren(...all.map(x=>{const cv=h('canvas',{width:100,height:100});ball(cv,Object.assign({c:'#c9ced6',r:.5,m:0,op:1,e:'#000000',ei:0},x.p));return h('button',{class:'pc',title:x.n,onclick:()=>applyPreset(x)},cv,h('span',{},x.n))}))}
function refresh(){if(!U.main)return;if(!o){U.empty.style.display='grid';U.main.style.display='none';return}const n=matSlots(o).length;U.empty.style.display=n?'none':'grid';U.main.style.display=n?'block':'none';if(!n)return;if(cur!=='all'&&cur>=n)cur=0;chips();
 const v=vals();syn.forEach(f=>f(v));ball(U.ball,v);U.nm.textContent=cur==='all'?'All parts':v.name;U.sub.textContent=(o.comps.name||o.type.replace('a:',''))+' · '+n+' part'+(n>1?'s':'')+(o.comps.mats&&o.comps.mats[idx()]?' · edited':'')}
function readImg(f,k){const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,1024/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.max(1,im.width*s|0);cv.height=Math.max(1,im.height*s|0);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);set({tx:{[k]:{u:cv.toDataURL(k==='normalMap'?'image/png':'image/jpeg',.88)}}})};im.src=fr.result};fr.readAsDataURL(f)}
const acc=(t,op,...k)=>h('details',{class:'acc',open:op||null},h('summary',{},t),h('div',{},...k));
EDSH.register({id:'material',title:'Material',dock:'right',order:20,icon:'<path d="M12 3a9 9 0 100 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 004-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
 build(el){syn=[];U.file=h('input',{type:'file',accept:'image/*',hidden:true,onchange:e=>{const f=e.target.files[0];e.target.value='';if(f&&pend){const k=pend;pend=null;readImg(f,k)}}});
  U.ball=h('canvas',{width:152,height:152});U.nm=h('b',{});U.sub=h('small',{});U.chs=h('div',{class:'chs'});U.prs=h('div',{class:'prs'});
  U.empty=h('div',{class:'edempty'},'This object has no editable material.',h('br'),'Select a model, tree, rock, crate, unit…');
  const act=(t,f,c)=>h('button',{class:c||'',onclick:f},t);
  U.main=h('div',{},h('div',{class:'top'},U.ball,h('div',{},U.nm,U.sub)),U.chs,h('h6',{},'Presets'),U.prs,
   acc('Surface',1,color('Colour','c'),range('Roughness','r',0,1,.01,n3),range('Metalness','m',0,1,.01,n3),range('Opacity','op',0,1,.01,x=>Math.round(x*100)+'%')),
   acc('Emission',0,color('Glow colour','e'),range('Strength','ei',0,5,.05,n3)),
   acc('Textures',0,...Object.keys(LB).map(texRow),uvRow(),range('Normal strength','ns',0,3,.05,n3)),
   acc('Advanced',0,tog('Double-sided','ds'),tog('Flat shading','fs'),tog('Wireframe','ws'),tog('Cast shadow','cs'),tog('Receive shadow','rs')),
   h('div',{class:'acts'},act('Copy',()=>{if(o)clip=snapPatch(vals())}),act('Paste',()=>{if(clip)set(clip)}),act('Apply to all parts',()=>{if(o)matSet(o,'all',snapPatch(vals()));refresh()}),
    act('Save preset',()=>{if(!o)return;const n=(prompt('Preset name','My material')||'').trim();if(n){matUser.push({n,p:snapPatch(vals())});presets()}}),act('Reset',()=>{if(o){matReset(o,cur);csig='';histMark('material reset');refresh()}},'dg'),act('Clear presets',()=>{if(matUser.length&&confirm('Delete all your saved presets?')){matUser.length=0;presets()}})));
  el.append(h('div',{class:'mp'},U.empty,U.main,U.file));presets();o=sel;refresh()},
 select(ob){o=ob;cur=0;csig='';if(U.main){presets();refresh()}},show(){o=sel;if(U.main){presets();refresh()}},tick(ob){if(ob!==o){o=ob;cur=0;csig=''}if(o)refresh()}});
})();
