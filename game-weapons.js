// GAME WEAPONS: weapon table `WPN`, `weaponOf`.
// R15: weapons. std = the old single shot. ak = full-auto bursts, 30-round mag, reload 2.3 s. colt = semi-auto pistol, 12-round mag, reload 1.6 s. Per-unit ammo in w.ammo / reload timer w.rld
const WPN={std:{},ak:{mag:30,cd:[.085,.1],burst:[3,6],pause:[.35,.6],reload:2.3,spread:.09,dmg:.55,spd:85,color:0xffc860,fl:.6},colt:{mag:12,cd:[.4,.55],reload:1.6,spread:.04,dmg:1,spd:70,color:0xffe9a8,fl:.7}};
const weaponOf=o=>(o.comps.brain&&o.comps.brain.weapon)||(o.type==='a:soldier-ak'?'ak':o.type==='a:soldier-colt'?'colt':'std');
