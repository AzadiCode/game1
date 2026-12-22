// Natural motion: steering, hurt/knockback, fall animations, unit procedural animation
const angD=(a,b)=>((b-a+540)%360)-180,angLerp=(a,b,k)=>a+angD(a,b)*k,rnd=(a,b)=>a+Math.random()*(b-a);
function steer(o,dx,dz,rate,dt){const k=1-Math.exp(-rate*dt);o.vx=(o.vx||0)+(dx-(o.vx||0))*k;o.vz=(o.vz||0)+(dz-(o.vz||0))*k}
function flash(o,k){if(!o.mats){o.mats=[];o.mesh.traverse(m=>{const t=m.material;if(m.isMesh&&t&&!Array.isArray(t)&&t.emissive&&!t.userData.eye&&!(Array.isArray(o.mesh.userData.glow)?o.mesh.userData.glow:[o.mesh.userData.glow]).includes(m))o.mats.push(t)})}for(const t of o.mats){const b=t.userData.eb;if(k>0||!b)t.emissive.setRGB(k*.9,k*.12,k*.08);else t.emissive.copy(b)}}
function destroy(o){if(o.dead)return;o.dead=true;traitsOnDeath(o);
 if(o.comps.resource&&o.comps.resource.kind==='wood')wood+=o.comps.resource.amount|0;else if(!o.comps.resource&&o.type==='tree')wood+=3;   // R28 harvestable: the Resource capability drops its amount (legacy trees = 3 wood)
 if(o.flowSt)o.flowSt=null;o.fall=1;o.fs=o.mesh.scale.x;o.fdir=Math.random()<.5?-1:1;if(o.rb){W.removeRigidBody(o.rb);o.rb=null}}
// R40: calm soldier patrol: stroll to a point inside the base light, stop, glance around, move on
function patrol(w,dt){if(w.wait>0){w.wait-=dt;w.gl=(w.gl||0)-dt;if(w.gl<=0){w.gl=rnd(1.2,2.8);w.look={x:w.x+rnd(-5,5),z:w.z+rnd(-5,5)}}return null}
 if(!w.pp){const a=rnd(0,6.283),r=safeR()*rnd(.25,.75);w.pp={x:core.x+Math.cos(a)*r,z:core.z+Math.sin(a)*r,t:9};w.spd=rnd(1,1.6)}
 const dx=w.pp.x-w.x,dz=w.pp.z-w.z,d=Math.hypot(dx,dz);w.pp.t-=dt;if(d<.6||w.pp.t<0){w.pp=null;w.wait=rnd(2,6);w.gl=0;return null}return{x:dx/d*w.spd,z:dz/d*w.spd}}
function kill(o){if(o.dead)return;destroy(o);kills++}
function fallAnim(o,dt){if(!(o.fall>0))return;const m=o.mesh,u=isUnit(o),D=u?.9:o.comps.struct?.75:.6;o.fall=Math.max(0,o.fall-dt/D);const p=1-o.fall,e=p*p,sh=1-Math.max(0,(p-.72)/.28);
 if(u)m.rotation.x=-1.45*Math.min(1,p*1.6);else if(o.type==='tree')m.rotation.z=1.5*e*o.fdir;else m.position.y=-1.1*e;
 m.scale.setScalar(Math.max(.001,o.fs*sh));if(!o.fall)m.visible=false}
function hurt(t,dmg,sx,sz){t.hp-=dmg;t.hitT=.25;const dx=t.x-sx,dz=t.z-sz,d=Math.hypot(dx,dz)||1;t.kbx=(t.kbx||0)+dx/d*2.4;t.kbz=(t.kbz||0)+dz/d*2.4;
 if(t.hp<=0){t.hp=0;destroy(t)}}
function bulletHit(o,dx,dz,d=1){o.hp-=d;o.hitT=.22;o.stun=Math.max(o.stun||0,.22*d);o.kbx=(o.kbx||0)+dx*1.8*d;o.kbz=(o.kbz||0)+dz*1.8*d;if(!o.tg){o.tg=player;o.notice=.1}if(o.hp<=0)kill(o)}
function noise(x,z,r){for(const o of objs){if(teamOf(o)!=='enemy'||o.dead||o.tg)continue;if(Math.hypot(o.x-x,o.z-z)<r)o.inv={x:x+rnd(-2,2),z:z+rnd(-2,2),t:7}}}
function animUnit(o,t,dt){const m=o.mesh,z=teamOf(o)==='enemy',sp=Math.hypot(o.vx||0,o.vz||0),mv=Math.min(1,sp/(o===player?5:3.2));
 if(o.vy===undefined)o.vy=o.rot;o.vy=angLerp(o.vy,o.rot,1-Math.exp(-(o===player?13:z?6.5:9)*dt));
 o.ph=(o.ph||o.id*1.7)+dt*(2.4+sp*(z?1.9:2.5));o.kick=(o.kick||0)*Math.exp(-8*dt);
 let lean=mv*(z?.2:.12)+o.kick+(z?.1:0),roll=Math.sin(o.ph)*(z?.13:.06)*mv,bob=Math.abs(Math.sin(o.ph))*(z?.05:.07)*mv,sc=1+.012*Math.sin(T*2.2+o.id*1.3);
 if(z){if(o.atkT>0)lean+=Math.sin((1-o.atkT/.38)*Math.PI)*.55;if(o.notice>0){lean-=.28;sc+=.06}}
 if(o.hitT>0){o.hitT-=dt;const h=Math.max(0,o.hitT)/.25;lean-=.3*h;flash(o,h);if(o.hitT<=0)flash(o,0)}
 if(o===player&&over){o.dp=Math.min(1,(o.dp||0)+dt*1.3);lean=-1.45*o.dp*o.dp;bob=0}
 m.position.set(t.x,t.y-o.oy+bob,t.z);m.rotation.set(lean,o.vy*Math.PI/180,roll);m.scale.set(o.s,o.s*sc,o.s)}
// R41: SAFE ZONE - one rule for every survivor without a player order. Size follows the base (farthest structure + 3), never beyond the fire light.
function safeR(){let e=0;for(const s of objs)if(!s.dead&&s.comps.struct&&teamOf(s)!=='enemy'){const d=Math.hypot(s.x-core.x,s.z-core.z);if(d<=fireR)e=Math.max(e,d)}return Math.max(8,Math.min(fireR,e+3))}
function holdZone(w,R){const dx=w.x-core.x,dz=w.z-core.z,d=Math.hypot(dx,dz);if(d<R-.8)return;const ux=dx/d,uz=dz/d,o=(w.vx||0)*ux+(w.vz||0)*uz;
 if(o>0){w.vx-=ux*o;w.vz-=uz*o}                       // never step further out
 if(d>R){const n=navTo(w,core.x+ux*(R-2),core.z+uz*(R-2))||{x:-ux,z:-uz};w.vx=n.x*2.6;w.vz=n.z*2.6;w.pp=null}}   // outside: walk back
let zoneLine=null;setInterval(()=>{if(!playing){if(zoneLine)zoneLine.visible=false;return}
 if(!zoneLine){const p=[];for(let i=0;i<96;i++){const a=i/96*6.2832;p.push(new THREE.Vector3(Math.cos(a),0,Math.sin(a)))}zoneLine=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:0xffc86a,transparent:true,opacity:.35}));S.add(zoneLine)}
 const r=safeR();zoneLine.visible=true;zoneLine.position.set(core.x,.06,core.z);zoneLine.scale.set(r,1,r)},250);
