/* App-Schnellzugriff im Querformat: Chat, Einstellungen und Sync-Ampel. */
(()=>{
"use strict";
const mq=matchMedia("(min-width:711px), (orientation:landscape)"),get=id=>document.getElementById(id);
const current=()=>window.hblCloudUser?.();
const key=()=> "hbl-quickbar-v1-"+(current()?.id||"local");
let box,handle,location=null,drag=null;
function read(){try{const v=JSON.parse(localStorage.getItem(key())||"null");return v&&typeof v==="object"?{x:Number.isFinite(v.x)?v.x:null,y:Number.isFinite(v.y)?v.y:null}:null}catch(_){return null}}
function save(){try{localStorage.setItem(key(),JSON.stringify({x:location?.x??null,y:location?.y??null}))}catch(_){}}
function clamp(x,y){return {x:Math.max(8,Math.min(Math.max(8,innerWidth-box.offsetWidth-8),x)),y:Math.max(8,Math.min(Math.max(8,innerHeight-box.offsetHeight-8),y))}}
function place(){
 if(!mq.matches||box?.hidden||!box.offsetWidth)return;
 const preferred=location?.x==null?{x:innerWidth-box.offsetWidth-20,y:8}:location;
 const point=clamp(preferred.x,preferred.y);
 const hero=document.querySelector('.wrapper > header > .hero,.personal-calendar-toolbar,#hblSchoolPage h1')?.getBoundingClientRect();
 if(hero&&point.x<hero.right&&point.x+box.offsetWidth>hero.left&&point.y<hero.bottom&&point.y+box.offsetHeight>hero.top){
  const above=hero.top-box.offsetHeight-8;
  const below=hero.bottom+8;
  point.y=above>=8?above:Math.min(innerHeight-box.offsetHeight-8,below);
 }
 box.style.left=point.x+'px';box.style.top=point.y+'px';
}
function chat(){const source=get("hblChatToggle"),badge=get("hblChatBadge"),out=get("hblQCount"),n=source&&!source.hidden&&badge&&!badge.hidden?badge.textContent.trim():"";out.hidden=!n;out.textContent=n;get("hblQChat").setAttribute("aria-label",n?"Chat: "+n+" ungelesen":"Kollegium-Chat")}
function openChat(){const button=get("hblChatToggle");if(button&&!button.hidden){button.click();return}if(!current())get("hblCloudLogin")?.click();else alert("Kollegium-Chat ist für dieses Konto nicht freigeschaltet.")}
function mount(){
 if(get("hblQuickbar"))return;
 box=document.createElement("aside");box.id="hblQuickbar";box.className="hbl-quickbar";box.setAttribute("aria-label","HBL-Schnellleiste");
 box.innerHTML='<div class="hbl-q-head"><button id="hblQGrip" type="button" aria-label="Schnellzugriff verschieben" title="Ziehen · Pfeiltasten: verschieben · Doppelklick: Position zurücksetzen"></button></div><div class="hbl-q-links"><button id="hblQChat" type="button" title="Kollegium-Chat"><span aria-hidden="true"></span><span>Chat</span><span id="hblQCount" class="hbl-q-badge" hidden></span></button><button id="hblQCalendar" type="button" title="Kalender" aria-label="Kalender"></button><button id="hblQSettings" type="button" aria-label="Einstellungen und Konto" title="Einstellungen · Konto"></button></div>';
 for(const [id,key] of [['Grip','grip'],['Calendar','kalender'],['Settings','settings'],['Chat','chat']]){
  const target=box.querySelector('#hblQ'+id+(id==='Chat'?' span:first-child':''));
  target.append(window.hblNavIcon(key));
 }
 const search=document.createElement('button');search.type='button';search.title='Suche';
 search.setAttribute('aria-label','Suche');search.append(window.hblNavIcon('search'));
 search.onclick=()=>window.HblSearch.open();box.querySelector('.hbl-q-links').append(search);
 const plus=document.createElement('button');plus.type='button';plus.title='Neu erstellen';
 plus.setAttribute('aria-label',plus.title);plus.append(window.hblNavIcon('plus'));
 plus.onclick=()=>window.HblActions.createMenu();search.before(plus);
 document.body.append(box);handle=get("hblQGrip");
 get("hblQCalendar").onclick=()=>window.hblNavigate("?kalender");
 get("hblQChat").setAttribute("aria-label","Chat");get("hblQChat").onclick=openChat;get("hblQSettings").onclick=()=>window.openMeinHbl?.();
 handle.addEventListener("dblclick",()=>{location=null;place();save()});
 handle.addEventListener("keydown",e=>{
  if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key))return;
  e.preventDefault();if(e.key==="Home"){location=null;place();save();return}
  const v=e.shiftKey?25:10,p={x:box.offsetLeft,y:box.offsetTop};
  location=clamp(p.x+(e.key==="ArrowLeft"?-v:e.key==="ArrowRight"?v:0),p.y+(e.key==="ArrowUp"?-v:e.key==="ArrowDown"?v:0));place();save();
 });
 handle.addEventListener("pointerdown",e=>{
  if(e.button!==0||!mq.matches)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:box.offsetLeft,startY:box.offsetTop};
  handle.setPointerCapture(e.pointerId);box.classList.add("hbl-q-dragging");
 });
 handle.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id)return;location=clamp(drag.startX+e.clientX-drag.x,drag.startY+e.clientY-drag.y);place()});
 function end(e){if(!drag||e.pointerId!==drag.id)return;drag=null;box.classList.remove("hbl-q-dragging");save()}
 handle.addEventListener("pointerup",end);handle.addEventListener("pointercancel",end);
 function restore(){const s=read();location=s;place();chat()}
 // Die Cloud-Anmeldung ist asynchron. Bis sie den aktiven Benutzer bestätigt,
 // darf die Leiste ihre vorläufige "local"-Position oben rechts NICHT zeigen.
 function reveal(){restore();box.classList.add("hbl-q-ready");}
 restore();
 window.addEventListener("hbl-cloud-status",reveal);
 // Falls die Anmeldung bereits vor dem Mounten fertig war, direkt anzeigen.
 if(current()||!window.hblCloudClient)reveal();
 // Bei einem Netzwerk-/Authentifizierungsfehler bleibt die Bedienung erreichbar.
 // Die Position wird erneut aus der dann bekannten Benutzerkennung gelesen.
 else setTimeout(()=>{if(!box.classList.contains("hbl-q-ready"))reveal();},6000);
 window.addEventListener("hbl-route-changed",place);
  window.addEventListener("hbl-chat-access-changed",chat);
 const controls=document.querySelector("#hblCloudControls .hbl-cloud-actions");
 if(controls)new MutationObserver(chat).observe(controls,{subtree:true,attributes:true,attributeFilter:["hidden"],characterData:true,childList:true});
 window.addEventListener("hbl-sync-mounted",place);
 window.addEventListener("scroll",place,{passive:true});
 window.addEventListener("resize",place);mq.addEventListener("change",place);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();
