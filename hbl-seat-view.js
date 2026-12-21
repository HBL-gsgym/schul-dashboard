/* Kursbezogener Sitzplan mit lokalem Entwurf bis zum Speichern. */
(function(){
'use strict';
const model=window.HblSeating;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(action,label,disabled=false)=>'<button type="button" class="part-button" data-action="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
const unitY=22;

window.hblCreateSeatView=function(host,page){
 let source,baseline,rosterKey,draft,names={},undo,preview,selected,seat=0,drag,busy=false;
 let message='',frontView=false;
 const rateSeat=window.hblSeatRating(page,host,text=>{
  message=text;host.querySelector('.seat-status').textContent=text;
 });
 function reset(){
  draft=undo=preview=selected=drag=null;names={};seat=0;
 }
 function capture(){return {plan:structuredClone(draft),names:{...names}};}
 function update(fn){
  const before=capture();
  fn();undo=before;message='';render();
 }
 function currentDesk(){return draft?.desks.find(d=>d.id===selected);}
 function pick(id,index){
  selected=id;seat=index;message='';render();
 }
 function focusDesk(){
  const handle=[...host.querySelectorAll('[data-handle]')].find(el=>el.dataset.handle===selected);
  handle?.focus({preventScroll:true});
 }
 function templateTools(room,templates){
  const matches=templates.filter(t=>model.roomKey(t.plan.room)===model.roomKey(room));
  if(!matches.length)return '';
  return '<label>Tischanordnung aus <select data-template>'+matches.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.label)+'</option>').join('')+'</select></label>'+button('copy','Tischanordnung übernehmen');
 }
 function roomEditor(){
  const {rooms,templates}=page.rooms();
  return '<div class="seat-tools"><label>Raum <input data-room list="seat-room-options" maxlength="40" required placeholder="z. B. 226" value="'+esc(draft.room)+'"></label><datalist id="seat-room-options">'+rooms.map(name=>'<option value="'+esc(name)+'"></option>').join('')+'</datalist></div><div class="seat-tools" data-template-tools>'+templateTools(draft.room,templates)+'</div>';
 }
 function printPlan(){
  const {meta,data}=page.read(),plan=data.seating;
  const people=new Map(data.students.map(p=>[p.id,p.name]));
  const width=model.width*50;
  const bottom=Math.max(...plan.desks.map(d=>d.y+model.size(d).h));
  const tables=plan.desks.map(d=>d.seats.map((id,i)=>{
   const x=(d.x+(d.vertical?0:i*3))*50,y=50+(d.y+(d.vertical?i*3:0))*34;
   const name=people.get(id)||'Frei';
   const font=Math.min(21,235/Math.max(1,Array.from(name).length));
   return '<rect x="'+x+'" y="'+y+'" width="150" height="102" fill="white" stroke="black"/><text x="'+(x+75)+'" y="'+(y+57)+'" font-size="'+font+'">'+esc(name)+'</text>';
  }).join('')).join('');
  document.querySelector('.seat-print-sheet')?.remove();
  const sheet=document.createElement('section');sheet.className='seat-print-sheet';
  sheet.innerHTML='<h1>Sitzplan · '+esc(meta.subject)+' · '+esc(meta.group)+'</h1><p>'+esc(plan.room?'Raum '+plan.room:'')+'</p><svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 0 '+(width+4)+' '+(bottom*34+52)+'" preserveAspectRatio="xMidYMin meet" text-anchor="middle"><text x="'+width/2+'" y="30" font-size="26">Tafel</text>'+tables+'</svg>';
  document.body.append(sheet);
  window.addEventListener('afterprint',()=>sheet.remove(),{once:true});
  try{window.print();}catch(error){sheet.remove();throw error;}
 }

 // iPad-PWAs können window.print() blockieren. Ein echtes PDF lässt sich
 // dagegen per Nutzertipp im Safari-PDF-Viewer öffnen oder in Dateien sichern.
 async function createPdf(){
  const {meta,data}=page.read(),plan=data?.seating;
  if(!plan?.desks?.length)throw Error('Noch kein Sitzplan zum Ausgeben vorhanden.');
  const people=new Map((data.students||[]).map(p=>[p.id,p.name]));
  const canvas=document.createElement('canvas');
  // A4 quer bei rund 200 dpi, vollständig lokal erzeugt.
  canvas.width=2339;canvas.height=1654;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Die PDF-Erstellung wird auf diesem Gerät nicht unterstützt.');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#111';ctx.font='bold 55px Arial,sans-serif';
  ctx.fillText('Sitzplan · '+meta.subject+' · '+meta.group,90,100);
  ctx.font='33px Arial,sans-serif';
  if(plan.room)ctx.fillText('Raum '+plan.room,90,158);
  const top=204,margin=95;
  const bottom=Math.max(1,...plan.desks.map(d=>d.y+model.size(d).h));
  const worldW=model.width*50,worldH=bottom*34+85;
  const scale=Math.min((canvas.width-2*margin)/worldW,(canvas.height-top-margin)/worldH);
  ctx.save();ctx.translate((canvas.width-worldW*scale)/2,top);ctx.scale(scale,scale);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#111';
  ctx.font='bold 27px Arial,sans-serif';ctx.fillText('Tafel',worldW/2,34);
  for(const desk of plan.desks){
   for(let i=0;i<desk.seats.length;i++){
    const id=desk.seats[i],name=String(people.get(id)||'Frei');
    const x=(desk.x+(desk.vertical?0:i*3))*50;
    const y=50+(desk.y+(desk.vertical?i*3:0))*34;
    ctx.fillStyle='#fff';ctx.fillRect(x,y,150,102);
    ctx.lineWidth=2;ctx.strokeStyle='#111';ctx.strokeRect(x,y,150,102);
    ctx.fillStyle='#111';let font=22;
    while(font>10){ctx.font=font+'px Arial,sans-serif';if(ctx.measureText(name).width<=137)break;font--;}
    // Ein langer Name wird nicht abgeschnitten, sondern in zwei Zeilen aufgeteilt.
    if(ctx.measureText(name).width>137&&name.includes(' ')){
     const parts=name.split(/\s+/),lines=[''];
     for(const part of parts){
      const at=lines.length-1,trial=(lines[at]+' '+part).trim();
      if(ctx.measureText(trial).width>137&&lines[at]&&lines.length<2)lines.push(part);
      else lines[at]=trial;
     }
     lines.forEach((line,j)=>ctx.fillText(line,x+75,y+(lines.length===2?40+j*26:54),144));
    }else ctx.fillText(name,x+75,y+54,144);
   }
  }
  ctx.restore();
  const jpg=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Bilddaten konnten nicht erzeugt werden.')),'image/jpeg',0.94));
  const pixels=new Uint8Array(await jpg.arrayBuffer());
  const encoder=new TextEncoder(),chunks=[];let length=0;
  const append=part=>{const bytes=typeof part==='string'?encoder.encode(part):part;chunks.push(bytes);length+=bytes.length;};
  const offsets=[0],obj=(number,body)=>{offsets[number]=length;append(number+' 0 obj\n');append(body);append('\nendobj\n');};
  append('%PDF-1.4\n%HBL\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  offsets[4]=length;append('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+pixels.length+' >>\nstream\n');append(pixels);append('\nendstream\nendobj\n');
  const commands='q\n841.89 0 0 595.28 0 0 cm\n/Im0 Do\nQ\n';
  obj(5,'<< /Length '+encoder.encode(commands).length+' >>\nstream\n'+commands+'endstream');
  const xref=length;append('xref\n0 6\n0000000000 65535 f \n');
  for(let n=1;n<=5;n++)append(String(offsets[n]).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
 }
 async function exportPdf(){
  const clicked=host.querySelector('[data-action="pdf"]')||host.querySelector('[data-action="print"]');
  if(clicked)clicked.disabled=true;
  try{
   const file=await createPdf(),url=URL.createObjectURL(file);
   const dialog=document.createElement('dialog');dialog.className='seat-pdf-dialog';
   dialog.setAttribute('aria-label','Sitzplan als PDF ausgeben');
   dialog.innerHTML='<h2>Sitzplan als PDF</h2><p>Das PDF wurde auf diesem Gerät erstellt. Du kannst es in Safari öffnen, über „Teilen“ sichern oder drucken.</p><div class="seat-pdf-actions"><a target="_blank" rel="noopener" href="#" data-view>PDF öffnen</a><a href="#" data-download download="HBL-Sitzplan.pdf">PDF sichern</a><button type="button" data-close>Schließen</button></div>';
   dialog.querySelector('[data-view]').href=url;
   dialog.querySelector('[data-download]').href=url;
   dialog.querySelector('[data-close]').onclick=()=>dialog.close();
   dialog.addEventListener('close',()=>{dialog.remove();URL.revokeObjectURL(url);},{once:true});
   document.body.append(dialog);dialog.showModal();
  }catch(error){alert('PDF konnte nicht erstellt werden: '+error.message);}
  finally{if(clicked)clicked.disabled=false;}
 }
 // Nur die Anzeige skalieren. Der Editor arbeitet weiter in unveränderten Raumkoordinaten.
 let zoom=1,viewer;
 function setupViewer(scroll){
  const room=scroll.querySelector('.seat-room');
  const box=document.createElement('div'),frame=document.createElement('div');
  frame.className='seat-viewer';box.className='seat-stage';
  scroll.before(frame);
  frame.innerHTML='<div class="seat-zoom">'+button('out','−')+button('fit','Einpassen')+button('in','+')+button('screen','Vollbild')+'</div>';
  frame.append(scroll);scroll.append(box);box.append(room);
  const control=name=>frame.querySelector('[data-action="'+name+'"]');
  control('out').ariaLabel='Verkleinern';control('in').ariaLabel='Vergrößern';
  let scale=1,gesture=null;
  function fit(){
   const width=scroll.clientWidth;
   if(!width)return;
   room.style.width=Math.max(800,width)+'px';
   const base=Math.min(width/room.offsetWidth,frame.closest('dialog')?scroll.clientHeight/room.offsetHeight:1);
   scale=base*zoom;
   room.style.transform='scale('+scale+')';
   box.style.width=Math.floor(room.offsetWidth*scale)+'px';
   box.style.height=Math.ceil(room.offsetHeight*scale)+'px';
   control('out').disabled=zoom<=1;
   control('in').disabled=zoom>=5;
  }
  function change(value,x=scroll.clientWidth/2,y=scroll.clientHeight/2,dx=0,dy=0){
   const left=(scroll.scrollLeft+x-box.offsetLeft)/scale,top=(scroll.scrollTop+y)/scale;
   zoom=Math.max(1,Math.min(5,value));fit();
   scroll.scrollLeft=left*scale+box.offsetLeft-x-dx;
   scroll.scrollTop=top*scale-y-dy;
  }
  control('in').onclick=()=>change(zoom*1.35);
  control('out').onclick=()=>change(zoom/1.35);
  control('fit').onclick=()=>{zoom=1;fit();scroll.scrollTo(0,0);};
  control('screen').onclick=()=>{
   const current=frame.closest('dialog');
   if(current){current.close();return;}
   const modal=document.createElement('dialog'),slot=document.createComment('Sitzplan');
   modal.className='seat-full';modal.setAttribute('aria-label','Sitzplan im Vollbild');
   const previous=[zoom,scroll.scrollLeft,scroll.scrollTop];
   frame.before(slot);host.append(modal);modal.append(frame);
   control('screen').textContent='Schließen';
   modal.onclose=()=>{
    if(!slot.parentNode)return;
    slot.replaceWith(frame);modal.remove();control('screen').textContent='Vollbild';
    zoom=previous[0];fit();scroll.scrollTo(previous[1],previous[2]);
    control('screen').focus({preventScroll:true});
   };
   zoom=1;modal.showModal();fit();scroll.scrollTo(0,0);
  };
  function fingers(e){
   const [a,b]=e.touches,r=scroll.getBoundingClientRect();
   return {distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),
    x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top};
  }
  scroll.addEventListener('touchstart',e=>{
   if(e.touches.length===2){e.preventDefault();gesture=fingers(e);}
  },{passive:false});
  scroll.addEventListener('touchmove',e=>{
   if(!gesture||e.touches.length!==2)return;
   e.preventDefault();
   const next=fingers(e);
   change(zoom*next.distance/gesture.distance,gesture.x,gesture.y,next.x-gesture.x,next.y-gesture.y);
   gesture=next;
  },{passive:false});
  scroll.ontouchend=scroll.ontouchcancel=()=>{gesture=null;};
  viewer=new ResizeObserver(fit);viewer.observe(scroll);fit();
 }
 function render(){
  viewer?.disconnect();
  const data=page.read().data;
  if(draft&&(data!==source||baseline!==data?.seating||rosterKey!==JSON.stringify(data?.students))){
   reset();message='Der Kurs wurde neu geladen. Bitte den aktuellen Sitzplan prüfen.';
  }
  if(!data||data.seating&&data.seating.version!==1){
   host.textContent=data?'Dieser Sitzplan benötigt eine neuere App-Version.':'Kursdaten werden geladen …';return;
  }
  const oldScroll=host.querySelector('.seat-scroll');
  const left=oldScroll?.scrollLeft||0,top=oldScroll?.scrollTop||0;
  const plan=preview||draft||data.seating||model.empty(),editing=!!draft&&!preview;
  const students=data.students||[];
  const person=new Map(students.map(s=>[s.id,Object.hasOwn(names,s.id)?names[s.id]:s.name]));
  const placed=new Set(plan.desks.flatMap(d=>d.seats).filter(id=>person.has(id)));
  const capacity=plan.desks.reduce((n,d)=>n+d.seats.length,0);
  const bottom=plan.desks.reduce((n,d)=>Math.max(n,d.y+model.size(d).h),0);
  const rows=Math.max(10,bottom+(editing?3:0));
  const reversed=frontView&&!draft;
  const desks=plan.desks.map((d,i)=>{
   const {w,h}=model.size(d);
   const label='Tisch '+(i+1);
   const x=reversed?model.width-d.x-w:d.x,y=reversed?rows-d.y-h:d.y;
   const places=d.seats.map((id,index)=>({id,index}));
   if(reversed)places.reverse();
   const seats=places.map(({id,index:j})=>{
    const name=person.get(id)||'Frei';
    const fixed=person.has(id)&&model.isFixed(d,j);
    const marker=fixed?' data-fixed':'',description=fixed?' · fester Platz':'';
    if(!draft&&person.has(id))return '<button type="button" class="seat-place seat-rate"'+marker+' data-rate="'+esc(id)+'" aria-label="Mitarbeit für '+esc(name)+' erfassen'+description+'">'+esc(name)+'</button>';
    return editing?'<button type="button" class="seat-place"'+marker+' data-desk="'+esc(d.id)+'" data-index="'+j+'" aria-label="'+label+', Platz '+(j+1)+': '+esc(name)+description+'" aria-pressed="'+(d.id===selected&&seat===j)+'">'+esc(name)+'</button>':'<span class="seat-place"'+marker+' title="'+esc(name)+description+'">'+esc(name)+'</span>';
   }).join('');
   const handle=editing?'<button type="button" class="seat-handle" data-handle="'+esc(d.id)+'" aria-label="'+label+' verschieben">'+label+' ↔</button>':'<small>'+label+'</small>';
   return '<div class="seat-desk'+(d.vertical?' vertical':'')+(editing&&d.id===selected?' selected':'')+'" style="left:'+x/model.width*100+'%;top:'+y*unitY+'px;width:'+w/model.width*100+'%;height:'+h*unitY+'px"><div>'+handle+'<div class="seat-places">'+seats+'</div></div></div>';
  }).join('');
  const appleTouch=/iPad|iPhone|iPod|Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
  const controls=!draft?button('edit',capacity?'Sitzplan bearbeiten':'Sitzplan einrichten')+(capacity?button('view',frontView?'Von hinten ansehen':'Von vorn ansehen')+(appleTouch?button('pdf','PDF erstellen'):button('print','Drucken')+button('pdf','PDF herunterladen')):''):
   preview?button('accept','Verteilung übernehmen')+button('reject','Vorschau verwerfen'):
   button('single','+ Einzeltisch')+button('double','+ Doppeltisch')+button('shuffle','Zufällig verteilen',!students.length||!capacity)+button('undo','Rückgängig',!undo);
  const front='<div class="seat-front">Tafel</div>';
  const grid='<div class="seat-board" style="--seat-columns:'+model.width+';height:'+rows*unitY+'px">'+desks+
   (capacity?'':'<span class="seat-empty">Noch keine Tische eingerichtet.</span>')+'</div>';
  const perspective=reversed?'vorn':'hinten';
  const board='<div class="seat-scroll" tabindex="0" aria-label="Raum mit Sitzplätzen, Ansicht von '+perspective+'"><div class="seat-room" data-seat-view="'+perspective+'">'+
   (reversed?grid+front:front+grid)+'</div></div>';
  const count=students.length-placed.size;
  const summary=capacity+' Plätze · '+placed.size+' belegt'+(count?' · '+count+' ohne Platz':'');
  const room=model.roomName(plan.room);
  const headingRoom=!editing&&room?' · Raum '+esc(room):'';
  const viewing=!draft&&capacity>0;
  const optionsOpen=host.querySelector(".seat-options")?.open??matchMedia("(min-width:1101px)").matches;
  const full=!!host.querySelector('.seat-full[open]');
  if(!viewing)zoom=1;
  host.innerHTML='<div class="seat-heading"><h2>Sitzplan'+headingRoom+'</h2><span>'+summary+'</span></div><fieldset class="seat-fields"'+(busy?' disabled':'')+'>'+(editing?roomEditor():'')+(viewing?'<details class="seat-options"><summary>Sitzplan bearbeiten, drehen &amp; exportieren</summary>':'')+'<div class="seat-tools">'+controls+'</div>'+(viewing?'</details>':'')+
   (!draft&&placed.size&&data.dates?.some(d=>!d.archived)?'<div class="seat-tools"><label>Unterrichtstermin <select data-rating-term></select></label><small data-rating-key hidden>✓ bereits bewertet</small></div>':'')+
   (preview?'<p><strong>Vorschau der Zufallsverteilung</strong></p>':'')+(capacity||draft?board:'')+
   (count&&capacity?'<details><summary>Ohne Platz ('+count+')</summary><p>'+students.filter(s=>!placed.has(s.id)).map(s=>esc(person.get(s.id))).join(', ')+'</p></details>':'')+
   (editing?inspector(person,students):'')+
   (draft&&capacity<students.length?'<p class="seat-hint">Für die ganze Kursliste fehlen '+(students.length-capacity)+' Plätze.</p>':'')+
   (editing?'<div class="seat-tools">'+button('save','Sitzplan speichern')+button('cancel','Abbrechen')+'</div>':'')+
   '</fieldset><p class="seat-status" role="status"></p>';
  host.querySelector('.seat-status').textContent=message;
  rateSeat.sync(true);
  const scroll=host.querySelector('.seat-scroll');
  if(viewing){
   host.querySelector('.seat-options').open=optionsOpen;
   setupViewer(scroll);
   if(full&&host.isConnected)host.querySelector('[data-action=screen]').click();
  }
  if(scroll){scroll.scrollLeft=left;scroll.scrollTop=top;}
 }
 function inspector(person,students){
  const desk=currentDesk();
  if(!desk)return '';
  const index=draft.desks.indexOf(desk)+1,id=desk.seats[seat],name=person.get(id);
  const fixedButton=button('fix',model.isFixed(desk,seat)?'Fixierung lösen':'Platz fixieren');
  const options=students.map(s=>'<option value="'+esc(s.id)+'"'+(s.id===id?' selected':'')+'>'+esc(person.get(s.id))+'</option>').join('');
  return '<div class="seat-inspector"><strong>Tisch '+index+'</strong><div class="seat-tools"><label>Spalte <input data-col type="number" step="1" min="1" max="'+(model.width-model.size(desk).w+1)+'" value="'+(desk.x+1)+'"></label><label>Reihe <input data-row type="number" min="1" step="1" value="'+(desk.y+1)+'"></label>'+button('move','Verschieben')+(desk.seats.length===2?button('rotate','Drehen'):'')+button('remove','Tisch entfernen')+'</div>'+
   '<div class="seat-tools"><label>Platz '+(seat+1)+' besetzen <select data-assign><option value="">Frei</option>'+options+'</select></label>'+
   (name!==undefined?fixedButton+'<label>Name <input data-name maxlength="100" value="'+esc(name)+'"></label>'+button('rename','Namen übernehmen'):'')+'</div></div>';
 }
 async function save(){
  if(!draft||busy)return;
  draft.room=model.roomName(draft.room);
  if(!draft.room){
   message='Bitte einen Raum für diesen Sitzplan eingeben oder auswählen.';
   render();host.querySelector('[data-room]')?.focus();return;
  }
  const data=page.read().data;
  if(source!==data||baseline!==data.seating||rosterKey!==JSON.stringify(data.students)){render();return;}
  busy=true;
  data.seating=structuredClone(draft);baseline=data.seating;
  for(const s of data.students)if(Object.hasOwn(names,s.id))s.name=names[s.id];
  rosterKey=JSON.stringify(data.students);
  // Der bestehende Speicherweg hält den bearbeiteten Stand auch bei Cloud-Konflikten lokal vor.
  reset();message='Speichert …';render();
  try{await page.save();message='Sitzplan gespeichert.';}
  catch(error){message='Speichern fehlgeschlagen. Speicherstatus und lokale Sicherung prüfen: '+error.message;}
  finally{busy=false;render();}
 }
 host.addEventListener('click',event=>{
  if(busy)return;
  const el=event.target.closest('button');if(!el)return;
  if(el.hasAttribute('data-rate')){rateSeat.open(el);return;}
  if(el.hasAttribute('data-handle')){pick(el.dataset.handle,0);focusDesk();return;}
  if(el.hasAttribute('data-desk')){pick(el.dataset.desk,Number(el.dataset.index));host.querySelector('[data-assign]')?.focus({preventScroll:true});return;}
  const desk=currentDesk(),data=page.read().data;
  try{
   switch(el.dataset.action){
    case 'view':{
     if(draft)break;
     const scroll=host.querySelector('.seat-scroll');
     const left=scroll.scrollWidth-scroll.clientWidth-scroll.scrollLeft;
     const top=scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop;
     frontView=!frontView;render();
     const next=host.querySelector('.seat-scroll');
     next.scrollLeft=left;next.scrollTop=top;
     host.querySelector('[data-action="view"]')?.focus({preventScroll:true});
     break;
    }
    case 'print':printPlan();break;
    case 'pdf':void exportPdf();break;
    case 'edit':
     source=data;baseline=data.seating;rosterKey=JSON.stringify(data.students);
     draft=structuredClone(baseline||model.empty());
     draft.room=model.roomName(draft.room)||page.rooms().suggested;
     message='';render();break;
    case 'copy':{
     const id=host.querySelector('[data-template]')?.value;
     const template=page.rooms().templates.find(t=>t.id===id);
     if(!template)throw Error('Die gewählte Tischanordnung ist nicht mehr verfügbar.');
     if(draft.desks.length&&!confirm('Tische und Sitzverteilung im Entwurf ersetzen? Die übernommenen Plätze sind leer.'))break;
     update(()=>{model.copyLayout(draft,template.plan,()=>crypto.randomUUID());selected=null;seat=0;});
     break;
    }
    case 'single':case 'double':
     update(()=>{selected=model.add(draft,el.dataset.action==='single'?1:2,crypto.randomUUID()).id;seat=0;});focusDesk();break;
    case 'move':update(()=>model.move(draft,desk,host.querySelector('[data-col]').valueAsNumber-1,host.querySelector('[data-row]').valueAsNumber-1));focusDesk();break;
    case 'rotate':update(()=>model.rotate(draft,desk));focusDesk();break;
    case 'remove':update(()=>{draft.desks=draft.desks.filter(d=>d!==desk);selected=null;});break;
    case 'fix':
     update(()=>model.setFixed(desk,seat,!model.isFixed(desk,seat)));
     host.querySelector('[data-action="fix"]').focus({preventScroll:true});break;
    case 'rename':{
     const value=host.querySelector('[data-name]').value.trim();
     if(!value)throw Error('Bitte einen Namen eingeben.');
     update(()=>{names={...names,[desk.seats[seat]]:value};});break;
    }
    case 'shuffle':preview=model.shuffledPlan(draft,data.students);message='';render();break;
    case 'accept':update(()=>{draft=preview;preview=null;});break;
    case 'reject':preview=null;message='';render();break;
    case 'undo':draft=undo.plan;names=undo.names;undo=null;selected=null;message='';render();break;
    case 'cancel':reset();message='';render();break;
    case 'save':save();break;
   }
  }catch(error){message=error.message;render();}
 });
 host.addEventListener('input',event=>{
  if(!event.target.matches('[data-room]')||!draft)return;
  draft.room=event.target.value;
  host.querySelector('[data-template-tools]').innerHTML=templateTools(draft.room,page.rooms().templates);
  host.querySelector('.seat-status').textContent='';
 });
 host.addEventListener('change',event=>{
  if(!event.target.matches('[data-assign]'))return;
  update(()=>model.assign(draft,currentDesk(),seat,event.target.value||null));
  host.querySelector('[data-assign]')?.focus({preventScroll:true});
 });
 function point(event){
  const rect=drag.board.getBoundingClientRect();
  return {x:Math.round((event.clientX-rect.left-drag.offsetX)/rect.width*model.width),y:Math.round((event.clientY-rect.top-drag.offsetY)/unitY)};
 }
 host.addEventListener('pointerdown',event=>{
  const handle=event.target.closest('[data-handle]');
  if(!handle||busy||!event.isPrimary||event.button!==0)return;
  const element=handle.closest('.seat-desk'),rect=element.getBoundingClientRect();
  drag={id:event.pointerId,table:handle.dataset.handle,board:host.querySelector('.seat-board'),element,
   offsetX:event.clientX-rect.left,offsetY:event.clientY-rect.top,startX:event.clientX,startY:event.clientY,moved:false};
  handle.setPointerCapture(event.pointerId);
 });
 host.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>4)drag.moved=true;
  if(!drag.moved)return;
  const desk=draft.desks.find(d=>d.id===drag.table),{x,y}=point(event);
  drag.element.style.left=x/model.width*100+'%';drag.element.style.top=y*unitY+'px';
  drag.element.classList.toggle('blocked',!model.fits(draft,desk,x,y));
 });
 host.addEventListener('pointerup',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  const active=drag,{x,y}=point(event);drag=null;
  if(!active.moved)return;
  selected=active.table;seat=0;
  try{update(()=>model.move(draft,currentDesk(),x,y));}
  catch(error){message=error.message;render();}
  focusDesk();
 });
 host.addEventListener('pointercancel',()=>{if(drag){drag=null;render();}});
 return {render,syncRating:rateSeat.sync,isEditing:()=>!!draft};
};
})();
