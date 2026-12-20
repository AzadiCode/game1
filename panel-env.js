// PANEL: ENVIRONMENT (R28) — adopts the static #envp markup (time of day, exposure, shadows, play day/night options) into the dock system; engine bindings stay in ui-inspector.js (envUI).
// needs: EDSH, $ (the env element ids must keep working)
(function(){if(PLAY_ONLY)return;
EDSH.register({id:'env',title:'Environment',dock:'right',order:25,open:false,icon:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
 build(el){const p=EDSH.adopt('#envp');if(!p)return;p.style.display='block';p.classList.remove('gl');   // R30: was '' -> CSS '#envp{display:none}' kept the adopted panel EMPTY
  const x=p.querySelector('#envx');if(x)x.onclick=()=>EDSH.close('env');
  el.append(p)},
 show(){if(typeof envUI==='function')envUI()}});
})();
