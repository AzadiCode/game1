// GAME GARRISON (R33): soldiers climb a tower's stairs and defend from the top. Stairs geometry/heights live in window.STAIR (world-structures.js).
// provides: stairOf, towerRotFor, takePost, leavePost, freePostFor, garrisonCmd, postWalk, garrisonTick, GAR_RANGE | needs: objs, roleOf, issue, core, W, hypot
// Per-unit state: w.post (tower), w.pst = 'go' (walking to the stairs foot) | 'up' | 'on' (standing on top, shooting) | 'down'; w.gy = height above ground (for rings / muzzle).
// Per-tower: t.garr = the soldier that owns the post. ONE soldier per tower. Zombies can't reach him: they attack the tower instead (see zombie loop in game-runtime.js). Tower dies -> he drops to the ground.
const GAR_RANGE=3;   // extra shooting range from a tower top
const stairOf=t=>(t&&!t.dead&&window.STAIR&&STAIR[t.type])||null;
const isRanged=u=>((u.comps.brain&&u.comps.brain.style)||'ranged')==='ranged';
function towerRotFor(x,z){const c=core||player;if(!c)return 45;const a=Math.atan2(c.x-x,c.z-z),n=Math.round((a-Math.PI/4)/(Math.PI/2));return(((n*90+45)%360)+360)%360}   // stairs face the base, always on a diagonal (walls use the 4 axes)
function towerPts(t){const S=stairOf(t),a=t.rot*Math.PI/180,sx=Math.sin(a),sz=Math.cos(a);return{S,sx,sz,fx:t.x+sx*S.zs,fz:t.z+sz*S.zs,px:t.x+sx*S.p,pz:t.z+sz*S.p}}
function freePostFor(w,maxD,ex){let best=null,bd=maxD||1e9;for(const t of objs){if(!stairOf(t)||(ex&&ex.has(t)))continue;if(t.garr&&!t.garr.dead&&t.garr!==w)continue;const d=Math.hypot(t.x-w.x,t.z-w.z);if(d<bd){bd=d;best=t}}return best}
function grNormal(w){if(w.rb){try{w.rb.collider(0).setSensor(false);w.rb.setGravityScale(1,true)}catch(e){}}w.gy=0}
function takePost(w,t){if(w.post===t)return;
 if(w.post){if(w.pst==='go'){if(w.post.garr===w)w.post.garr=null;w.post=null;w.pst=null}else{w.next=t;if(w.pst==='up'||w.pst==='on')w.pst='down';return}}
 if(t.garr&&t.garr!==w&&!t.garr.dead)leavePost(t.garr);   // an explicit order wins over somebody's automatic post
 t.garr=w;w.post=t;w.pst='go';w.gt=0;w.next=null;w.cmd=null;w.ctl=0;if(w.job){w.job.claimedBy=null;w.job=null}}
function leavePost(w){if(!w.post)return;w.next=null;if(w.pst==='go'){if(w.post.garr===w)w.post.garr=null;w.post=null;w.pst=null}else if(w.pst==='up'||w.pst==='on')w.pst='down'}
function postWalk(w){const t=w.post;if(!stairOf(t))return{x:0,z:0};const P=towerPts(t),dx=P.fx-w.x,dz=P.fz-w.z,d=Math.hypot(dx,dz)||1,a=Math.min(1,.4+d/2);return{x:dx/d*4*a,z:dz/d*4*a}}
// player tapped a tower with units selected: the nearest soldier takes THAT tower, the others fill the nearest free towers
function garrisonCmd(t){const sol=selU.filter(u=>!u.dead&&u!==player&&roleOf(u)==='soldier'&&isRanged(u));
 if(!sol.length){issue(null,{x:t.x,z:t.z});return}
 sol.sort((a,b)=>Math.hypot(a.x-t.x,a.z-t.z)-Math.hypot(b.x-t.x,b.z-t.z));const used=new Set();
 sol.forEach((u,i)=>{const tw=i===0?t:freePostFor(u,60,used);if(tw){used.add(tw);takePost(u,tw)}});}
function garrisonTick(dt){for(const w of objs){if(!w.pst)continue;const t=w.post;
 if(w.dead){if(t&&t.garr===w)t.garr=null;w.pst=null;w.post=null;continue}
 if(!stairOf(t)){if(w.pst!=='go'&&w.rb){const tr=w.rb.translation();w.rb.setTranslation({x:tr.x,y:(w.oy||.9)+.05,z:tr.z},true)}if(w.pst!=='go')grNormal(w);w.pst=null;w.post=null;w.next=null;continue}
 if(t.garr!==w){if(w.pst==='go'){w.pst=null;w.post=null}else if(w.pst!=='down')w.pst='down'}   // somebody else took the post
 const P=towerPts(t),S=P.S;
 if(w.pst==='go'){w.gt=(w.gt||0)+dt;if(w.gt>25){w.gt=0;if(t.garr===w)t.garr=null;w.post=null;w.pst=null;w.noPost=performance.now()+40000;continue}   // can't get there (walled in?): give up, don't retry for 40 s
  if(Math.hypot(P.fx-w.x,P.fz-w.z)<.8){w.pst='up';w.pt=0;if(w.rb){try{w.rb.collider(0).setSensor(true);w.rb.setGravityScale(0,true)}catch(e){}}}continue}
 if(w.pst==='up'){w.pt=Math.min(1,(w.pt||0)+dt/1.7);if(w.pt>=1)w.pst='on'}else if(w.pst==='down')w.pt=Math.max(0,(w.pt===undefined?1:w.pt)-dt/1.4);else w.pt=1;
 const k=w.pt*w.pt*(3-2*w.pt),x=P.fx+(P.px-P.fx)*k,z=P.fz+(P.pz-P.fz)*k,y=S.fl*k+(w.oy||.9);
 if(w.rb){w.rb.setTranslation({x,y,z},true);w.rb.setLinvel({x:0,y:0,z:0},true)}
 w.x=x;w.z=z;w.vx=w.vz=0;w.gy=S.fl*k;
 if(w.pst!=='on'){w.rot=Math.atan2(P.sx,P.sz)*180/Math.PI+(w.pst==='up'?180:0)}   // walks up facing the tower, down facing out
 if(w.pst==='down'&&w.pt<=0){if(w.rb){w.rb.setTranslation({x:P.fx,y:(w.oy||.9)+.05,z:P.fz},true)}grNormal(w);if(t.garr===w)t.garr=null;w.pst=null;w.post=null;const n=w.next;w.next=null;if(n&&stairOf(n))takePost(w,n)}}}
