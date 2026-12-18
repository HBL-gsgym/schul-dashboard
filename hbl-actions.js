// Mini tile gestures and shared presentation for native HBL dialogs.
(()=>{
 const by=id=>document.getElementById(id);
 const phone=()=>document.documentElement.dataset.platform==='app'&&
  matchMedia('(max-width: 600px), (max-height: 500px) and (max-width: 970px)').matches;
 const ready=()=>document.documentElement.dataset.access==='ready';
 const sheets='dialog:is(.hbl-actions,.personal-calendar-dialog,.mein-hbl,.grade-dialog:not(.course-profile),#hblWorkMenu)';
 function sheet(d){
  if(!d||d.classList.contains('hbl-sheet'))return;
  d.classList.add('hbl-sheet');
  const handle=document.createElement('span');
  handle.className='sheet-handle';handle.setAttribute('aria-hidden','true');d.prepend(handle);
  let drag,dirty=false;
  d.addEventListener('input',()=>{dirty=true;});
  d.addEventListener('close',()=>{dirty=false;reset();});
  function reset(){drag=null;d.style.removeProperty('--pull');}
  handle.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   drag={id:e.pointerId,y:e.clientY};handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove=e=>{
   if(e.pointerId===drag?.id)d.style.setProperty('--pull',Math.max(0,e.clientY-drag.y)+'px');
  };
  handle.onlostpointercapture=handle.onpointercancel=reset;
  handle.onpointerup=e=>{
   if(e.pointerId!==drag?.id)return;
   const close=e.clientY-drag.y>=64;reset();
   if(!close||!d.open||dirty&&!confirm('Eingaben verwerfen und schließen?'))return;
   if(d.requestClose)d.requestClose();
   else if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();
  };
 }
 // showModal focuses a descendant even when the dialog is created dynamically.
 document.addEventListener('focusin',e=>sheet(e.target.closest(sheets)));
 function modal(title){
  const d=document.createElement('dialog'),heading=document.createElement('h2');
  d.className='hbl-actions';heading.textContent=title;d.setAttribute('aria-label',title);
  d.append(heading);document.body.append(d);
  d.addEventListener('close',()=>d.remove(),{once:true});
  return d;
 }
 function action(d,label,fn){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=()=>{d.close();if(ready())fn?.();};d.append(button);
 }
 // Borrow the existing form for the dialog and put the same node back on close.
 function formDialog(form,title,task=false){
  if(!form||form.closest('dialog')||!ready())return;
  const d=modal(title),slot=document.createComment('HBL form');
  form.before(slot);d.append(form);
  if(!task)action(d,'Abbrechen');
  const restore=()=>{
   if(!slot.parentNode)return;
   slot.replaceWith(form);
   if(task&&!form.hidden)toggleTaskForm(false);
  };
  d.addEventListener('close',restore,{once:true});
  d.addEventListener('submit',()=>queueMicrotask(()=>{
   if(task?form.hidden:!form.querySelector('input').value){restore();d.close();}
  }));
  d.addEventListener('click',()=>{if(task&&form.hidden){restore();d.close();}});
  d.showModal();
 }
 function task(type){
  const form=by('taskForm');
  if(form.hidden){
   toggleTaskForm(true);by('taskType').value=type;updateTaskForm();
  }
  formDialog(form,by('taskFormHeading').textContent,true);
 }
 function edit(value){
  const grid=by('hblMiniGrid');if(!grid)return;
  if(hblPointerDrag?.board===grid)hblPointerEnd({pointerId:hblPointerDrag.id},true);
  grid.toggleAttribute('data-arrange',value);
  by('hblArrange').hidden=!value;
  for(const grip of grid.querySelectorAll('.mini-grip'))grip.hidden=!value;
  if(value)by('hblArrange').querySelector('button').focus({preventScroll:true});
 }
 function menu(id,title,button){
  if(!ready()||!button.isConnected||!button.offsetWidth||document.querySelector('dialog[open]'))return;
  const d=modal(title);
  if(id==='aufgaben'){
   if(!by('taskForm').hidden)action(d,'Eingabe fortsetzen',()=>task());
   else{
    action(d,'Aufgabe erstellen',()=>task('other'));
    action(d,'Korrektur hinzufügen',()=>task('correction'));
   }
   action(d,'Erledigte anzeigen',()=>{
    HblMini.open(id);const done=document.querySelector('.hbl-tasks-done');done.open=true;
    const older=by('olderTasksWrap');if(!older.hidden)older.open=true;
    requestAnimationFrame(()=>done.scrollIntoView({block:'center'}));
   });
  }
  if(id==='termine')action(d,'Termin erstellen',()=>HblCalendar.quickAdd());
  if(id==='notizen'){
   if(!document.querySelector('[data-quick] button').disabled)action(d,'Schnellnotiz erstellen',()=>formDialog(document.querySelector('[data-quick]'),'Schnellnotiz'));
   action(d,'Notizen durchsuchen',()=>document.querySelector('.hbl-notes [data-book]').click());
   if(!hblIsBasic()&&!document.querySelector('.hbl-notes [data-protocol]').disabled)action(d,'Protokoll erstellen',()=>document.querySelector('.hbl-notes [data-protocol]').click());
  }
  if(id==='arbeitszeit'){
   if(hblWorkTrackingMode()==='simple'){
    const toggle=by('hblWorkSimpleToggle');
    const checked=toggle.getAttribute('aria-checked');
    if(!toggle.disabled)action(d,checked==='true'?'Arbeit stoppen':'Arbeit starten',()=>{
     if(toggle.getAttribute('aria-checked')===checked&&hblWorkTrackingMode()==='simple')toggle.click();
     else alert('Die Arbeitszeit hat sich inzwischen geändert. Bitte den aktuellen Stand prüfen.');
    });
   }else{
    const running=!by('hblWorkRunning').hidden;
    const choose=by(running?'hblWorkOptions':'hblWorkChoose');
    if(!choose.disabled)action(d,running?'Laufende Tätigkeit':'Arbeit starten',()=>choose.click());
    if(!by('hblWorkRetro').disabled)action(d,'Zeit nachtragen',()=>by('hblWorkRetro').click());
   }
  }
  action(d,title+' öffnen',()=>HblMini.open(id,false));
  action(d,'Kacheln anordnen',()=>edit(true));
  action(d,'Abbrechen');
  d.showModal();
 }
 let hold;
 function cancel(){clearTimeout(hold?.timer);hold=null;}
 function bind(button,id,title,grid){
  let consumed=false;
  const editing=()=>grid.hasAttribute('data-arrange');
  function show(){
   cancel();if(editing())return;
   consumed=true;menu(id,title,button);
  }
  button.setAttribute('aria-keyshortcuts','Shift+F10');
  button.title=title+' · Für weitere Aktionen gedrückt halten';
  button.onpointerdown=e=>{
   cancel();consumed=false;
   if(!e.isPrimary||e.button!==0||editing())return;
   hold={id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(show,520)};
  };
  button.oncontextmenu=e=>{e.preventDefault();if(!consumed&&(hold||e.pointerType!=='touch'))show();};
  button.onkeydown=e=>{
   consumed=false;
   if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();show();}
  };
  button.onclick=e=>{
   if(consumed&&e.detail){consumed=false;return;}
   if(editing()){button.parentNode.querySelector('.mini-grip').focus();return;}
   HblMini.open(id);
  };
 }
 document.addEventListener('pointermove',e=>{
  if(hold&&(e.pointerId!==hold.id||Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>9))cancel();
 },{passive:true,capture:true});
 window.addEventListener('blur',cancel);
 for(const type of ['pointerup','pointercancel','scroll','hbl-route-changed'])window.addEventListener(type,cancel,true);
 window.addEventListener('hbl-route-changed',()=>{edit(false);document.querySelectorAll('dialog.hbl-actions[open]').forEach(d=>d.close());});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))edit(false);});
 window.addEventListener('hbl-cloud-status',()=>{
  if(ready())return;
  cancel();edit(false);document.querySelectorAll('dialog.hbl-actions[open]').forEach(d=>d.close());
 });
 window.HblActions={bind,edit,phone,formDialog};
})();
