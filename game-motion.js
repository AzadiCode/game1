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
// R46: SAFE ZONE (invisible) = small circle at the fire PLUS a narrow strip from the fire to every own structure (walls, towers, castle).
const FIRE_R=5,NEAR=3;let zS=[],zT=-1e9;
function safeR(){return FIRE_R}
function zoneStructs(){const n=performance.now();if(n-zT>500){zT=n;zS=objs.filter(s=>!s.dead&&s.comps.struct&&teamOf(s)!=='enemy')}return zS}
// nearest allowed point: d<=0 means (x,z) is inside
function zoneAt(x,z){const ax=x-core.x,az=z-core.z;let l=Math.hypot(ax,az)||1,best={d:l-FIRE_R,x:core.x+ax/l*FIRE_R,z:core.z+az/l*FIRE_R};
 for(const s of zoneStructs()){if(best.d<=0)break;const bx=s.x-core.x,bz=s.z-core.z,t=Math.max(0,Math.min(1,(ax*bx+az*bz)/(bx*bx+bz*bz||1))),px=core.x+bx*t,pz=core.z+bz*t,e=Math.hypot(x-px,z-pz)||1;
  if(e-NEAR<best.d)best={d:e-NEAR,x:px+(x-px)/e*NEAR,z:pz+(z-pz)/e*NEAR}}return best}
// units keep personal space (uGrid lookup, so cost stays linear with many units)
let uGrid=new Map,gT=-1e9;const SP=1.3,uKey=(i,j)=>i*4096+j;
function spread(w,surv){const n=performance.now();if(n-gT>150){gT=n;uGrid=new Map;for(const u of surv){if(u.dead)continue;const k=uKey(Math.floor(u.x/SP),Math.floor(u.z/SP));let c=uGrid.get(k);if(!c)uGrid.set(k,c=[]);c.push(u)}}
 const i=Math.floor(w.x/SP),j=Math.floor(w.z/SP);let px=0,pz=0;
 for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const u of uGrid.get(uKey(i+a,j+b))||[]){if(u===w)continue;const dx=w.x-u.x,dz=w.z-u.z,d=Math.hypot(dx,dz);if(d<SP&&d>.01){const f=(SP-d)/SP/d;px+=dx*f;pz+=dz*f}}
 w.vx=(w.vx||0)+px*1.4;w.vz=(w.vz||0)+pz*1.4}
function holdZone(w){const p=zoneAt(w.x,w.z),ox=w.x-p.x,oz=w.z-p.z,l=Math.hypot(ox,oz)||1;
 if(p.d<=0){w.inZ=1;return}
 const ux=ox/l,uz=oz/l;
 if(w.inZ&&p.d<1){w.x=p.x;w.z=p.z;if(w.rb){const t=w.rb.translation();w.rb.setTranslation({x:p.x,y:t.y,z:p.z},true)}w.kbx=w.kbz=0;
  const o=(w.vx||0)*ux+(w.vz||0)*uz;if(o>0){w.vx-=ux*o;w.vz-=uz*o}return}
 const n=navTo(w,p.x-ux*.5,p.z-uz*.5)||{x:-ux,z:-uz};w.vx=n.x*2.6;w.vz=n.z*2.6;w.pp=null}
