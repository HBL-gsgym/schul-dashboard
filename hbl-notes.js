(()=>{
'use strict';
const book=document.createElement('dialog');
book.id='hblNotebook';
book.setAttribute('aria-label','Mein Notizbuch');
book.innerHTML=`
<div class="nb-head" role="group" aria-label="Notizbuch">
<button data-back aria-label="Alle Notizen" title="Alle Notizen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
<button type="button" data-save-now hidden>Speichern</button><strong>Mein Notizbuch</strong>
<input data-title aria-label="Titel" maxlength="120" placeholder="Ohne Titel">
<input data-folder aria-label="Ordner" list="noteFolders" maxlength="60" placeholder="Ordner">
<datalist id="noteFolders"></datalist>
<small role="status"></small><button data-full aria-label="Vollbild" title="Vollbild"><svg viewBox="0 0 24 24" aria-hidden="true">
<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>
<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/></svg></button>
<button data-close aria-label="Schließen" title="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>
<section data-library>
<h2>Neue Notiz</h2>
<div class="nb-row"><button data-new="portrait">▯ A4 Hochformat</button><button data-new="landscape">▭ A4 Querformat</button><button data-new="free">∞ Endlose Leinwand</button></div>
<button data-new="minutes">+ Protokoll</button><h2>Alle Dokumente</h2>
<input type="search" placeholder="Titel, Text oder Ordner suchen" aria-label="Notizen suchen">
<select aria-label="Dokumente filtern" data-filter><option value="">Alle</option><option value="pin">★ Favoriten</option><option value="draft">Entwürfe</option><option value="minutes">Protokolle</option><option value="notes">Notizen</option></select>
<select aria-label="Ordner filtern" data-folders><option value="">Alle Ordner</option></select>
<div data-list></div></section>
<section data-plain hidden><p hidden>Diese Notiz kannst du im Expertenmodus öffnen.</p><textarea aria-label="Notiztext" rows="10"></textarea></section>
<section data-minutes hidden></section>
<section data-editor hidden>
<div class="nb-row" data-tools><button data-return hidden>✓ Fertig</button>
<select aria-label="Werkzeug" data-tool><option value="pen">Stift</option><option value="marker">Textmarker</option><option value="erase">Radierer</option><option value="text">Text</option><option value="pan">Verschieben</option></select>
<input type="color" aria-label="Farbe" value="#213a62">
<input type="range" aria-label="Strichstärke" min="1" max="10" value="3">
<button data-undo aria-label="Rückgängig" title="Rückgängig">↶</button>
<button data-redo aria-label="Wiederholen" title="Wiederholen">↷</button>
<span data-colors></span>
<select aria-label="Papier" data-paper><option value="lines">Liniert</option><option value="grid">Kariert</option><option value="dots">Gepunktet</option><option value="plain">Blanko</option></select>
<label><input type="checkbox" data-pen> Nur Stift</label>
</div>
<canvas aria-label="Schreibfläche"></canvas>
<footer><span data-pages><button data-prev aria-label="Vorige Seite">‹</button><output></output><button data-next aria-label="Nächste Seite">›</button><button data-add>+ Seite</button></span>
<button data-minus aria-label="Verkleinern">−</button><button data-fit title="Ansicht einpassen"></button><button data-plus aria-label="Vergrößern">+</button></footer>
</section>`;
document.body.append(book);
const $=q=>book.querySelector(q), canvas=$('canvas'), ctx=canvas.getContext('2d');
const tool=$('[data-tool]'), color=$('[type=color]'), title=$('[data-title]'), folder=$('[data-folder]');
const account=()=>window.hblCloudUser?.()?.id;
const store=window.HblDocuments;
const notes=()=>store.items;
let hits=[],searchTimer,request=0;
function showStatus(){
 if(!failed)$('small').textContent=store.status?.message||window.hblSyncState?.message||'';
}
function withContent(n,fn){
 const token=++request;
 if(n.pages){fn(n);return;}
 $('small').textContent='Dokument wird geladen …';
 void store.load(n).then(value=>{
  if(token!==request||!value||!notes().includes(value))return;
  showStatus();fn(value);
 });
}
let owner,note,page=0,zoom=1,x=0,y=0,w,h,stroke,gesture,failed=false;
const pointers=new Map(),history=[],redo=[];
const items=()=>note.pages[page];
const size=()=>note.minutes?[794,320]:note.format==='free'?null:note.format==='portrait'?[794,1123]:[1123,794];
const visibleNote=n=>window.hblFeatureEnabled('notes')&&(!window.hblIsBasic()||(!n.minutes&&n.format==='portrait'));
function list(){
 const recent=document.querySelector('.hbl-notes [data-recent]');
 recent?.replaceChildren();
 $('[data-list]').replaceChildren();
 $('#noteFolders').replaceChildren();
 if(!owner||document.documentElement.dataset.access!=='ready')return;
 const query=$('[type=search]').value.toLowerCase();
 const folders=new Set();
 const filter=window.hblIsBasic()?'':$('[data-filter]').value,select=$('[data-folders]');
 const sorted=notes().filter(visibleNote).reverse().sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.time-a.time);
 for(const n of sorted)if(n.folder)folders.add(n.folder);
 const previous=select.value;
 select.replaceChildren(new Option('Alle Ordner',''));
 for(const f of folders)select.append(new Option(f,f));
 select.value=folders.has(previous)?previous:'';
 select.hidden=!folders.size;
 sorted.forEach((n,i)=>{

  const b=document.createElement('button');
  b.textContent=(n.pinned?'★ ':'')+(n.minutes?'Protokoll · ':'')+(n.title||'Ohne Titel');
  b.onclick=()=>withContent(n,open);
  if(i<3&&recent){
   const link=b.cloneNode(true);
   link.onclick=b.onclick;
   const stamp=document.createElement('small');
   const today=new Date(),date=new Date(n.time);
   stamp.textContent=[n.minutes?(n.minutes.done?'Abgeschlossen':'Entwurf'):'',date.toDateString()===today.toDateString()?'Heute':date.toLocaleDateString('de-DE')].filter(Boolean).join(' · ');
   link.append(stamp);recent.append(link);
  }
  if((select.value&&n.folder!==select.value)||(filter==='pin'&&!n.pinned)||
   (filter==='draft'&&(!n.minutes||n.minutes.done))||(filter==='minutes'&&!n.minutes)||(filter==='notes'&&n.minutes))return;
  if(query&&!hits.includes(n.id)&&!(n.title+' '+n.folder+' '+(n.minutes?JSON.stringify(n.minutes):'')).toLowerCase().includes(query)&&
   !n.pages?.some(p=>p.some(a=>a.text?.toLowerCase().includes(query))))return;
  const detail=document.createElement('small');
  detail.textContent=[n.folder,n.minutes?(n.minutes.done?'Abgeschlossen':'Entwurf'):n.format==='free'?'∞ Leinwand':(n.pages?.length??n.pageCount)+' S. · A4',new Date(n.time).toLocaleDateString('de-DE')].filter(Boolean).join(' · ');
  b.append(detail);
  const row=document.createElement('div'),menu=document.createElement('details');
  row.className='nb-document';
  const actions=document.createElement('summary');
  actions.textContent='•••';actions.setAttribute('aria-label','Aktionen für '+(n.title||'Ohne Titel'));
  menu.append(actions);
  function action(label,fn){
   const el=document.createElement('button');el.textContent=label;
   el.onclick=()=>{
    if(!owner||owner!==account()||!notes().includes(n)||!serverReady)return;
    menu.open=false;withContent(n,fn);
   };
   menu.append(el);
  }
  action(n.pinned?'Favorit lösen':'★ Anheften',()=>{n.pinned=!n.pinned;persist(n);list();});
  action('Umbenennen',()=>{
   const value=prompt('Neuer Titel',n.title);
   if(value?.trim()){n.title=value.trim().slice(0,120);persist(n);list();}
  });
  action('Duplizieren',()=>{
   const copy=structuredClone(n);
   copy.id=crypto.randomUUID();copy.pinned=false;copy.title=('Kopie · '+(n.title||'Ohne Titel')).slice(0,120);
   if(copy.minutes)copy.minutes.done=false;
   notes().push(copy);open(copy);save();
  });
  action('Löschen',()=>askDelete(n));
  row.append(b,menu);$('[data-list]').append(row);
 });
 folders.forEach(f=>$('#noteFolders').append(new Option(f,f)));
 if(!$('[data-list]').childElementCount)$('[data-list]').textContent=(query||filter||select.value)?'Keine Treffer':'Deine erste Notiz kannst du oben anlegen.';
}
const saveButton=$('[data-save-now]');
let feedbackTimer;
function feedback(message,problem=false){
 let el=$('[data-notice]');
 if(!el){
  el=document.createElement('div');el.dataset.notice='';el.setAttribute('role','status');book.append(el);
 }
 el.hidden=false;el.textContent=message;el.classList.toggle('problem',problem);
 clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>{el.hidden=true;},problem?5200:2400);
}
async function confirmWrite(n,deleted=false,offer,index,token){
 const user=owner,id=n.id;
 const ok=!failed&&await store.saveNow(id);
 if(!user||user!==account())return;
 if(ok&&deleted&&offer&&store.canRestore(n.id,token)){
  offer(n.minutes?'Protokoll gelöscht':'Notiz gelöscht',async()=>{
   if(!serverReady||owner!==user||!store.canRestore(n.id,token))return false;
   notes().splice(index,0,n);
   try{store.edit(n);}catch(error){notes().splice(notes().indexOf(n),1);throw error;}
   list();
   if(!await store.saveNow(n.id))throw Error('Dokument nicht bestätigt');
   return true;
  });
 }
 if(!book.open||(!deleted&&note!==n))return;
 const label=n.minutes?'Protokoll':'Notiz';
 if(ok){
  feedback(label+(deleted?' gelöscht':' gespeichert'));
  // The actionable message already shows the deletion confirmation.
  if(deleted&&book.querySelector('#hblUndo'))$('[data-notice]').hidden=true;
 }
 else feedback(failed?$('small').textContent:store.status?.state==='error'?store.status.message:
  'Noch keine Bestätigung. Bitte den Synchronisationsstand prüfen.',true);
}
saveButton.onclick=async()=>{
 if(!note||owner!==account()||!notes().includes(note))return;
 saveButton.disabled=true;saveButton.textContent='Speichert …';
 try{
  if(failed)save();
  await confirmWrite(note);
 }finally{saveButton.disabled=false;saveButton.textContent='Speichern';}
};
function askDelete(n){
 if(!book.open||book.querySelector('dialog[open]'))return;
 const d=document.createElement('dialog');
 d.className='nb-delete';
 d.setAttribute('aria-labelledby','nbDeleteTitle');
 d.setAttribute('aria-describedby','nbDeleteName nbDeleteInfo');
 d.innerHTML='<h2 id="nbDeleteTitle"></h2><strong id="nbDeleteName"></strong><p id="nbDeleteInfo">Das Dokument wird auf allen deinen Geräten gelöscht. Nach dem Löschen hast du 15 Sekunden Zeit, das Dokument wiederherzustellen.</p><div><button autofocus>Abbrechen</button><button data-remove>Löschen</button></div>';
 d.querySelector('h2').textContent=n.minutes?'Protokoll löschen?':'Notiz löschen?';
 d.querySelector('strong').textContent=n.title||'Ohne Titel';
 d.querySelector('button').onclick=()=>d.close();
 d.onclose=()=>d.remove();
 d.querySelector('[data-remove]').onclick=()=>{
  d.close();
  const index=notes().indexOf(n);
  if(index<0||owner!==account()||!serverReady){feedback('Dokument geändert. Bitte erneut öffnen.',true);return;}
  const offer=window.HblActions?.prepareUndo?.();
  notes().splice(index,1);
  const token=persist(n,true);
  if(failed)notes().splice(index,0,n);
  list();void confirmWrite(n,true,offer,index,token);
 };
 book.append(d);d.showModal();
}
function save(){
 if(!owner||owner!==account()||!notes().includes(note))return;
 note.time=Date.now();persist(note);
}
function persist(n,deleted=false){
 failed=false;
 try{return store.edit(n,deleted);}
 catch{failed=true;$('small').textContent='Speicherung fehlgeschlagen – bitte geöffnet lassen und Daten sichern.';}
}
function create(format,text=''){
 if(window.hblIsBasic()&&(!text||format!=='portrait'))return;
 if(!owner||owner!==account()||!serverReady||!store.ready)return;
 const n={id:crypto.randomUUID(),title:text.slice(0,60),folder:'',format,paper:'lines',pages:[[]]};
 if(format==='minutes')window.HblMinutes.init(n);
 if(text)n.pages[0].push({text,x:36,y:64,color:'#213a62'});
 notes().push(n);
 open(n);
 save();
 if(text&&!failed)book.close();
}
function reset(){
 pointers.clear();gesture=stroke=null;history.length=redo.length=0;
}
function dockEditor(){
 const editor=$('[data-editor]');
 if(editor.parentElement!==book){
  editor.hidden=true;book.append(editor);
 }
}
function open(n){
 request++;
 dockEditor();
 reset();note=n;page=0;
 const host=$('[data-minutes]');
 host.replaceChildren();host.hidden=!n?.minutes;
 $('[data-return]').hidden=!n?.minutes;
 title.disabled=folder.disabled=!!n?.minutes?.done;
 if(!book.open)book.showModal();
 $('[data-return]').onclick=null;
 saveButton.hidden=!n;
 if($('[data-notice]'))$('[data-notice]').hidden=true;
 $('[data-library]').hidden=!!n;
 $('[data-editor]').hidden=!n||!!n.minutes;
 for(const el of [title,folder,$('[data-back]')])el.hidden=!n;
 $('strong').hidden=!!n;
 const plain=$('[data-plain]'),input=plain.querySelector('textarea');
 plain.hidden=!n||!window.hblIsBasic();
 input.oninput=null;input.value='';
 if(!n){list();return;}
 title.value=n.title;folder.value=n.folder;
 if(!plain.hidden){
  $('[data-editor]').hidden=host.hidden=true;
  const item=n.pages?.[0]?.[0];
  const editable=!n.minutes&&n.pages?.length===1&&n.pages[0].length===1&&typeof item?.text==='string';
  plain.querySelector('p').hidden=editable;
  title.disabled=folder.disabled=input.hidden=!editable;
  if(editable){
   input.value=item.text;
   input.oninput=()=>{if(note===n&&owner===account()){item.text=input.value;save();}};
  }
  return;
 }
 if(n.minutes){
  const show=()=>open(n);
  const ink=(index,part)=>{
   const editor=$('[data-editor]');
   const offset=host.scrollTop;
   const inline=part&&window.innerHeight>=560;
   const previous=editor.closest('[data-kind=ink]');
   if(previous){
    previous.querySelector('img').src=preview(page);
    previous.querySelector('.minutes-ink').hidden=false;
   }
   if(inline){
    part.querySelector('.minutes-ink').hidden=true;
    part.append(editor);
   }else host.hidden=true;
   editor.hidden=false;
   $('[data-paper]').value=n.paper;$('[data-pages]').hidden=true;
   tool.value='pen';tool.onchange();
   turn(index);
   if(inline)part.scrollIntoView({block:'center'});
   $('[data-return]').onclick=()=>{
    if(inline){
     part.querySelector('img').src=preview(index);
     part.querySelector('.minutes-ink').hidden=false;
     dockEditor();reset();
     part.scrollIntoView({block:'nearest'});
    }else{show();host.scrollTop=offset;}
   };
  };
  function preview(index){
   const image=document.createElement('canvas');
   image.width=794;image.height=320;
   const c=image.getContext('2d');
   c.lineCap=c.lineJoin='round';c.font='20px system-ui';
   for(const a of n.pages[index])paint(a,c);
   return image.toDataURL();
  }
  window.HblMinutes.mount(host,n,save,ink,show,preview,dockEditor);
  return;
 }
 $('[data-paper]').value=n.paper;
 $('[data-pages]').hidden=!size();
 fit();
}
function sync(){
 const id=account();
 if(owner!==id){
  document.querySelector('#hblMinutesPrint')?.remove();
  dockEditor();$('[data-plain] textarea').value='';owner=id;request++;hits=[];clearTimeout(searchTimer);$('[data-minutes]').replaceChildren();$('dialog')?.close();book.close();note=null;reset();failed=false;
  title.value=folder.value=$('[type=search]').value=$('[data-filter]').value=$('[data-folders]').value='';
  ctx.clearRect(0,0,canvas.width,canvas.height);
 }
 if(note&&!notes().includes(note)){
  const current=notes().find(n=>n.id===note.id);
  $('dialog')?.close();
  if(book.open)open(current);else note=null;
 }
 showStatus();
 const tile=document.querySelector('.hbl-notes');
 if(!tile)return;
 for(const el of tile.querySelectorAll('[data-protocol],[data-note-new]'))el.disabled=!store.ready;
 tile.querySelector('[data-protocol]').onclick=()=>create('minutes');
 const formats=tile.querySelector('[data-formats]'),add=tile.querySelector('[data-note-new]');
 function toggle(visible){formats.hidden=!visible;add.setAttribute('aria-expanded',String(visible));}
 if(!formats.childElementCount){
  for(const template of book.querySelectorAll('[data-new]:not([data-new=minutes])')){
   const option=template.cloneNode(true);option.removeAttribute('data-new');
   option.onclick=()=>{toggle(false);create(template.dataset.new);};
   formats.append(option);
  }
 }
 add.onclick=()=>toggle(formats.hidden);
 tile.querySelector('[data-book]').textContent=window.hblIsBasic()?'Alle Notizen →':'Alle Dokumente →';
 tile.querySelector('[data-book]').onclick=()=>{toggle(false);open(null);store.acknowledge();void store.refresh();};
 bindQuick(document.querySelector('form[data-quick]'));
 list();
}
function bindQuick(form){
 const id=account();
 form.querySelector('button').disabled=!store.ready;
 if(form.dataset.owner!==String(id)){form.reset();form.dataset.owner=String(id);}
 form.onsubmit=e=>{
  e.preventDefault();
  const text=form.querySelector('input').value.trim();
  if(text&&owner&&serverReady&&store.ready){create('portrait',text);if(!failed)form.reset();}
 };
}
function setFull(full){
 book.classList.toggle('full',full);
 const b=$('[data-full]');
 b.title=full?'Vollbild verlassen':'Vollbild';
 b.setAttribute('aria-label',b.title);
}
book.onclose=()=>{if(book.open)return;request++;dockEditor();$('[data-minutes]').replaceChildren();note=null;reset();setFull(false);list();};
$('[data-close]').onclick=()=>book.close();
$('[data-full]').onclick=()=>{setFull(!book.classList.contains('full'));if(note&&!$('[data-editor]').hidden)fit();};
$('[data-back]').onclick=()=>open(null);
$('[type=search]').oninput=()=>{
 const q=$('[type=search]').value.trim(),user=owner;
 hits=[];list();clearTimeout(searchTimer);
 if(q)searchTimer=setTimeout(async()=>{
  const results=await store.search(q);
  if(owner===user&&q===$('[type=search]').value.trim()){hits=results;list();}
 },400);
};
$('[data-folders]').onchange=$('[data-filter]').onchange=list;
for(const [name,value] of Object.entries({Blau:'#213a62',Rot:'#ba3344',Grün:'#207853',Gelb:'#ffcd19'})){
 const swatch=document.createElement('button');
 swatch.style.background=value;swatch.title=name;swatch.setAttribute('aria-label',name);
 swatch.onclick=()=>{if(!['pen','marker'].includes(tool.value))tool.value='pen';color.value=value;};
 $('[data-colors]').append(swatch);
}
book.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>create(b.dataset.new));
title.oninput=()=>{note.title=title.value;save();};
folder.oninput=()=>{note.folder=folder.value;save();};
$('[data-paper]').onchange=e=>{note.paper=e.target.value;save();draw();};
tool.onchange=()=>{color.value=tool.value==='marker'?'#ffcd19':'#213a62';};
function turn(index){
 reset();page=index;fit();
}
$('[data-prev]').onclick=()=>turn(page-1);
$('[data-next]').onclick=()=>turn(page+1);
$('[data-add]').onclick=()=>{note.pages.push([]);turn(note.pages.length-1);save();};
function change(index,value){
 const old=items()[index];
 redo.length=0;history.push({index,old,value,removed:!value});if(history.length>100)history.shift();
 items().splice(index,old?1:0,...(value?[value]:[]));
 save();draw();
}
$('[data-undo]').onclick=()=>{
 const action=history.pop();if(!action)return;
 redo.push(action);
 const {index,old,removed}=action;
 if(removed)items().splice(index,0,old);
 else if(old)items()[index]=old;
 else items().splice(index,1);
 save();draw();
};
$('[data-redo]').onclick=()=>{
 const action=redo.pop();if(!action)return;
 const {index,old,value}=action;
 items().splice(index,old?1:0,...(value?[value]:[]));
 history.push(action);save();draw();
};
function fit(){
 const paper=size();
 w=canvas.clientWidth;h=canvas.clientHeight;
 zoom=paper?Math.min((w-16)/paper[0],(h-16)/paper[1]):1;
 x=paper?(w-paper[0]*zoom)/2:w/2;
 y=paper?(h-paper[1]*zoom)/2:h/2;
 draw();
}
function scale(f,cx=w/2,cy=h/2,dx=0,dy=0){
 const z=Math.max(.08,Math.min(6,zoom*f));
 x=cx+dx-(cx-x)*z/zoom;y=cy+dy-(cy-y)*z/zoom;zoom=z;draw();
}
$('[data-fit]').onclick=fit;
$('[data-minus]').onclick=()=>scale(.8);
$('[data-plus]').onclick=()=>scale(1.25);
new ResizeObserver(()=>{if(note&&book.open&&canvas.clientWidth)fit();}).observe(canvas);

function lines(a,context=ctx){
 const result=[];
 for(const line of a.text.split('\n')){
  let part='';
  for(const ch of line){
   if(context.measureText(part+ch).width>Math.max(20,(size()?.[0]??(a.x+710))-a.x-10)){
    result.push(part);part='';
   }
   part+=ch;
  }
  result.push(part);
 }
 return result;
}
function paint(a,ctx){
 if(a.text){
  ctx.fillStyle=a.color;
  lines(a,ctx).forEach((line,i)=>ctx.fillText(line,a.x,a.y+i*32));
  return;
 }
 ctx.strokeStyle=a.color;ctx.lineWidth=a.width;
 ctx.globalAlpha=a.marker ? 0.36 : 1;
 ctx.beginPath();ctx.moveTo(a.points[0],a.points[1]);
 for(let i=2;i<a.points.length;i+=2)ctx.lineTo(a.points[i],a.points[i+1]);
 if(a.points.length===2)ctx.lineTo(a.points[0]+.01,a.points[1]);
 ctx.stroke();ctx.globalAlpha=1;
}
function draw(){
 if(!note||!w||!h)return;
 const d=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 }
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 ctx.save();ctx.translate(x,y);ctx.scale(zoom,zoom);
 const [pw,ph]=size()||[Infinity,Infinity];
 const left=Math.max(size()?0:-Infinity,-x/zoom),top=Math.max(size()?0:-Infinity,-y/zoom);
 const right=Math.min(pw,(w-x)/zoom),bottom=Math.min(ph,(h-y)/zoom);
 ctx.beginPath();
 if(size())ctx.rect(0,0,pw,ph);else ctx.rect(left,top,right-left,bottom-top);
 ctx.clip();ctx.fillStyle='#fffef9';ctx.fill();
 ctx.fillStyle='#afc3d6';ctx.strokeStyle='#d5e0e9';ctx.lineWidth=.85/zoom;
 const step=32*(zoom<.23?4:1);
 if(note.paper!=='plain'){
  ctx.beginPath();
  for(let j=Math.ceil(top/step)*step;j<bottom;j+=step){
   if(note.paper==='dots'){
    for(let i=Math.ceil(left/step)*step;i<right;i+=step)ctx.fillRect(i,j,2/zoom,2/zoom);
   }else{ctx.moveTo(left,j);ctx.lineTo(right,j);}
  }
  if(note.paper==='grid')for(let i=Math.ceil(left/step)*step;i<right;i+=step){
   ctx.moveTo(i,top);ctx.lineTo(i,bottom);
  }
  ctx.stroke();
 }
 ctx.lineCap=ctx.lineJoin='round';ctx.font='20px system-ui';
 items().forEach(a=>paint(a,ctx));if(stroke)paint(stroke,ctx);
 ctx.restore();
 $('[data-fit]').textContent=Math.round(zoom*100)+' %';
 $('output').textContent=(page+1)+' / '+note.pages.length;
 $('[data-prev]').disabled=!page;$('[data-next]').disabled=page===note.pages.length-1;
 $('[data-undo]').disabled=!history.length;
 $('[data-redo]').disabled=!redo.length;
}
function hit(a,u,v){
 if(a.text){
  ctx.font='20px system-ui';
  return lines(a).some((line,i)=>Math.abs(a.y+i*32-v-7)<16&&u>=a.x-6&&u<=a.x+ctx.measureText(line).width+6);
 }
 const p=a.points;
 for(let i=0;i<p.length;i+=2){
  const dx=(p[i+2]??p[i])-p[i],dy=(p[i+3]??p[i+1])-p[i+1];
  const t=Math.max(0,Math.min(1,((u-p[i])*dx+(v-p[i+1])*dy)/(dx*dx+dy*dy||1)));
  if(Math.hypot(u-p[i]-t*dx,v-p[i+1]-t*dy)<9/zoom+a.width/2)return true;
 }
 return false;
}
function tap(u,v){
 const erase=tool.value==='erase';
 const i=items().findLastIndex(a=>(erase||a.text)&&hit(a,u,v));
 if(erase){if(i>=0)change(i);return;}
 const old=items()[i];
 const source=note,index=page;
 const edit=document.createElement('dialog');
 edit.className='mein-hbl';
 edit.innerHTML=`<form><label>Text<textarea rows="5" required></textarea></label>
  <p role="alert"></p><button>Übernehmen</button> <button type="button">Abbrechen</button></form>`;
 book.append(edit);
 const field=edit.querySelector('textarea');
 field.value=old?.text||'';
 edit.querySelector('[type=button]').onclick=()=>edit.close();
 edit.onclose=()=>edit.remove();
 edit.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  if(source!==note||page!==index||owner!==account()){edit.close();return;}
  const text=field.value;
  if(!text.trim())return;
  const a=old?{...old,text}:{text,x:u,y:Math.max(24,v),color:color.value};
  ctx.font='20px system-ui';
  if(size()&&(a.y+(lines(a).length-1)*32+6>size()[1]||a.x>size()[0]-30)){
   edit.querySelector('p').textContent='Zu wenig Platz. Text kürzen oder weiter oben links beginnen.';
   return;
  }
  change(i<0?items().length:i,a);
  edit.close();
 };
 edit.showModal();
 field.focus();
}
function point(e){
 const r=canvas.getBoundingClientRect();
 return {x:e.clientX-r.left,y:e.clientY-r.top,type:e.pointerType};
}
function pair(){
 const [a,b]=pointers.values();
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
}
const round=n=>Math.round(n*10)/10;
canvas.onpointerdown=e=>{
 if(!note||e.button!==0||pointers.size>=2)return;
 if(e.pointerType==='touch'&&[...pointers.values()].some(p=>p.type==='pen'))return;
 if(e.pointerType==='pen'){pointers.clear();gesture=stroke=null;}
 canvas.setPointerCapture(e.pointerId);
 const p=point(e);pointers.set(e.pointerId,p);
 if(pointers.size===2){stroke=null;gesture='pinch';draw();return;}
 if(tool.value==='pan'){gesture='pan';return;}
 if(e.pointerType==='touch'&&$('[data-pen]').checked){gesture='ignore';return;}
 const u=round((p.x-x)/zoom),v=round((p.y-y)/zoom);
 if(size()&&(u<0||v<0||u>size()[0]||v>size()[1])){gesture='ignore';return;}
 gesture=tool.value;
 if(['text','erase'].includes(gesture))return;
 stroke={points:[u,v],width:Number($('[type=range]').value)*(gesture==='marker'?6:1),marker:gesture==='marker',color:color.value};
 draw();
};
let frame=0;
canvas.onpointermove=e=>{
 const last=pointers.get(e.pointerId);if(!last)return;
 const before=pointers.size===2?pair():null,p=point(e);
 pointers.set(e.pointerId,p);
 if(before){
  const after=pair();scale(after.d/before.d,before.x,before.y,after.x-before.x,after.y-before.y);
 }else if(gesture==='pan')scale(1,0,0,p.x-last.x,p.y-last.y);
 else if(stroke){
  const pts=stroke.points;
  for(const ev of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){
   const q=point(ev),u=round((q.x-x)/zoom),v=round((q.y-y)/zoom);
   if(Math.hypot(u-pts.at(-2),v-pts.at(-1))*zoom>.7)pts.push(u,v);
  }
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});
 }
};
canvas.onpointerup=e=>{
 if(!pointers.delete(e.pointerId))return;
 if(stroke){
  const end=point(e);
  stroke.points.push(round((end.x-x)/zoom),round((end.y-y)/zoom));
 }
 if(pointers.size){gesture='ignore';return;}
 const action=gesture,p=point(e),a=stroke;
 gesture=stroke=null;
 if(a)change(items().length,a);
 else if(action==='text'||action==='erase')tap((p.x-x)/zoom,(p.y-y)/zoom);
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.clear();gesture=stroke=null;draw();
};
canvas.onwheel=e=>{
 e.preventDefault();
 const p=point(e);
 if(e.ctrlKey||e.metaKey)scale(e.deltaY<0?1.1:1/1.1,p.x,p.y);
 else scale(1,0,0,-e.deltaX,-e.deltaY);
};
window.addEventListener('hbl-sync-state',()=>{
 showStatus();
});
window.HblNotes={sync,bindQuick,
 canCreate:()=>!!owner&&owner===account()&&serverReady&&store.ready&&hblFeatureEnabled('notes'),
 newProtocol(){if(!hblIsBasic()&&window.HblNotes.canCreate())create('minutes');},
 searchTitles(){
  if(!owner||owner!==account()||!store.ready)return null;
  return notes().filter(visibleNote).map(n=>({id:n.id,title:n.title,protocol:!!n.minutes,local:!!n.pages}));
 },
 openById(id){
  const n=owner&&owner===account()&&store.ready&&notes().find(item=>item.id===id);
  if(n&&visibleNote(n))withContent(n,value=>{if(visibleNote(value))open(value);});
 },
 editing:()=>note?.id};
window.addEventListener('hbl-cloud-status',sync);
sync();
})();
