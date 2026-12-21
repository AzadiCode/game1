// WORLD STRUCTURES (R27): professional procedural building DEFS — stone / wood / metal walls (auto-connecting, arms + pillars) and stone / wood towers (turret + light) — with their own PBR textures (colour + normal map, drawn on canvas).
// provides: (registers DEFS) wall_stone, wall_wood, wall_metal, tower_stone, tower_wood | needs: THREE, def, boxGeo, mergeGeos, scaleUV, beamGeo, matTexSet, matNormal (world-materials.js), newLight
// ADD A NEW BUILDING = one more wallDef({...}) / def('id',{...}) block here. Parts are plain data: [materialKey, geometry, worldUV?]. Materials get names → they show up as editable slots in the Material panel.
(function(){
const rng=s=>{let a=s|0||1;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const cvs=n=>{const c=document.createElement('canvas');c.width=c.height=n;return c};
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
const sh=(c,k)=>{const f=v=>Math.max(0,Math.min(255,Math.round(v*(1+k))));return'rgb('+f(c[0])+','+f(c[1])+','+f(c[2])+')'};
const speck=(g,n,r,cnt,col,am,sm)=>{g.fillStyle=col;for(let i=0;i<cnt;i++){g.globalAlpha=r()*am;const s=1+r()*sm;g.fillRect(r()*n,r()*n,s,s)}g.globalAlpha=1};
const wob=(g,pts,o)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0]+o,p[1]):g.moveTo(p[0]+o,p[1]));g.stroke()};

// ---------- texture painters: (colour ctx, height ctx, size, rng). The height canvas becomes the normal map. All tile seamlessly. ----------
function stoneTex(g,h,n,r,big){g.fillStyle='#2e2c2a';g.fillRect(0,0,n,n);h.fillStyle='#000';h.fillRect(0,0,n,n);
 const rows=big?[.5,.5]:[.25,.2,.3,.25];let y=0;
 for(const f of rows){const H=Math.round(f*n),x0=-r()*n*.25,end=x0+n;let x=x0;
  while(x<end-2){let w=n*((big?.38:.2)+r()*(big?.26:.2));if(x+w>end-n*.12)w=end-x;const t=112+r()*52,wm=r()*16,c=[t+wm,t+wm*.4,t-8];
   for(const o of[-n,0,n])if(x+w+o>0&&x+o<n){const bx=x+o+3,by=y+3,bw=w-6,bh=H-6,gr=g.createLinearGradient(0,by,0,by+bh);gr.addColorStop(0,sh(c,.12));gr.addColorStop(.5,sh(c,0));gr.addColorStop(1,sh(c,-.16));
    rr(g,bx,by,bw,bh,6);g.fillStyle=gr;g.fill();rr(h,bx,by,bw,bh,6);const v=150+r()*70|0;h.fillStyle='rgb('+v+','+v+','+v+')';h.fill();
    g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(bx+6,by+1);g.lineTo(bx+bw-6,by+1);g.stroke();g.strokeStyle='rgba(0,0,0,.3)';g.beginPath();g.moveTo(bx+6,by+bh-1);g.lineTo(bx+bw-6,by+bh-1);g.stroke()}
   x+=w}
  y+=H}
 speck(g,n,r,5000,'#000',.2,3);speck(g,n,r,2500,'#fff',.09,2);speck(h,n,r,4000,'#000',.5,3)}
function barkTex(g,h,n,r){g.fillStyle='#3a291b';g.fillRect(0,0,n,n);h.fillStyle='#6a6a6a';h.fillRect(0,0,n,n);g.lineCap=h.lineCap='round';
 for(let i=0;i<95;i++){let px=r()*n;const w=3+r()*13,t=58+r()*58,pts=[];for(let y=-16;y<=n+16;y+=16){px+=(r()-.5)*6;pts.push([px,y])}
  for(const o of[-n,0,n]){g.strokeStyle='rgb('+(t+22|0)+','+(t*.7|0)+','+(t*.42|0)+')';g.lineWidth=w;wob(g,pts,o);const v=140+r()*90|0;h.strokeStyle='rgb('+v+','+v+','+v+')';h.lineWidth=w*.85;wob(h,pts,o);
   g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=2;wob(g,pts.map(p=>[p[0]+w*.55,p[1]]),o);h.strokeStyle='#000';h.lineWidth=3;wob(h,pts.map(p=>[p[0]+w*.55,p[1]]),o)}}
 for(let i=0;i<5;i++){const x=r()*n,y=r()*n;for(let k=3;k>0;k--){g.fillStyle=k%2?'rgba(25,14,6,.7)':'rgba(120,80,45,.7)';g.beginPath();g.ellipse(x,y,k*7,k*11,0,0,6.3);g.fill();h.fillStyle=k%2?'#222':'#aaa';h.beginPath();h.ellipse(x,y,k*7,k*11,0,0,6.3);h.fill()}}
 speck(g,n,r,2500,'#000',.2,2)}
function plankTex(g,h,n,r){const rows=4,H=n/rows;
 for(let i=0;i<rows;i++){const t=118+r()*50,c=[t+34,t*.72+16,t*.42+8];g.fillStyle=sh(c,0);g.fillRect(0,i*H,n,H);h.fillStyle='#8c8c8c';h.fillRect(0,i*H,n,H);
  for(let k=0;k<26;k++){const y=i*H+4+r()*(H-8),ph=r()*6;g.strokeStyle='rgba(40,22,8,'+(.08+r()*.22)+')';g.lineWidth=1+r()*2;h.strokeStyle='rgba(0,0,0,.4)';h.lineWidth=1.5;
   for(const q of[g,h]){q.beginPath();for(let x=0;x<=n;x+=16)q[x?'lineTo':'moveTo'](x,y+Math.sin(x/n*18.85+ph)*2.2);q.stroke()}}
  const jx=r()*n;g.fillStyle='rgba(0,0,0,.55)';g.fillRect(jx,i*H,3,H);h.fillStyle='#000';h.fillRect(jx,i*H,4,H);
  g.fillStyle='rgba(0,0,0,.62)';g.fillRect(0,i*H,n,3);h.fillStyle='#000';h.fillRect(0,i*H,n,5);
  for(const x of[22,n-22]){g.fillStyle='#2a2a2c';g.beginPath();g.arc(x,i*H+H/2,4,0,6.3);g.fill();h.fillStyle='#fff';h.beginPath();h.arc(x,i*H+H/2,4,0,6.3);h.fill()}}
 speck(g,n,r,2000,'#000',.18,2)}
function metalTex(g,h,n,r){const gr=g.createLinearGradient(0,0,0,n);gr.addColorStop(0,'#8e98a1');gr.addColorStop(1,'#68717a');g.fillStyle=gr;g.fillRect(0,0,n,n);h.fillStyle='#a0a0a0';h.fillRect(0,0,n,n);
 for(let i=0;i<600;i++){g.globalAlpha=r()*.14;g.fillStyle=r()<.5?'#fff':'#000';g.fillRect(r()*n*.5,r()*n,n*(.2+r()*.6),1)}g.globalAlpha=1;
 const P=n/2;for(const q of[g,h]){q.strokeStyle=q===g?'rgba(0,0,0,.7)':'#000';q.lineWidth=q===g?5:9;q.beginPath();for(let i=0;i<=2;i++){q.moveTo(i*P,0);q.lineTo(i*P,n);q.moveTo(0,i*P);q.lineTo(n,i*P)}q.stroke()}
 for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(const[dx,dy]of[[26,26],[P-26,26],[26,P-26],[P-26,P-26],[P/2,26],[P/2,P-26]]){const x=a*P+dx,y=b*P+dy,rg=g.createRadialGradient(x-2,y-2,1,x,y,8);rg.addColorStop(0,'#d7dde2');rg.addColorStop(1,'#4b535a');g.fillStyle=rg;g.beginPath();g.arc(x,y,7,0,6.3);g.fill();
  g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1.5;g.stroke();h.fillStyle='#fff';h.beginPath();h.arc(x,y,7,0,6.3);h.fill();g.fillStyle='rgba(30,20,10,.18)';g.fillRect(x-2,y+8,4,28+r()*40)}
 for(let i=0;i<2;i++){g.globalAlpha=1;for(let k=0;k<420;k++){const y=(i+1)*P-r()*r()*60,x=r()*n;g.globalAlpha=r()*.35;g.fillStyle=r()<.5?'#8a4a22':'#a0612c';g.fillRect(x,y,1+r()*3,1+r()*3)}}g.globalAlpha=1;
 speck(g,n,r,1500,'#000',.18,2);speck(h,n,r,1200,'#000',.35,2)}
function concreteTex(g,h,n,r){g.fillStyle='#8d8d88';g.fillRect(0,0,n,n);h.fillStyle='#909090';h.fillRect(0,0,n,n);
 for(let i=0;i<90;i++){const x=r()*n,y=r()*n,rad=20+r()*70;const rg=g.createRadialGradient(x,y,0,x,y,rad);rg.addColorStop(0,'rgba('+(r()<.5?'40,40,36':'200,200,194')+','+(.05+r()*.07)+')');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
 speck(g,n,r,7000,'#000',.25,3);speck(g,n,r,4000,'#fff',.14,2);speck(h,n,r,5000,'#000',.55,3);speck(h,n,r,2500,'#fff',.3,2);
 g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,n/2-2,n,4);h.fillStyle='#000';h.fillRect(0,n/2-3,n,6);
 for(const x of[n*.25,n*.75])for(const y of[n*.25,n*.75]){g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.arc(x,y,6,0,6.3);g.fill();h.fillStyle='#000';h.beginPath();h.arc(x,y,6,0,6.3);h.fill()}}
function hazardTex(g,h,n,r){g.fillStyle='#e6b400';g.fillRect(0,0,n,n);h.fillStyle='#808080';h.fillRect(0,0,n,n);const s=n/4;
 for(const q of[g,h]){q.fillStyle=q===g?'#18181b':'#555';for(let i=-4;i<5;i++){q.beginPath();q.moveTo(i*s,n);q.lineTo(i*s+s/2,n);q.lineTo(i*s+s/2+n,0);q.lineTo(i*s+n,0);q.closePath();q.fill()}}
 speck(g,n,r,3500,'#000',.3,3);speck(g,n,r,1200,'#fff',.12,2)}
function shingleTex(g,h,n,r){g.fillStyle='#24150f';g.fillRect(0,0,n,n);h.fillStyle='#000';h.fillRect(0,0,n,n);const rows=8,H=n/rows,cw=n/6;
 for(let i=0;i<rows;i++)for(let k=-1;k<7;k++){const x=k*cw+(i%2?cw/2:0),t=96+r()*60,c=[t+40,t*.46+20,t*.34+14];rr(g,x+2,i*H-H*.25,cw-4,H*1.25,9);g.fillStyle=sh(c,0);g.fill();g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=2;g.stroke();
  rr(h,x+2,i*H-H*.25,cw-4,H*1.25,9);const v=130+r()*70|0;h.fillStyle='rgb('+v+','+v+','+v+')';h.fill()}
 speck(g,n,r,3000,'#000',.2,3)}

const TC={};   // texture cache: one canvas per kind, shared by every object (materials are cloned per object)
const tex=(key,fn,a,ns)=>{if(TC[key])return TC[key];const n=512,cm=cvs(n),ch=cvs(n);fn(cm.getContext('2d'),ch.getContext('2d'),n,rng(key.length*7919+key.charCodeAt(0)*31),a);
 const map=new THREE.CanvasTexture(cm),nm=new THREE.CanvasTexture(matNormal(ch,ns||4));matTexSet(map,'map');matTexSet(nm,'normalMap');return TC[key]={map,nm}};
const T={stone:()=>tex('stone',stoneTex,false,5),slab:()=>tex('slab',stoneTex,true,4),bark:()=>tex('bark',barkTex,0,4),plank:()=>tex('plank',plankTex,0,3),metal:()=>tex('metal',metalTex,0,3),
 concrete:()=>tex('concrete',concreteTex,0,3),hazard:()=>tex('hazard',hazardTex,0,2),shingle:()=>tex('shingle',shingleTex,0,5)};
// material factory: fresh material per object (so hit-flash / material edits never leak to siblings), shared textures. `eb` = base emissive that hit-flash restores.
function MT(name,t,o){o=o||{};const m=new THREE.MeshStandardMaterial({roughness:o.r!==undefined?o.r:.9,metalness:o.m||0});m.name=name;
 if(o.c!==undefined)m.color.setHex(o.c).convertSRGBToLinear();if(t){m.map=t.map;m.normalMap=t.nm;m.normalScale.set(o.ns||1,o.ns||1)}
 if(o.e!==undefined){m.emissive.setHex(o.e).convertSRGBToLinear();m.emissiveIntensity=o.ei||1}m.userData.eb=m.emissive.clone();return m}
const mesh=(geo,mat)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;return m};

// ---------- wallDef: auto-connecting wall = arm (built along +X, length L = half a cell) + hub (pillar: ends/corners/T/cross/lone) + mid (small post inside straight runs) ----------
// parts: [matKey, geometry, worldUV(1=box-projected from world position so texture flows across cells; 0 = native UV)]
function wallDef(c){def(c.id,{name:c.name,icon:c.icon,desc:c.desc,cost:c.cost,hp:c.hp,dim:c.dim,connect:{group:'wall',cell:1,mode:'arms',snap:true,every:c.every||3},
 build(){const g=new THREE.Group(),M=c.mats(),P={arms:{},uv:[],hub:null,mid:null},L=.504;
  const group=(parts,rot)=>{const grp=new THREE.Group(),by=new Map();for(const p of parts){const k=p[0]+'|'+(p[2]?1:0);if(!by.has(k))by.set(k,{m:p[0],w:p[2],gs:[]});const geo=p[1];if(rot)geo.rotateY(rot);by.get(k).gs.push(geo)}
   for(const e of by.values()){const geo=mergeGeos(e.gs);if(e.w){P.uv.push({geo,k:c.uvk[e.m]||c.uvk._||.5})}grp.add(mesh(geo,M[e.m]))}return grp};
  for(const d of DIRS){const a=group(c.arm(L),d.a);a.visible=false;P.arms[d.b]=a;g.add(a)}
  P.hub=group(c.hub(),0);g.add(P.hub);if(c.mid){P.mid=group(c.mid(),0);P.mid.visible=false;g.add(P.mid)}
  g.userData.conn=P;return g}})}
const B=boxGeo,CYL=(a,b,h,s,y,x,z)=>{const g=new THREE.CylinderGeometry(a,b,h,s);g.translate(x||0,y,z||0);return g},CONE=(r,h,s,y,rot)=>{const g=new THREE.ConeGeometry(r,h,s);if(rot)g.rotateY(rot);g.translate(0,y,0);return g};

// ----- STONE WALL: plinth + ashlar body + capstone + merlons; pillars with pyramid caps -----
wallDef({id:'wall_stone',name:'Stone wall',icon:'🧱',desc:'Ashlar stone wall with battlements and corner pillars.',cost:3,hp:16,dim:{h:1.25,t:.44,pw:.56},every:3,uvk:{_:.5},
 mats:()=>({body:MT('Wall stone',T.stone(),{ns:1.2}),cap:MT('Capstone',T.slab(),{c:0xd9d2c4,ns:.8}),pillar:MT('Pillar stone',T.slab(),{c:0xc8c0b2,ns:1})}),
 arm:L=>{const p=[['body',B(L,.14,.56,L/2,.07,0),1],['body',B(L,.8,.44,L/2,.54,0),1],['cap',B(L,.1,.54,L/2,.99,0),1],['body',B(.26,.2,.3,.25,1.14,0),1]];return p},
 hub:()=>[['pillar',B(.66,.18,.66,0,.09,0),1],['pillar',B(.54,1.0,.54,0,.68,0),1],['cap',B(.7,.1,.7,0,1.23,0),1],['cap',CONE(.4,.3,4,1.43,Math.PI/4),1]],
 mid:()=>[['pillar',B(.58,.14,.58,0,.07,0),1],['pillar',B(.5,.96,.5,0,.62,0),1],['cap',B(.6,.1,.6,0,1.15,0),1]]});

// ----- WOOD PALISADE: rows of pointed logs, lashed beams, thick corner posts with rope -----
const hash=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
wallDef({id:'wall_wood',name:'Wood palisade',icon:'🪵',desc:'Pointed log palisade with lashed beams.',cost:2,hp:9,dim:{h:1.4,t:.4,pw:.3},every:3,uvk:{beam:.8,_:.8},
 mats:()=>({logs:MT('Logs',T.bark(),{ns:1.4}),beam:MT('Beams',T.plank(),{ns:.8}),rope:MT('Rope',null,{c:0xb8975f,r:1})}),
 arm:L=>{const p=[];[.085,.255,.425].forEach((x,i)=>{const hh=1.1+hash(i+x*10)*.28,z=(hash(i*3.1)-.5)*.07,g=mergeGeos([scaleUV(CYL(.07,.085,hh,8,hh/2,x,z),1,hh*1.2),scaleUV(CONE(.07,.2,8,hh+.1,0),1,.2)]);p.push(['logs',g,0])});
  p.push(['beam',B(L,.07,.05,L/2,.4,.11),1],['beam',B(L,.07,.05,L/2,.85,.11),1],['beam',B(L,.07,.05,L/2,.62,-.11),1]);return p},
 hub:()=>[['logs',scaleUV(CYL(.12,.14,1.6,10,.8),1,1.9),0],['logs',scaleUV(CONE(.12,.26,10,1.73),1,.3),0],...[.4,.85,1.3].map(y=>['rope',(()=>{const t=new THREE.TorusGeometry(.14,.022,6,14);t.rotateX(Math.PI/2);t.translate(0,y,0);return t})(),0])],
 mid:()=>[['logs',scaleUV(CYL(.1,.11,1.45,8,.725),1,1.7),0],['logs',scaleUV(CONE(.1,.22,8,1.56),1,.3),0],['rope',(()=>{const t=new THREE.TorusGeometry(.115,.02,6,12);t.rotateX(Math.PI/2);t.translate(0,.8,0);return t})(),0]]});

// ----- METAL BARRIER: concrete footing, riveted steel plate, hazard-stripe rail, steel posts -----
wallDef({id:'wall_metal',name:'Metal barrier',icon:'🔩',desc:'Riveted steel plates on a concrete footing with hazard stripes.',cost:4,hp:24,dim:{h:1.4,t:.4,pw:.34},every:3,uvk:{plate:.5,base:.5,hazard:1.4,frame:.5,_:.5},
 mats:()=>({plate:MT('Steel plate',T.metal(),{r:.55,m:.45,ns:1.2}),base:MT('Concrete',T.concrete(),{ns:1}),hazard:MT('Hazard stripe',T.hazard(),{r:.6,m:.2,ns:.6}),frame:MT('Steel frame',null,{c:0x30363c,r:.5,m:.6})}),
 arm:L=>[['base',B(L,.3,.4,L/2,.15,0),1],['plate',B(L,.78,.1,L/2,.69,0),1],['hazard',B(L,.1,.2,L/2,1.13,0),1],['frame',B(.05,.78,.17,.25,.69,0),1]],
 hub:()=>[['frame',B(.46,.06,.46,0,.03,0),1],['frame',B(.3,1.28,.3,0,.7,0),1],['hazard',B(.36,.1,.36,0,1.38,0),1]],
 mid:()=>[['frame',B(.4,.06,.4,0,.03,0),1],['frame',B(.24,1.22,.24,0,.67,0),1],['hazard',B(.3,.08,.3,0,1.3,0),1]]});

// ---------- towers: hub nodes (walls attach to them) with a turret + a light ----------
// R34: SPIRAL stairs + wide deck (3 crew) + crewed gun. Local +Z = first step. rs = stair radius, fl = deck height, sw = sweep (rad). Visual only (no collider).
window.STAIR={tower_stone:{rs:1.38,fl:2.9,n:15,sw:Math.PI*1.5},tower_wood:{rs:1.38,fl:2.45,n:13,sw:Math.PI*1.5}};STAIR.tower=STAIR.tower_stone;
function stairGeo(S){const l=[],R=S.rs,at=(g,a)=>{g.rotateY(a);l.push(g)},pt=i=>{const a=(i+.5)/S.n*S.sw,h=(i+1)*S.fl/S.n;return{a,h,x:Math.sin(a)*(R+.3),z:Math.cos(a)*(R+.3)}};
 for(let i=0;i<S.n;i++){const p=pt(i);at(B(.5,.08,.62,0,p.h-.04,R),p.a);at(B(.07,.07,.95,0,p.h-.12,R-.48),p.a);at(B(.05,.55,.05,0,p.h+.27,R+.3),p.a);
  if(i%3===1)at(B(.09,p.h,.09,0,p.h/2,R+.24),p.a);
  if(i){const q=pt(i-1);l.push(beamGeo(q.x,q.h+.54,q.z,p.x,p.h+.54,p.z,.045))}}
 const m=mergeGeos(l);uvWorld(m,0,0,.7);return m}
// mounted heavy gun (rotates; game-garrison.js aims + fires it only while a soldier mans it)
function gunMount(fl){const g=new THREE.Group(),st=MT('Gun steel',null,{c:0x33363b,r:.45,m:.7}),pl=MT('Gun shield',null,{c:0x59634a,r:.7,m:.3}),br=MT('Ammo brass',null,{c:0xc79a3a,r:.35,m:.8});
 g.name='gun';g.position.y=fl;
 g.add(mesh(mergeGeos([CYL(.07,.11,1,8,.5),CYL(.24,.28,.08,12,.04),B(.2,.2,.55,0,1.1,0),B(.075,.075,.7,0,1.13,.6),B(.12,.12,.12,0,1.13,.98),B(.05,.18,.05,-.09,1.05,-.31),B(.05,.18,.05,.09,1.05,-.31),B(.04,.08,.04,0,1.24,.2)]),st),
  mesh(mergeGeos([B(.27,.42,.05,-.2,1.17,.3),B(.27,.42,.05,.2,1.17,.3),B(.13,.14,.05,0,1.31,.3),B(.2,.2,.26,.24,.99,0)]),pl),
  mesh(mergeGeos([0,1,2,3].map(i=>B(.035,.05,.1,.13+i*.035,1.13-i*.012,.02))),br));return g}
function ringBoxes(n,r,w,h,d,y){const l=[];for(let i=0;i<n;i++){const g=B(w,h,d,0,y,r);g.rotateY(i/n*Math.PI*2);l.push(g)}return l}
def('tower_stone',{name:'Stone tower',icon:'🏰',desc:'Round stone tower with battlements and a brazier. Spiral stairs, crewed heavy gun, room for 3 soldiers.',cost:8,hp:30,dim:{h:3.4,r:.6},
 connect:{group:'wall',cell:1,mode:'hub',snap:true},
 light(){return Object.assign(newLight('lamp'),{kind:'tower',color:0xff7a1a,range:16,intensity:.95,flicker:.15,h:3.5})},
 build(){const g=new THREE.Group(),st=MT('Tower stone',T.stone(),{ns:1.2}),cap=MT('Tower cap',T.slab(),{c:0xd9d2c4}),door=MT('Door',T.plank(),{ns:.8}),dark=MT('Slits',null,{c:0x0c0c0e,r:1}),iron=MT('Brazier',null,{c:0x2a2a2e,r:.5,m:.6}),coal=MT('Embers',null,{c:0x2a0d05,e:0xff5a14,ei:1.8,r:.9});
  const sg=scaleUV(CYL(.56,.62,.4,24,.2),2.2,.4),shaft=scaleUV(CYL(.47,.54,2.3,24,1.55),2,1.5),corb=scaleUV(CYL(1.18,.52,.45,24,2.675),3,.4);
  const mer=mergeGeos(ringBoxes(12,1.11,.34,.3,.13,3.05).filter((_,i)=>i!==9));uvWorld(mer,0,0,.5);
  const slits=mergeGeos([...[0,1,2,3].map(i=>{const q=B(.07,.34,.12,0,1.75,.5);q.rotateY(i*Math.PI/2+Math.PI/4);return q}),...[0,1,2,3].map(i=>{const q=B(.07,.3,.12,0,2.35,.49);q.rotateY(i*Math.PI/2);return q})]);
  const dr=B(.34,.62,.1,0,.62,.55);uvWorld(dr,0,0,1);
  g.add(mesh(stairGeo(STAIR.tower_stone),st),mesh(mergeGeos([sg,shaft]),st),mesh(corb,cap),mesh(mer,st),mesh(slits,dark),mesh(dr,door),mesh(mergeGeos([CYL(.04,.05,.3,8,3.3,.8,.8),CYL(.18,.1,.13,14,3.5,.8,.8)]),iron),gunMount(2.9));
  const emb=mesh(new THREE.SphereGeometry(.15,12,8),coal);emb.scale.y=.6;emb.position.set(.8,3.56,.8);g.add(emb);g.userData.glow=[emb];g.userData.glowI=2;return g}});
def('tower_wood',{name:'Wood watchtower',icon:'🗼',desc:'Timber lookout with spiral stairs, crewed gun and room for 3.',cost:5,hp:16,dim:{h:5.4,w:.95},
 connect:{group:'wall',cell:1,mode:'hub',snap:true},
 light(){return Object.assign(newLight('lamp'),{kind:'tower',color:0xff8a2a,range:14,intensity:.85,flicker:.2,h:3.1})},
 build(){const g=new THREE.Group(),lg=MT('Legs',T.bark(),{ns:1.3}),pl=MT('Timber',T.plank(),{ns:.8}),rf=MT('Roof',T.shingle(),{ns:1.2}),lamp=MT('Lantern',null,{c:0x3a2a10,e:0xffa43a,ei:2,r:.7});
  const legs=[],bm=[],X=.55;for(const sx of[-1,1])for(const sz of[-1,1])legs.push(scaleUV(CYL(.065,.085,2.35,8,1.175,sx*X,sz*X),1,2.4));
  const post=[];for(const sx of[-1,1])for(const sz of[-1,1])post.push(scaleUV(CYL(.05,.05,2.2,6,3.5,sx*.78,sz*.78),1,1.4));
  for(const y of[.5,1.4])for(const s of[-1,1]){bm.push(B(1.26,.06,.06,0,y,s*X),B(.06,.06,1.26,s*X,y,0))}
  for(const s of[-1,1]){bm.push(beamGeo(-X,.5,s*X,X,1.4,s*X,.05),beamGeo(X,.5,s*X,-X,1.4,s*X,.05),beamGeo(s*X,.5,-X,s*X,1.4,X,.05),beamGeo(s*X,.5,X,s*X,1.4,-X,.05))}
  bm.push(CYL(1.18,1.18,.1,8,2.4));for(const y of[2.75,3.05])for(const s of[-1,1]){bm.push(B(1.56,.05,.05,0,y,s*.78));if(s>0)bm.push(B(.05,.05,1.56,.78,y,0))};
  const bmg=mergeGeos(bm);uvWorld(bmg,0,0,.8);
  const roof=scaleUV(CONE(1.45,.8,4,5,Math.PI/4),2,1.2);
  g.add(mesh(stairGeo(STAIR.tower_wood),pl),mesh(mergeGeos(legs.concat(post)),lg),mesh(bmg,pl),mesh(roof,rf),gunMount(2.45));
  const l=mesh(new THREE.BoxGeometry(.15,.2,.15),lamp);l.position.set(.74,3.5,.74);g.add(l);g.userData.glow=[l];g.userData.glowI=2.2;return g}});
})();
