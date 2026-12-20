// GAME FLOW (R28): visual behaviour flows — reusable node graphs (FLOWS registry) assigned to any object via o.comps.flow='name'; executed by the runtime every frame while playing.
// provides: FLOWS, flowNew/flowAdd/flowDel, FLOW_NODES, flowTick(dt) (called by game-runtime), FLOW_ACT | needs: objs, steer, make, destroy, bulletHit, shoot, wood, hasTag, CONSOLE_LOG (all call time)
// GRAPH: flow={id,name,nodes:[{id,type,x,y,p:{param:value}}],links:[{a:[nodeId,outPort],b:[nodeId,inPort]}]}. An event node fires → its chain is walked synchronously (budget 64 steps);
//        'move'/'wait' pause the chain in o.flowSt and resume next tick. Target objects flow through 'target' ports; conditions pass a boolean to Branch. Flows are data — the runtime (this file) is the executor.
const FLOWS={};let flowN=1;
const flowNew=name=>{const f={id:'f'+(flowN++),name:name||('Behaviour '+(Object.keys(FLOWS).length+1)),nodes:[],links:[]};FLOWS[f.id]=f;return f};
const flowAdd=f=>{FLOWS[f.id]=f},flowDel=id=>{delete FLOWS[id];for(const o of objs)if(o.comps.flow&&(!FLOWS[o.comps.flow]||FLOWS[o.comps.flow].id===id))delete o.comps.flow};
const flowByName=n=>{for(const k in FLOWS)if(FLOWS[k].name===n)return FLOWS[k];return null};
// ---------- node catalogue (panel-flow.js renders editors from this; the VM below executes it) ----------
const FLOW_NODES={
 start:{cat:'Event',label:'On start',icon:'▶',ins:[],outs:['then']},
 tick:{cat:'Event',label:'On tick',icon:'⏱',ins:[],outs:['then'],params:{every:{label:'Every (s)',def:2,min:.2,max:30,step:.2}}},
 see:{cat:'Event',label:'On see tag',icon:'👁',ins:[],outs:['then','target'],params:{tag:{label:'Tag',def:'enemy',txt:1},range:{label:'Range',def:10,min:1,max:40,step:1}}},
 damaged:{cat:'Event',label:'On damaged',icon:'💢',ins:[],outs:['then']},
 branch:{cat:'Logic',label:'Branch',icon:'🔀',ins:['if'],outs:['true','false']},
 wait:{cat:'Logic',label:'Wait',icon:'⏸',ins:['do'],outs:['then'],params:{sec:{label:'Seconds',def:1,min:.1,max:30,step:.1}}},
 dist:{cat:'Condition',label:'Distance to',icon:'📐',ins:['target'],outs:['yes','target'],params:{max:{label:'Less than',def:3,min:.5,max:40,step:.5}}},
 hastag:{cat:'Condition',label:'Has tag',icon:'🏷',ins:['target'],outs:['yes','target'],params:{tag:{label:'Tag',def:'resource',txt:1}}},
 chance:{cat:'Condition',label:'Chance',icon:'🎲',ins:[],outs:['yes'],params:{pct:{label:'Percent',def:50,min:1,max:100,step:1}}},
 hplow:{cat:'Condition',label:'Health below',icon:'🩸',ins:[],outs:['yes'],params:{pct:{label:'Percent',def:50,min:1,max:100,step:1}}},
 move:{cat:'Action',label:'Move to target',icon:'🏃',ins:['target','do'],outs:['done','target'],params:{speed:{label:'Speed',def:2,min:.5,max:8,step:.5},stop:{label:'Stop at',def:1.2,min:.5,max:10,step:.1}}},
 collect:{cat:'Action',label:'Collect target',icon:'🧺',ins:['target','do'],outs:['done','target']},
 attack:{cat:'Action',label:'Attack target',icon:'⚔️',ins:['target','do'],outs:['done','target'],params:{dmg:{label:'Damage',def:1,min:.1,max:10,step:.1}}},
 shoot:{cat:'Action',label:'Shoot at target',icon:'🔫',ins:['target','do'],outs:['done','target'],params:{dmg:{label:'Damage',def:.5,min:.1,max:10,step:.1}}},
 store:{cat:'Action',label:'Add to storage',icon:'🎒',ins:['do'],outs:['done'],params:{wood:{label:'Wood',def:1,min:1,max:20,step:1}}},
 spawn:{cat:'Action',label:'Spawn object',icon:'🥚',ins:['do'],outs:['done'],params:{type:{label:'Type',def:'zombie',txt:1},ox:{label:'Offset X',def:0,min:-20,max:20,step:.5},oz:{label:'Offset Z',def:2,min:-20,max:20,step:.5}}},
 log:{cat:'Action',label:'Log message',icon:'📝',ins:['do'],outs:['done'],params:{text:{label:'Text',def:'flow ran',txt:1}}},
 destroy:{cat:'Action',label:'Destroy target',icon:'🗑',ins:['target','do'],outs:['done','target']},
 killself:{cat:'Action',label:'Destroy self',icon:'☠️',ins:['do'],outs:['done']}};
// ---------- execution ----------
let FLOW_ACT=new Set();
const flowAdj=f=>{const v=f.v||0;if(f._av===v&&f._ad)return f._ad;const ad=new Map();for(const l of f.links||[]){const k=l.a[0]+'|'+l.a[1];(ad.get(k)||ad.set(k,[]).get(k)).push([l.b[0],l.b[1]])}f._ad=ad;f._av=v;return ad};
const flowNode=(f,id)=>f.nodes.find(n=>n.id===id);
const flowParam=(n,k)=>{const P=FLOW_NODES[n.type].params;return n.p&&n.p[k]!=null?n.p[k]:P[k].def};
function flowRun(o,f,st,entry,port,tgt,val,depth){const ad=flowAdj(f);let steps=0;const hit=[];
 const go=(nid,p,t,v)=>{const q=ad.get(nid+'|'+p);if(q)for(const[b,bp]of q)stack.push([b,bp,t,v,depth+1])};
 const stack=entry?[[entry,port,tgt,val,0]]:[];
 while(stack.length){if(++steps>64||depth>8)break;
  const[nid,pin,t,v,d]=stack.pop();const n=flowNode(f,nid);if(!n)continue;const nd=FLOW_NODES[n.type];hit.push(nid);
  if(nd.ins.length&&!pin)continue;   // input required but the chain did not arrive through it (unconnected input)
  const out=p=>go(nid,p,t,v);
  switch(n.type){
   case'start':case'damaged':out('then');break;
   case'tick':out('then');break;
   case'see':out('then');go(nid,'target',t,v);break;
   case'branch':out(v?'true':'false');break;
   case'wait':st.wt={until:st.t+ +flowParam(n,'sec'),node:nid};return hit;   // chain pauses here
   case'dist':{if(t&&!t.dead&&Math.hypot(t.x-o.x,t.z-o.z)< +flowParam(n,'max')){go(nid,'yes',t,1);go(nid,'target',t,1)}break}
   case'hastag':{if(t&&!t.dead&&hasTag(t,''+flowParam(n,'tag'))){go(nid,'yes',t,1);go(nid,'target',t,1)}break}
   case'chance':{if(Math.random()*100< +flowParam(n,'pct'))go(nid,'yes',t,1);break}
   case'hplow':{const hp=o.hp!=null?o.hp:(o.comps.hp||0);if(hp< (o.comps.hp||10)*flowParam(n,'pct')/100)go(nid,'yes',t,1);break}
   case'move':{if(!t||t.dead)break;st.mv={node:nid,target:t,speed:+flowParam(n,'speed'),stop:+flowParam(n,'stop')};return hit}   // resumes from 'done' when arrived
   case'collect':{if(t&&!t.dead&&t.comps.resource&&Math.hypot(t.x-o.x,t.z-o.z)<2.2){const r=t.comps.resource;   // the wood itself is granted by destroy() (resource drop); collect only adds to a Storage capability
     if(o.comps.storage)o.comps.storage.wood=(o.comps.storage.wood||0)+(r.kind==='wood'?r.amount|0:0);destroy(t);go(nid,'done',null,1)}break}
   case'attack':{if(t&&!t.dead&&Math.hypot(t.x-o.x,t.z-o.z)<2.1){const dx=(t.x-o.x)||1,dz=t.z-o.z;o.kick=.35;bulletHit(t,dx,dz,+flowParam(n,'dmg'));noise(o.x,o.z,9);go(nid,'done',t,1)}break}
   case'shoot':{if(t&&!t.dead&&o.rb&&W){const dx=t.x-o.x,dz=t.z-o.z,dd=Math.hypot(dx,dz)||1,sx=dx/dd,sz=dz/dd;
     shoot(o.x+sx*.6,1.05,o.z+sz*.6,sx,sz,Math.max(.5,dd-.8),{color:0xffd27a,spd:75,onHit:()=>{if(!t.dead)bulletHit(t,sx,sz,+flowParam(n,'dmg'))}});noise(o.x,o.z,12);go(nid,'done',t,1)}break}
   case'store':{if(o.comps.storage){o.comps.storage.wood=(o.comps.storage.wood||0)+(+flowParam(n,'wood')|0)}go(nid,'done',t,1);break}
   case'spawn':{const ty=''+flowParam(n,'type');if(make){const s=make(ty,o.x+ +flowParam(n,'ox'),o.z+ +flowParam(n,'oz'),Math.random()*360|0,1);if(s&&W&&typeof addBody==='function'){addBody(s);if(spawned)spawned.push(s)}}go(nid,'done',t,1);break}
   case'log':{if(window.CONSOLE_LOG)CONSOLE_LOG('info','Flow · '+(o.comps.name||o.type)+': '+flowParam(n,'text'));go(nid,'done',t,1);break}
   case'destroy':{if(t&&!t.dead)destroy(t);go(nid,'done',null,1);break}
   case'killself':{if(!o.dead)destroy(o);go(nid,'done',t,1);break}
   default:break}
 }
 return hit}
function flowResume(o,f,st,dt){   // a paused chain (move/wait) continues from its node output
 const ad=flowAdj(f);
 if(st.mv){const n=flowNode(f,st.mv.node),t=st.mv.target;if(!n||!t||t.dead){st.mv=null;return}
  const dx=t.x-o.x,dz=t.z-o.z,d=Math.hypot(dx,dz)||1,sp=st.mv.speed;
  if(d<=st.mv.stop){st.mv=null;o.rot=Math.atan2(dx,dz)*180/Math.PI;
   const q=ad.get(n.id+'|done');if(q)for(const[b,bp]of q)flowRun(o,f,st,b,bp,t,1,0);return}
  o.rot=Math.atan2(dx,dz)*180/Math.PI;
  if(o.rb&&typeof steer==='function')steer(o,dx/d*sp,dz/d*sp,6,dt);
  else{o.x+=dx/d*sp*dt;o.z+=dz/d*sp*dt;apply(o)}}
 if(st.wt&&st.t>=st.wt.until){const n=flowNode(f,st.wt.node);st.wt=null;if(n){const q=ad.get(n.id+'|then');if(q)for(const[b,bp]of q)flowRun(o,f,st,b,bp,null,1,0)}}}
const flowTick=window.flowTick=function(dt){FLOW_ACT=new Set();
 for(const o of objs){if(o.dead)continue;const fn=o.comps.flow;if(!fn)continue;const f=flowByName(fn);if(!f||!f.nodes.length)continue;
  const st=o.flowSt||(o.flowSt={});st.t=(st.t||0)+dt;flowResume(o,f,st,dt);
  if(o.dead)continue;
  for(const n of f.nodes){const nd=FLOW_NODES[n.type];if(!nd||nd.cat!=='Event')continue;
   if(n.type==='start'){if(!st.started){st.started=1;FLOW_ACT=new Set([...FLOW_ACT,...flowRun(o,f,st,n.id,'then',null,1,0)]);if(o.dead)break}}
   else if(n.type==='tick'){const ev=+flowParam(n,'every');if(st.tk==null||st.tk<=0){st.tk=ev;FLOW_ACT=new Set([...FLOW_ACT,...flowRun(o,f,st,n.id,'then',null,1,0)]);if(o.dead)break}else st.tk-=dt}
   else if(n.type==='see'){st.seeCd=(st.seeCd||0)-dt;if(st.seeCd<=0){st.seeCd=.5;const tag=''+flowParam(n,'tag'),rg=+flowParam(n,'range');
     let best=null,bd=1e9;for(const t of objs){if(t===o||t.dead||!hasTag(t,tag))continue;const q=Math.hypot(t.x-o.x,t.z-o.z);if(q<rg&&q<bd){bd=q;best=t}}
     if(best){o.rot=Math.atan2(best.x-o.x,best.z-o.z)*180/Math.PI;FLOW_ACT=new Set([...FLOW_ACT,...flowRun(o,f,st,n.id,'then',best,1,0)])}}}
   else if(n.type==='damaged'){const hit=(o.hitT||0)>0;if(hit&&!st.wasHit)FLOW_ACT=new Set([...FLOW_ACT,...flowRun(o,f,st,n.id,'then',null,1,0)]);st.wasHit=hit}}
  if(!st.mv&&!st.wt&&!st.started&&!st.tk&&!st.seeCd)st.t=0}}
