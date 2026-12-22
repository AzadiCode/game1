// R42: PHONE LAYOUT (<820px). Tools = one horizontal strip above the dock, inspector/sheets = bottom sheets, scene stays visible.
(()=>{const s=document.createElement('style');s.textContent=`
@media (max-width:819px){
#gzm{top:auto;right:8px;left:8px;bottom:calc(var(--barh,64px) + 8px);flex-direction:row;overflow-x:auto;gap:4px;padding:6px;border-radius:16px;scrollbar-width:none}
#gzm .rb{width:44px;height:44px}#gzm .rb .ic{width:21px;height:21px}#gzm .sep{width:1px;height:28px;flex:none;align-self:center;margin:0 2px}
#gzm #ix{order:-1;position:sticky;left:0;background:var(--pn)}
#drawer{top:auto;left:8px;right:8px;width:auto;bottom:calc(var(--barh,64px) + 70px);border-radius:16px}
#drawer .sh-b{max-height:34dvh}#drawer .xr input,#drawer .xr>button{height:36px;font-size:13px}#drawer .l{font-size:13px}
#msg{left:8px;right:8px;max-width:none;text-align:center;font-size:12px;padding:6px 10px;transition:opacity .4s;pointer-events:auto}
#msg.faded{opacity:0;pointer-events:none}
#hint{top:calc(var(--sat) + 92px)}
#pb{flex-direction:row;left:8px;right:64px}#pb button{flex:1;padding:0 6px;height:46px}
#tb{gap:2px;padding:0 4px}#tb .tbi{min-width:36px;width:36px;height:40px}#bbrand{font-size:0;letter-spacing:0;gap:0}#bbrand .ic{font-size:16px}#snd{width:36px!important}#play{flex:none;padding-left:12px;padding-right:12px}
}
#snd{position:static!important;width:40px;height:40px;padding:0!important;flex:none}`;document.head.append(s);
const bar=document.getElementById('bar'),msg=document.getElementById('msg');
const fit=()=>document.documentElement.style.setProperty('--barh',(bar&&bar.offsetHeight&&bar.getBoundingClientRect().top>innerHeight/2?bar.offsetHeight+innerHeight-bar.getBoundingClientRect().bottom:8)+'px');
addEventListener('resize',fit);setInterval(fit,500);
// status text fades after 3 s so it stops covering the scene; errors and the live game HUD stay
let t;new MutationObserver(()=>{msg.classList.remove('faded');clearTimeout(t);if(!/Error|Survivors/.test(msg.textContent))t=setTimeout(()=>msg.classList.add('faded'),3000)}).observe(msg,{childList:true,characterData:true,subtree:true});
const snd=document.getElementById('snd'),play=document.getElementById('play');if(snd&&play)play.before(snd)})();
