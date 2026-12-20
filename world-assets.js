// WORLD ASSETS: GLB loader (`register`), imported-model normalisation, procedural guns, built-in weapon characters (`addWeaponAssets`).
const loader=new THREE.GLTFLoader();
function register(name,buf,builtin){return new Promise((res,rej)=>loader.parse(buf.slice(0),'',g=>{assets[name]={buf,builtin,proto:norm(g.scene),clips:g.animations.length};
 if(![...$('asel').options].some(o=>o.value===name))$('asel').add(new Option(name+(g.animations.length?` (${g.animations.length} clips)`:''),name));res()},rej))}
// R15: extra soldier characters (same GLB model + a procedural gun), each its own entry in the asset picker: AK = rapid bursts + mag reload, Colt = pistol + mag reload
function gunMesh(kind){const g=new THREE.Group(),dark=M(0x2b2b2b),wood=M(0x6b4a2b);
 const add=(geo,mat,x,y,z,rx)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(rx)m.rotation.x=rx;m.castShadow=true;g.add(m)};
 if(kind==='ak'){add(new THREE.BoxGeometry(.06,.09,.5),dark,0,0,.1);add(new THREE.BoxGeometry(.04,.04,.28),dark,0,.01,.5);add(new THREE.BoxGeometry(.05,.1,.2),wood,0,-.02,-.18);add(new THREE.BoxGeometry(.045,.2,.08),dark,0,-.13,.15,.3)}
 else{add(new THREE.BoxGeometry(.05,.07,.22),dark,0,0,.05);add(new THREE.BoxGeometry(.05,.13,.06),dark,0,-.09,-.03,-.25)}
 g.position.set(.2,.85,.3);return g}
function addWeaponAssets(){const b=assets.soldier;if(!b)return;
 for(const [name,label,kind] of [['soldier-ak','soldier · AK (rapid fire, reloads)','ak'],['soldier-colt','soldier · Colt (pistol, reloads)','colt']]){
  const g=new THREE.Group();g.add(b.proto.clone(true));g.add(gunMesh(kind));assets[name]={buf:null,builtin:true,proto:g,clips:0};
  if(![...$('asel').options].some(o=>o.value===name))$('asel').add(new Option(label,name))}}
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;

