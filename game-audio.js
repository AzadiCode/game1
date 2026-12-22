// GAME AUDIO (R39): procedural WebAudio SFX + user files. API: SFX.play(event,{x,z,type}), SFX.preset(id,params), SFX.event(id,label,presetId).
// Lookup order: cfg[event@objectType] -> cfg[event] -> event default. Config is stored in localStorage and can be exported/imported.
window.SFX=(()=>{
// preset: w wave, f start Hz, e end Hz, d seconds, n noise 0..1, c noise lowpass Hz, g gain
const P={rifle:{k:.8,r:.35,w:'square',f:220,e:60,d:.16,n:.85,c:3200,g:.5},ak:{k:.9,r:.3,w:'sawtooth',f:180,e:55,d:.11,n:.9,c:2600,g:.55},pistol:{k:.8,r:.25,w:'square',f:420,e:110,d:.12,n:.7,c:4800,g:.45},shotgun:{k:.9,r:.4,w:'sawtooth',f:130,e:35,d:.32,n:.95,c:1800,g:.75},mg:{k:.8,r:.3,w:'square',f:140,e:45,d:.13,n:.85,c:2000,g:.65},sniper:{k:1,r:.7,w:'square',f:600,e:50,d:.45,n:.75,c:5500,g:.65},cannon:{k:.6,r:.8,w:'sine',f:110,e:25,d:.8,n:.6,c:700,g:1},explosion:{r:.9,w:'sine',f:80,e:20,d:1.2,n:.9,c:900,g:1},laser:{w:'sawtooth',f:1400,e:200,d:.18,n:0,c:8000,g:.3},zdie:{v:11,r:.2,w:'sawtooth',f:170,e:40,d:.6,n:.3,c:900,g:.55},growl:{v:23,r:.25,w:'sawtooth',f:90,e:65,d:.7,n:.35,c:500,g:.35},scream:{v:8,w:'triangle',f:520,e:180,d:.5,n:.15,c:2500,g:.5},thud:{w:'sine',f:160,e:50,d:.1,n:.5,c:900,g:.4},build:{w:'triangle',f:240,e:420,d:.2,n:.25,c:2000,g:.4},crash:{r:.5,w:'square',f:100,e:30,d:.7,n:.9,c:1400,g:.7},none:{g:0}};
const EV={'shot.std':['شلیک تفنگ ساده','rifle'],'shot.ak':['شلیک کلاش','ak'],'shot.colt':['شلیک کلت','pistol'],'shot.mg':['مسلسل برجک','mg'],'shot.turret':['شلیک توپ/تیرانداز خودکار','cannon'],explosion:['انفجار','explosion'],hit:['برخورد گلوله','thud'],'zombie.die':['مرگ زامبی','zdie'],'zombie.idle':['غرش زامبی','growl'],'survivor.die':['مرگ سرباز','scream'],build:['ساخت سازه','build'],destroy:['خراب شدن سازه','crash']};
const KEY='sfx_v1';let cfg={map:{},vol:.55,custom:{}};try{Object.assign(cfg,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
let verb,ac,out,noiseBuf,voices=0;const bufs={},last={};
const db=new Promise((ok,no)=>{try{const r=indexedDB.open('sfx',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=no}catch(e){no(e)}});db.catch(()=>{});
const idb=(mode,fn)=>db.then(d=>new Promise((ok,no)=>{const t=d.transaction('f',mode),q=fn(t.objectStore('f'));t.oncomplete=()=>ok(q.result);t.onerror=no}));
const bytes=k=>k.startsWith('idb:')?idb('readonly',o=>o.get(k)).then(f=>f.arrayBuffer()):fetch(k).then(r=>r.arrayBuffer());
const store=f=>{const k='idb:'+f.name+':'+f.size;delete bufs[k];return idb('readwrite',o=>o.put(f,k)).then(()=>k)};
// bulk upload: the file name decides the event
const NAMES=[['shot.ak',/ak|kalash|rifle_auto/],['shot.colt',/colt|pistol/],['shot.mg',/mg|machine/],['shot.turret',/cannon|turret|artillery/],['shot.std',/rifle|shot|gun/],['explosion',/explo|boom/],['zombie.die',/zombie.*(die|death)/],['zombie.idle',/zombie|growl/],['survivor.die',/scream|soldier|death/],['hit',/hit|impact/],['build',/build|place/],['destroy',/destroy|break|crash/]];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg));return true}catch(e){return false}};
function ctx(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A();out=ac.createDynamicsCompressor();const soft=ac.createBiquadFilter();soft.type='lowpass';soft.frequency.value=5200;soft.Q.value=.5;out.connect(soft);soft.connect(ac.destination);noiseBuf=ac.createBuffer(1,ac.sampleRate*1.5,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(!verb){verb=room(ac);const g=ac.createGain();g.gain.value=.35;verb.connect(g);g.connect(out)}if(ac.state==='suspended')ac.resume();return ac}
addEventListener('pointerdown',ctx,{capture:true});
const setting=(ev,type)=>Object.assign({preset:(EV[ev]||[0,'thud'])[1],vol:1,pitch:1},cfg.map[ev],type&&cfg.map[ev+'@'+type]);
function play(ev,o){o=o||{};const a=ctx();if(!a||a.state!=='running')return;const s=setting(ev,o.type),now=a.currentTime;if(voices>12||now-(last[ev]||0)<.09)return;
 let v=cfg.vol*s.vol;const L=typeof player!=='undefined'&&player;if(L&&o.x!==undefined)v*=1/(1+Math.pow(Math.hypot(o.x-L.x,o.z-L.z)/14,2));if(v<.02)return;last[ev]=now;
 const G=a.createGain();G.connect(out);const rate=s.pitch*(.93+Math.random()*.14);
 const go=(node,dur)=>{voices++;node.onended=()=>voices--;node.start(now);node.stop(now+dur)};
 if(s.file){const b=bufs[s.file];if(b){const src=a.createBufferSource();src.buffer=b;src.playbackRate.value=rate;src.connect(G);G.gain.value=v;go(src,Math.min(6,b.duration/rate))}else if(b===undefined){bufs[s.file]=null;bytes(s.file).then(x=>a.decodeAudioData(x)).then(x=>bufs[s.file]=x).catch(()=>{})}return}
 const p=cfg.custom[s.preset]||P[s.preset];if(!p||!p.g)return;voices++;setTimeout(()=>voices--,p.d*1000+100);synth(a,G,p,now,rate,v,verb)}
// layered voice: click transient + filtered noise body + driven tone (sub punch) + room tail
function synth(a,G,p,now,rate,v,rev){const d=p.d/Math.sqrt(rate);G.gain.setValueAtTime(v*p.g*.7,now);
 if(rev&&p.r){const s=a.createGain();s.gain.value=p.r;G.connect(s);s.connect(rev)}
 const env=(node,peak,dur)=>{const g=a.createGain();g.gain.setValueAtTime(peak,now);g.gain.exponentialRampToValueAtTime(.001,now+dur);node.connect(g);g.connect(G);node.start(now);node.stop(now+dur)};
 const noise=(type,f0,f1,peak,dur)=>{const s=a.createBufferSource(),f=a.createBiquadFilter();s.buffer=noiseBuf;f.type=type;f.frequency.setValueAtTime(f0,now);f.frequency.exponentialRampToValueAtTime(f1,now+dur);s.connect(f);env({connect:x=>f.connect(x),start:t=>s.start(t,Math.random()*.3),stop:t=>s.stop(t)},peak,dur)};
 if(p.k)noise('highpass',2500*rate,1500,p.k,.018);
 if(p.n)noise('lowpass',p.c*rate,Math.max(80,p.c*.15),p.n*1.3,Math.min(d,1.1));
 const o=a.createOscillator(),sh=a.createWaveShaper(),cu=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;cu[i]=Math.tanh(x*3)}sh.curve=cu;o.type=p.w;o.frequency.setValueAtTime(p.f*rate,now);o.frequency.exponentialRampToValueAtTime(Math.max(20,p.e*rate),now+d);
 if(p.v){const l=a.createOscillator(),lg=a.createGain();l.frequency.value=p.v;lg.gain.value=p.f*.25;l.connect(lg);lg.connect(o.frequency);l.start(now);l.stop(now+d)}
 o.connect(sh);env({connect:x=>sh.connect(x),start:t=>o.start(t),stop:t=>o.stop(t)},1-p.n*.5,d)}
function room(a){const n=a.sampleRate*.9|0,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);const c=a.createConvolver();c.buffer=b;return c}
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
 const cv=Object.assign(el('canvas','width:100%;height:64px;background:#0f1113;border-radius:10px;flex:none'),{width:600,height:96});
 const head=el('div','font-weight:bold;font-size:16px;color:#5aa2e6','🎚 استودیوی صدا');const grid=el('div','display:grid;grid-template-columns:1fr 1fr;gap:6px');box.append(head,grid,cv);
 const draw=()=>{const O=window.OfflineAudioContext,s=setting(ev.value,tp.value),p=cfg.custom[s.preset]||P[s.preset],x=cv.getContext('2d');x.clearRect(0,0,600,96);if(!O||!p||!p.g||s.file||!noiseBuf){x.fillStyle='#5aa2e6';x.fillText(s.file?'فایل آپلودشده':'',270,50);return}
  const a=new O(1,22050*1.3,22050),G=a.createGain();G.connect(a.destination);synth(a,G,p,0,s.pitch,1,null);a.startRendering().then(b=>{const d=b.getChannelData(0),n=d.length/200|0;x.fillStyle='#5aa2e6';for(let i=0;i<200;i++){let m=0;for(let j=0;j<n;j++)m=Math.max(m,Math.abs(d[i*n+j]));x.fillRect(i*3,48-m*46,2,m*92+1)}})};
 const row=(label,node)=>{const r=el('label','display:flex;gap:8px;align-items:center;justify-content:space-between',label);r.append(node);box.append(r);return node};
 const sel=()=>el('select','flex:1;max-width:65%;'+ui),opt=(s,v,t)=>s.add(new Option(t,v));
 const range=(min,max,step)=>Object.assign(el('input','flex:1;max-width:65%'),{type:'range',min,max,step});
 const ev=row('رویداد',sel()),tp=row('برای',sel()),pr=row('صدا',sel()),vol=row('بلندی',range(0,2,.05)),pit=row('زیر و بمی',range(.4,2,.05)),master=row('بلندی کل',range(0,1,.05));
 const S=[['f','فرکانس شروع',30,1600,10],['e','فرکانس پایان',20,800,5],['d','طول (ثانیه)',.05,2,.05],['n','مقدار نویز',0,1,.05],['c','روشنی نویز',200,8000,100]].map(([k,t,a,b,c])=>[k,row(t,range(a,b,c))]);
 for(const k in EV)opt(ev,k,EV[k][0]);ev.parentNode.style.display='none';
 const cards={};for(const k in EV){const c=el('button',ui+';font-size:12px;cursor:pointer',EV[k][0]);c.onclick=()=>{ev.value=k;load();test()};cards[k]=c;grid.append(c)}for(const k in P)opt(pr,k,k);opt(pr,'file','فایل خودم');
 const key=()=>ev.value+(tp.value?'@'+tp.value:'');
 const load=()=>{const s=setting(ev.value,tp.value),p=cfg.custom[s.preset]||P[s.preset]||{};pr.value=s.file?'file':s.preset;vol.value=s.vol;pit.value=s.pitch;master.value=cfg.vol;for(const[k,i]of S)i.value=p[k]||0;for(const k in cards)cards[k].style.borderColor=k===ev.value?'#5aa2e6':'#343a42';draw()};
 const put=o=>{cfg.map[key()]=Object.assign(setting(ev.value,tp.value),o);save()};
 const test=()=>{ctx();last[ev.value]=0;setTimeout(()=>play(ev.value,{type:tp.value}),60)};
 const file=Object.assign(el('input'),{type:'file',accept:'audio/*'});
 const tooBig=f=>f.size>8e6;
 file.onchange=()=>{const f=file.files[0];if(!f)return;if(tooBig(f)){alert('فایل باید کمتر از ۸ مگابایت باشه');return}store(f).then(k=>{put({file:k});load();test()},()=>alert('ذخیره‌ی فایل نشد'))};
 const many=Object.assign(el('input'),{type:'file',accept:'audio/*',multiple:true});
 many.onchange=async()=>{const done=[],skip=[];for(const f of many.files){const m=!tooBig(f)&&NAMES.find(n=>n[1].test(f.name.toLowerCase()));if(!m){skip.push(f.name);continue}try{cfg.map[m[0]]=Object.assign(setting(m[0]),{file:await store(f)});done.push(f.name+' ← '+EV[m[0]][0])}catch(e){skip.push(f.name)}}save();load();alert(done.join('\n')+(skip.length?'\n\nجا نیفتاد: '+skip.join('، '):''))};
 ev.onchange=tp.onchange=load;
 pr.onchange=()=>{if(pr.value==='file')file.click();else{put({preset:pr.value,file:null});load();test()}};
 vol.onchange=()=>{put({vol:+vol.value});test()};pit.onchange=()=>{put({pitch:+pit.value});test()};master.onchange=()=>{cfg.vol=+master.value;save();test()};
 for(const[k,i]of S)i.onchange=()=>{const s=setting(ev.value,tp.value),id='c:'+key();cfg.custom[id]=Object.assign({},cfg.custom[s.preset]||P[s.preset],{[k]:+i.value});if(![...pr.options].some(o=>o.value===id))opt(pr,id,'سفارشی: '+key());put({preset:id,file:null});load();test()};
 for(const id in cfg.custom)opt(pr,id,'سفارشی: '+id.slice(2));
 const bar=el('div','display:flex;gap:6px;flex-wrap:wrap'),btn=(t,fn)=>{const b=el('button',ui,t);b.onclick=fn;bar.append(b)};
 btn('▶ تست',test);btn('بازنشانی',()=>{delete cfg.map[key()];save();load()});
 btn('خروجی تنظیمات',()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(cfg)],{type:'application/json'}));a.download='sounds.json';a.click()});
 const imp=Object.assign(el('input'),{type:'file',accept:'.json'});imp.onchange=()=>imp.files[0].text().then(t=>{try{Object.assign(cfg,JSON.parse(t));save();load()}catch(e){alert('فایل معتبر نیست')}});btn('ورودی',()=>imp.click());
 btn('📂 آپلود چندتایی',()=>many.click());
 box.append(bar);
 const open=el('button','position:fixed;z-index:999;right:8px;bottom:8px;'+ui,'🔊');
 open.onclick=()=>{if(box.style.display==='flex'){box.style.display='none';return}tp.length=0;opt(tp,'','همه');for(const t of new Set(objs.map(o=>o.type)))opt(tp,t,t);box.style.display='flex';load()};
 open.id='snd';document.body.append(box,open)}
panel();
return{play,preset:(id,p)=>P[id]=p,event:(id,label,preset)=>EV[id]=[label,preset]}})();
