// GAME GARRISON (R33): soldiers climb a tower's stairs and defend from the top. Stairs geometry/heights live in window.STAIR (world-structures.js).
// provides: stairOf, towerRotFor, takePost, leavePost, freePostFor, garrisonCmd, postWalk, garrisonTick, GAR_RANGE | needs: objs, roleOf, issue, core, W, hypot
// Per-unit state: w.post (tower), w.pst = 'go' (walking to the stairs foot) | 'up' | 'on' (standing on top, shooting) | 'down'; w.gy = height above ground (for rings / muzzle).
// R34: per tower t.crew = [gunner, rifle, rifle]; w.slot = his place. Towers never shoot by themselves: only the mounted gun, and only with a gunner on top.
const GAR_RANGE=3,CREW=3,GUN={range:12,cd:.22,dmg:.55};
const stairOf=t=>(t&&!t.dead&&window.STAIR&&STAIR[t.type])||null;
const isRanged=u=>((u.comps.brain&&u.comps.brain.style)||'ranged')==='ranged';
function towerRotFor(x,z){const c=core||player;if(!c)return 45;const a=Math.atan2(c.x-x,c.z-z),n=Math.round((a-Math.PI/4)/(Math.PI/2));return(((n*90+45)%360)+360)%360}   // stairs start faces the base, always on a diagonal
function crewOf(t){const c=t.crew||(t.crew=[null,null,null]);for(let i=0;i<CREW;i++)if(c[i]&&(c[i].dead||c[i].post!==t||c[i].slot!==i))c[i]=null;return c}
const toWorld=(t,p)=>{const a=t.rot*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return{x:t.x+p.x*c+p.z*s,z:t.z-p.x*s+p.z*c}};
const stairFoot=t=>toWorld(t,stairPts(stairOf(t))[0]);
function deckPos(t,i){const g=t.aim===undefined?t.rot*Math.PI/180+Math.PI:t.aim,a=g+[Math.PI,1.8,-1.8][i],r=i?.8:.55;return{x:t.x+Math.sin(a)*r,z:t.z+Math.cos(a)*r,g}}
function freePostFor(w,maxD){let best=null,bd=maxD||1e9;for(const t of objs){if(!stairOf(t))continue;const g=crewOf(t)[0];if(g&&g!==w)continue;const d=Math.hypot(t.x-w.x,t.z-w.z);if(d<bd){bd=d;best=t}}return best}   // automatic: only fills the GUN seat
function grNormal(w){if(w.rb){try{w.rb.collider(0).setSensor(false);w.rb.setGravityScale(1,true)}catch(e){}}w.gy=0}
function takePost(w,t){if(w.post===t)return;
 if(w.post){if(w.pst==='go'){w.post=null;w.pst=null}else{w.next=t;w.pst='down';return}}
 const i=crewOf(t).indexOf(null);if(i<0)return;
 t.crew[i]=w;w.slot=i;w.post=t;w.pst='go';w.gt=0;w.next=null;w.cmd=null;w.ctl=0;if(w.job){w.job.claimedBy=null;w.job=null}}
function leavePost(w){if(!w.post)return;w.next=null;if(w.pst==='go'){w.post=null;w.pst=null}else if(w.pst==='up'||w.pst==='on')w.pst='down'}
function postWalk(w){const t=w.post;if(!stairOf(t))return{x:0,z:0};const P=stairFoot(t),dx=P.x-w.x,dz=P.z-w.z,d=Math.hypot(dx,dz)||1,a=Math.min(1,.4+d/2);return{x:dx/d*4*a,z:dz/d*4*a}}
// player tapped a tower with units selected: up to 3 climb THAT tower, the rest fill the nearest towers with room
function garrisonCmd(t){const sol=selU.filter(u=>!u.dead&&u!==player&&roleOf(u)==='soldier'&&isRanged(u));
 if(!sol.length){issue(null,{x:t.x,z:t.z});return}
 const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);sol.sort((a,b)=>d(a,t)-d(b,t));
 const tws=objs.filter(o=>stairOf(o)&&d(o,t)<60).sort((a,b)=>d(a,t)-d(b,t));
 for(const u of sol){if(u.post===t){if(u.pst==='down'){u.pst='up';u.next=null}continue}const tw=tws.find(o=>crewOf(o).includes(null));if(tw&&u.post!==tw){takePost(u,tw)}}}
function gunTick(t,dt){const gun=t.mesh.getObjectByName('gun');if(!gun)return;const w=crewOf(t)[0],S=stairOf(t),base=t.rot*Math.PI/180;t.gcd=(t.gcd||0)-dt;
 if(!w||w.pst!=='on')return;
 w.shootCd=1;   // hands on the gun, not on his rifle
 let best=null,bd=GUN.range;for(const z of objs){if(z.dead||!z.rb||teamOf(z)!=='enemy')continue;const q=Math.hypot(z.x-t.x,z.z-t.z);if(q<bd){bd=q;best=z}}
 if(t.aim===undefined)t.aim=base+Math.PI;
 if(best){const to=Math.atan2(best.x-t.x,best.z-t.z),df=Math.atan2(Math.sin(to-t.aim),Math.cos(to-t.aim));t.aim+=Math.max(-3.5*dt,Math.min(3.5*dt,df));
  if(Math.abs(df)<.15&&t.gcd<=0){t.gcd=GUN.cd;const dx=(best.x-t.x)/bd,dz=(best.z-t.z)/bd,y=best.rb.translation().y,h=S.fl+1.13;
   shoot(t.x+dx,h,t.z+dz,dx,dz,Math.max(.1,bd-1),{sfx:'shot.mg',color:0xffc36a,spd:80,y1:y,onHit:()=>{if(!best.dead)bulletHit(best,dx,dz,GUN.dmg)}});
   pulse(t.x+dx*1.1,h,t.z+dz*1.1,{color:0xfff0c0,intensity:.9,range:8,dur:.06});noise(t.x,t.z,17);t.kick2=.09}}
 t.kick2=Math.max(0,(t.kick2||0)-dt*.8);gun.rotation.y=t.aim-base;gun.position.x=-Math.sin(t.aim-base)*t.kick2;gun.position.z=-Math.cos(t.aim-base)*t.kick2}
function garrisonTick(dt){for(const t of objs){if(!stairOf(t))continue;const c=crewOf(t);if(!c[0]){const u=c[1]||c[2];if(u&&u.pst==='on'){c[u.slot]=null;c[0]=u;u.slot=0}}gunTick(t,dt)}
 for(const w of objs){if(!w.pst)continue;const t=w.post;
 if(w.dead){w.pst=null;w.post=null;continue}
 if(!stairOf(t)){if(w.pst!=='go'){if(w.rb){const tr=w.rb.translation();w.rb.setTranslation({x:tr.x,y:(w.oy||.9)+.05,z:tr.z},true)}grNormal(w)}w.pst=null;w.post=null;w.next=null;continue}
 const S=stairOf(t),F=stairFoot(t),base=t.rot*Math.PI/180;
 if(w.pst==='go'){w.gt=(w.gt||0)+dt;if(w.gt>25){w.gt=0;w.post=null;w.pst=null;w.noPost=performance.now()+40000;continue}
  if(Math.hypot(F.x-w.x,F.z-w.z)<.8||Math.hypot(t.x-w.x,t.z-w.z)<2.7||(w.gt>6&&Math.hypot(t.x-w.x,t.z-w.z)<5)){w.pst='up';w.pt=0;w.fx0=w.x;w.fz0=w.z;if(w.rb){try{w.rb.collider(0).setSensor(true);w.rb.setGravityScale(0,true)}catch(e){}}}continue}
 if(w.pst==='up'){w.pt=Math.min(1,(w.pt||0)+dt/4.5);if(w.pt>=1)w.pst='on'}else if(w.pst==='down')w.pt=Math.max(0,(w.pt===undefined?1:w.pt)-dt/4);else w.pt=1;
 const k=w.pt,p=Math.min(1,k/.85),P=stairPts(S),n=p<P[1].t?0:p<P[2].t?1:2,m4=(p-P[n].t)/(P[n+1].t-P[n].t),A=toWorld(t,P[n]),E=toWorld(t,P[n+1]);let x=A.x+(E.x-A.x)*m4,z=A.z+(E.z-A.z)*m4;const y=P[n].y+(P[n+1].y-P[n].y)*m4+(w.oy||.9),D=deckPos(t,w.slot);
 if(k<.1&&w.pst==='up'){const m=k/.1;x=w.fx0+(x-w.fx0)*m;z=w.fz0+(z-w.fz0)*m}
 if(k>.85){const m=(k-.85)/.15;x+=(D.x-x)*m;z+=(D.z-z)*m}
 if(w.rb){w.rb.setTranslation({x,y,z},true);w.rb.setLinvel({x:0,y:0,z:0},true)}
 w.x=x;w.z=z;w.vx=w.vz=0;w.gy=y-(w.oy||.9);
 if(w.pst!=='on')w.rot=Math.atan2(E.x-A.x,E.z-A.z)*180/Math.PI+(w.pst==='up'?0:180);else if(!w.slot){w.rot=D.g*180/Math.PI;if(w.vy!==undefined)w.vy=w.rot}
 if(w.pst==='down'&&w.pt<=0){if(w.rb)w.rb.setTranslation({x:F.x,y:(w.oy||.9)+.05,z:F.z},true);grNormal(w);w.pst=null;w.post=null;const n=w.next;w.next=null;if(n&&stairOf(n))takePost(w,n)}}}
