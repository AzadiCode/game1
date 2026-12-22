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
function postWalk(w){const t=w.post;if(!stairOf(t))return{x:0,z:0};const P=stairFoot(t),dx=P.x-w.x,dz=P.z-w.z,d=Math.hypot(dx,dz)||1,a=Math.min(1,.3+d/1.5);return{x:dx/d*2.6*a,z:dz/d*2.6*a}}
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
 if(w.pst==='go'){w.gt=(w.gt||0)+dt;const df=Math.hypot(F.x-w.x,F.z-w.z);
  if(w.gt>25){w.gt=0;w.direct=0;grNormal(w);w.post=null;w.pst=null;continue}
  if(!w.direct&&w.gt>3&&df<3.5){w.direct=1;try{w.rb.collider(0).setSensor(true)}catch(e){}}   // wall hugging the stair foot: walk straight in
  if(df<.35){w.pst='up';w.pd=0;w.direct=0;try{w.rb.collider(0).setSensor(true);w.rb.setGravityScale(0,true)}catch(e){}}continue}
 // on the stairs: one real path foot -> flights -> landing -> deck, at walking speed
 const D=deckPos(t,w.slot),path=stairPts(S).map(p=>Object.assign(toWorld(t,p),{y:p.y}));path.push(Object.assign(toWorld(t,{x:-.8,z:.75}),{y:S.fl}),{x:D.x,z:D.z,y:S.fl});
 const len=path.slice(1).map((p,i)=>Math.hypot(p.x-path[i].x,p.y-path[i].y,p.z-path[i].z)),L=len.reduce((a,b)=>a+b,0),ox=w.x,oz=w.z;
 if(w.pst==='up'){const queued=crewOf(t).some(u=>u&&u!==w&&u.pst==='up'&&u.pd>w.pd&&u.pd-w.pd<.8);if(!queued)w.pd+=1.3*dt;if(w.pd>=L){w.pst='on';w.pd=L}}
 else if(w.pst==='down'){w.pd=Math.min(w.pd,L)-1.45*dt}
 let x=D.x,y=S.fl,z=D.z;
 if(w.pst==='on'){const gx=D.x-w.x,gz=D.z-w.z,g=Math.hypot(gx,gz),m=g>0?Math.min(1,1.2*dt/g):0;x=w.x+gx*m;z=w.z+gz*m}
 else{let r=Math.max(0,w.pd),i=0;while(i<len.length-1&&r>len[i])r-=len[i++];const A=path[i],E=path[i+1],k=Math.min(1,r/(len[i]||1));x=A.x+(E.x-A.x)*k;y=A.y+(E.y-A.y)*k;z=A.z+(E.z-A.z)*k}
 if(w.rb){w.rb.setTranslation({x,y:y+(w.oy||.9),z},true);w.rb.setLinvel({x:0,y:0,z:0},true)}
 w.x=x;w.z=z;w.gy=y;w.vx=(x-ox)/(dt||1);w.vz=(z-oz)/(dt||1);
 if(Math.hypot(w.vx,w.vz)>.3)w.rot=Math.atan2(w.vx,w.vz)*180/Math.PI;else if(w.pst==='on'&&!w.slot){w.rot=D.g*180/Math.PI;if(w.vy!==undefined)w.vy=w.rot}
 if(w.pst==='down'&&w.pd<=0){grNormal(w);w.pst=null;w.post=null;w.vx=w.vz=0;const n=w.next;w.next=null;if(n&&stairOf(n))takePost(w,n)}}}
