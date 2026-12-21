/* Shared appearance and desktop navigation for the existing workspace. */
(()=>{
 const root=document.documentElement;
 const appMode=matchMedia('(display-mode:standalone)');
 const touchMode=matchMedia('(pointer:coarse)');
 function platform(){
  const mobile=/Android|iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  root.dataset.platform=mobile||touchMode.matches||appMode.matches||navigator.standalone===true?'app':'desktop';
 }
 platform();appMode.addEventListener('change',platform);touchMode.addEventListener('change',platform);
 const atmosphere=document.createElement('div');
 atmosphere.className='workspace-atmosphere';atmosphere.setAttribute('aria-hidden','true');
 for(let i=0;i<4;i++)atmosphere.append(document.createElement('span'));
 document.body.prepend(atmosphere);
 const defaults={theme:"professional",position:"top",collapsed:false};
 function apply(value={}){
  value=value||{};
  root.dataset.world=["organic","professional","glass","futuristic"].includes(value.theme)?value.theme:defaults.theme;
  if(typeof serverReady!=='undefined'&&serverReady){try{localStorage.setItem('hbl-startup-world',root.dataset.world);}catch(_){}}
  root.dataset.dock=["top","bottom","left","right"].includes(value.position)?value.position:"top";
  root.dataset.compact=String(value.collapsed===true);
  const toggle=document.querySelector("#workspaceNav [data-action=fold]");
  if(toggle){
   toggle.setAttribute("aria-expanded",String(value.collapsed!==true));
   const label=value.collapsed?"Navigation ausklappen":"Navigation einklappen";
   toggle.title=label;toggle.setAttribute("aria-label",label);
  }
 }
 function change(patch){
  if(!serverReady)return;
  prepDone.__workspace={...defaults,...prepDone.__workspace,...patch};
  apply(prepDone.__workspace);savePrepFile().catch(()=>{});
 }
 window.hblWorkspace={apply,change};
 apply(typeof prepDone==="object"?prepDone.__workspace:defaults);
 const nav=document.createElement("nav");
 nav.id="workspaceNav";nav.setAttribute("aria-label","Hauptnavigation");
 const items=[
  ["home","Dashboard"],["unterricht","Heute"],["aufgaben","Aufgaben"],
  ["mitarbeit","Kurse"],["stundenplan","Stundenplan"],["kalender","Kalender"],
  ["plus","Neu"],["search","Suche"],["chat","Chat"],["account","Konto"],["settings","Einstellungen"],["fold","Menü"]
 ];
 function active(key){
  for(const button of nav.children){
   if(button.dataset.action===key)button.setAttribute("aria-current","location");
   else button.removeAttribute("aria-current");
  }
 }
 function route(){active(new URLSearchParams(location.search).has("kalender")?"kalender":/[?&](kurs|mitarbeit|noten)=/.test(location.search)?"mitarbeit":"home");}
 for(const [key,label] of items){
  const button=document.createElement("button");button.type="button";button.title=label;
  button.dataset.action=key;button.setAttribute("aria-label",label);
  const glyph=document.createElement("span");glyph.append(window.hblNavIcon(key));glyph.setAttribute("aria-hidden","true");
  const text=document.createElement("span");text.className="workspace-label";text.textContent=label;
  button.append(glyph,text);nav.append(button);
  button.onclick=()=>{
   if(key==="fold"){change({collapsed:root.dataset.compact!=="true"});return;}
   if(key==="kalender"){window.hblNavigate("?kalender");return;}
   if(key==="settings"){window.openMeinHbl();return;}
   if(key==="plus")return window.HblActions.createMenu();
   if(key==="search")return window.HblSearch.open();
   if(key==="chat"){document.getElementById("hblQChat")?.click();return;}
   if(key==="account"){window.openMeinHbl?.();document.querySelector("dialog.mein-hbl [data-account]")?.click();return;}
   window.hblNavigate("./");
   requestAnimationFrame(()=>{
    if(key==="home"){window.scrollTo({top:0,behavior:"instant"});active(key);return;}
    const tile=hblTileById(key);
    if(tile&&!tile.hidden&&window.HblMini?.open(key,false)){active(key);return;}
    if(!tile||tile.hidden){window.openMeinHbl();document.querySelector(".mein-hbl [data-tiles]")?.click();return;}
    if(tile.classList.contains("tile-collapsed"))hblSetTileFold(tile,false,true);
    window.HblMini?.remember(key);
    tile.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});
    active(key);
   });
  };
 }
 document.body.append(nav);apply(prepDone.__workspace);route();
 window.addEventListener("hbl-route-changed",route);
})();
