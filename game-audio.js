// GAME AUDIO (R39): procedural WebAudio SFX + user files. API: SFX.play(event,{x,z,type}), SFX.preset(id,params), SFX.event(id,label,presetId).
// Lookup order: cfg[event@objectType] -> cfg[event] -> event default. Config is stored in localStorage and can be exported/imported.
window.SFX=(()=>{
// preset: w wave, f start Hz, e end Hz, d seconds, n noise 0..1, c noise lowpass Hz, g gain
const P={rifle:{w:'square',f:220,e:60,d:.16,n:.85,c:3200,g:.5},ak:{w:'sawtooth',f:180,e:55,d:.11,n:.9,c:2600,g:.55},pistol:{w:'square',f:420,e:110,d:.12,n:.7,c:4800,g:.45},shotgun:{w:'sawtooth',f:130,e:35,d:.32,n:.95,c:1800,g:.75},mg:{w:'square',f:140,e:45,d:.13,n:.85,c:2000,g:.65},sniper:{w:'square',f:600,e:50,d:.45,n:.75,c:5500,g:.65},cannon:{w:'sine',f:110,e:25,d:.8,n:.6,c:700,g:1},explosion:{w:'sine',f:80,e:20,d:1.2,n:.9,c:900,g:1},laser:{w:'sawtooth',f:1400,e:200,d:.18,n:0,c:8000,g:.3},zdie:{w:'sawtooth',f:170,e:40,d:.6,n:.3,c:900,g:.55},growl:{w:'sawtooth',f:90,e:65,d:.7,n:.35,c:500,g:.35},scream:{w:'triangle',f:520,e:180,d:.5,n:.15,c:2500,g:.5},thud:{w:'sine',f:160,e:50,d:.1,n:.5,c:900,g:.4},build:{w:'triangle',f:240,e:420,d:.2,n:.25,c:2000,g:.4},crash:{w:'square',f:100,e:30,d:.7,n:.9,c:1400,g:.7},none:{g:0}};
const EV={'shot.std':['شلیک تفنگ ساده','rifle'],'shot.ak':['شلیک کلاش','ak'],'shot.colt':['شلیک کلت','pistol'],'shot.mg':['مسلسل برجک','mg'],'shot.turret':['شلیک توپ/تیرانداز خودکار','cannon'],explosion:['انفجار','explosion'],hit:['برخورد گلوله','thud'],'zombie.die':['مرگ زامبی','zdie'],'zombie.idle':['غرش زامبی','growl'],'survivor.die':['مرگ سرباز','scream'],build:['ساخت سازه','build'],destroy:['خراب شدن سازه','crash']};
const KEY='sfx_v1';let cfg={map:{},vol:.8,custom:{}};try{Object.assign(cfg,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
let ac,out,noiseBuf,voices=0;const bufs={},last={};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg));return true}catch(e){return false}};
function ctx(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A();out=ac.createDynamicsCompressor();out.connect(ac.destination);noiseBuf=ac.createBuffer(1,ac.sampleRate*1.5,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state==='suspended')ac.resume();return ac}
addEventListener('pointerdown',ctx,{capture:true});
const setting=(ev,type)=>Object.assign({preset:(EV[ev]||[0,'thud'])[1],vol:1,pitch:1},cfg.map[ev],type&&cfg.map[ev+'@'+type]);
function play(ev,o){o=o||{};const a=ctx();if(!a||a.state!=='running')return;const s=setting(ev,o.type),now=a.currentTime;if(voices>22||now-(last[ev]||0)<.045)return;
 let v=cfg.vol*s.vol;const L=typeof player!=='undefined'&&player;if(L&&o.x!==undefined)v*=1/(1+Math.pow(Math.hypot(o.x-L.x,o.z-L.z)/14,2));if(v<.02)return;last[ev]=now;
 const G=a.createGain();G.connect(out);const rate=s.pitch*(.93+Math.random()*.14);
 const go=(node,dur)=>{voices++;node.onended=()=>voices--;node.start(now);node.stop(now+dur)};
 if(s.file){const b=bufs[s.file];if(b){const src=a.createBufferSource();src.buffer=b;src.playbackRate.value=rate;src.connect(G);G.gain.value=v;go(src,Math.min(6,b.duration/rate))}else if(b===undefined){bufs[s.file]=null;fetch(s.file).then(r=>r.arrayBuffer()).then(x=>a.decodeAudioData(x)).then(x=>bufs[s.file]=x).catch(()=>{})}return}
 const p=cfg.custom[s.preset]||P[s.preset];if(!p||!p.g)return;const d=p.d/Math.sqrt(s.pitch);G.gain.setValueAtTime(v*p.g*.6,now);G.gain.exponentialRampToValueAtTime(.001,now+d);
 const osc=a.createOscillator(),og=a.createGain();osc.type=p.w;osc.frequency.setValueAtTime(p.f*rate,now);osc.frequency.exponentialRampToValueAtTime(Math.max(10,p.e*rate),now+d);og.gain.value=1-p.n*.7;osc.connect(og);og.connect(G);go(osc,d);
 if(p.n){const src=a.createBufferSource(),lp=a.createBiquadFilter(),ng=a.createGain();src.buffer=noiseBuf;lp.type='lowpass';lp.frequency.value=p.c*rate;ng.gain.value=p.n;src.connect(lp);lp.connect(ng);ng.connect(G);go(src,Math.min(d,1.5))}}
// ---- engine hooks: wrap global functions, so no gameplay code depends on audio
const wrap=(name,fn)=>{const f=window[name];if(typeof f==='function')window[name]=function(...a){return fn(f,a)}};
const who=o=>teamOf(o)==='enemy'?'zombie.die':o.comps.struct?'destroy':o.comps.brain||o===player?'survivor.die':null;
wrap('shoot',(f,a)=>{play((a[6]&&a[6].sfx)||'shot.std',{x:a[0],z:a[2]});return f(...a)});
wrap('destroy',(f,a)=>{const o=a[0];if(playing&&!o.dead){const e=who(o);if(e)play(e,{x:o.x,z:o.z,type:o.type})}return f(...a)});
wrap('bulletHit',(f,a)=>{play('hit',{x:a[0].x,z:a[0].z,type:a[0].type});return f(...a)});
wrap('placeStruct',(f,a)=>{const r=f(...a);if(r)play('build',{x:a[1],z:a[2]});return r});
setInterval(()=>{if(!playing)return;const z=objs.filter(o=>!o.dead&&teamOf(o)==='enemy');if(z.length){const o=z[Math.random()*z.length|0];play('zombie.idle',{x:o.x,z:o.z,type:o.type})}},1700);
// ---- editor panel
const el=(t,css,txt)=>{const e=document.createElement(t);e.style.cssText=css||'';if(txt)e.textContent=txt;return e},ui='font:14px sans-serif;background:#1b1e22;color:#e6e8ea;border:1px solid #343a42;border-radius:10px;padding:8px';
function panel(){const box=el('div','position:fixed;z-index:999;left:8px;right:8px;bottom:60px;max-height:70vh;overflow:auto;display:none;flex-direction:column;gap:8px;direction:rtl;'+ui);
 const row=(label,node)=>{const r=el('label','display:flex;gap:8px;align-items:center;justify-content:space-between',label);r.append(node);box.append(r);return node};
 const sel=()=>el('select','flex:1;max-width:65%;'+ui),opt=(s,v,t)=>s.add(new Option(t,v));
 const range=(min,max,step)=>Object.assign(el('input','flex:1;max-width:65%'),{type:'range',min,max,step});
 const ev=row('رویداد',sel()),tp=row('برای',sel()),pr=row('صدا',sel()),vol=row('بلندی',range(0,2,.05)),pit=row('زیر و بمی',range(.4,2,.05)),master=row('بلندی کل',range(0,1,.05));
 const S=[['f','فرکانس شروع',30,1600,10],['e','فرکانس پایان',20,800,5],['d','طول (ثانیه)',.05,2,.05],['n','مقدار نویز',0,1,.05],['c','روشنی نویز',200,8000,100]].map(([k,t,a,b,c])=>[k,row(t,range(a,b,c))]);
 for(const k in EV)opt(ev,k,EV[k][0]);for(const k in P)opt(pr,k,k);opt(pr,'file','فایل خودم');
 const key=()=>ev.value+(tp.value?'@'+tp.value:'');
 const load=()=>{const s=setting(ev.value,tp.value),p=cfg.custom[s.preset]||P[s.preset]||{};pr.value=s.file?'file':s.preset;vol.value=s.vol;pit.value=s.pitch;master.value=cfg.vol;for(const[k,i]of S)i.value=p[k]||0};
 const put=o=>{cfg.map[key()]=Object.assign(setting(ev.value,tp.value),o);save()};
 const test=()=>{ctx();last[ev.value]=0;setTimeout(()=>play(ev.value,{type:tp.value}),60)};
 const file=Object.assign(el('input'),{type:'file',accept:'audio/*'});
 file.onchange=()=>{const f=file.files[0];if(!f)return;if(f.size>400000){alert('فایل باید کمتر از ۴۰۰ کیلوبایت باشه');return}const r=new FileReader();r.onload=()=>{put({file:r.result});if(!save())alert('حافظه پر شد؛ فایل ذخیره نشد');load();test()};r.readAsDataURL(f)};
 ev.onchange=tp.onchange=load;
 pr.onchange=()=>{if(pr.value==='file')file.click();else{put({preset:pr.value,file:null});load();test()}};
 vol.onchange=()=>{put({vol:+vol.value});test()};pit.onchange=()=>{put({pitch:+pit.value});test()};master.onchange=()=>{cfg.vol=+master.value;save();test()};
 for(const[k,i]of S)i.onchange=()=>{const s=setting(ev.value,tp.value),id='c:'+key();cfg.custom[id]=Object.assign({},cfg.custom[s.preset]||P[s.preset],{[k]:+i.value});if(![...pr.options].some(o=>o.value===id))opt(pr,id,'سفارشی: '+key());put({preset:id,file:null});load();test()};
 for(const id in cfg.custom)opt(pr,id,'سفارشی: '+id.slice(2));
 const bar=el('div','display:flex;gap:6px;flex-wrap:wrap'),btn=(t,fn)=>{const b=el('button',ui,t);b.onclick=fn;bar.append(b)};
 btn('▶ تست',test);btn('بازنشانی',()=>{delete cfg.map[key()];save();load()});
 btn('خروجی',()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(cfg)],{type:'application/json'}));a.download='sounds.json';a.click()});
 const imp=Object.assign(el('input'),{type:'file',accept:'.json'});imp.onchange=()=>imp.files[0].text().then(t=>{try{Object.assign(cfg,JSON.parse(t));save();load()}catch(e){alert('فایل معتبر نیست')}});btn('ورودی',()=>imp.click());
 box.append(bar);
 const open=el('button','position:fixed;z-index:999;right:8px;bottom:8px;'+ui,'🔊');
 open.onclick=()=>{if(box.style.display==='flex'){box.style.display='none';return}tp.length=0;opt(tp,'','همه');for(const t of new Set(objs.map(o=>o.type)))opt(tp,t,t);box.style.display='flex';load()};
 document.body.append(box,open)}
panel();
return{play,preset:(id,p)=>P[id]=p,event:(id,label,preset)=>EV[id]=[label,preset]}})();
