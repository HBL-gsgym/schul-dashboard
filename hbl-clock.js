/* One minute-precision picker. The original form owns validation and storage. */
(()=>{
 const pad=n=>String(n).padStart(2,'0');
 function eligible(el){
  return el instanceof HTMLInputElement && el.type==='time' && !el.disabled && !el.readOnly &&
   !el.matches(':disabled') && (!el.step||el.step==='60') && el.value.length<=5;
 }
 function open(source){
  if(document.getElementById('hblClock'))return;
  const dialog=document.createElement('dialog');
  dialog.id='hblClock';
  dialog.setAttribute('aria-labelledby','hblClockTitle');
  dialog.innerHTML=`<form>
   <strong id="hblClockTitle">Uhrzeit wählen</strong>
   <div class="clock-columns"></div>
   <div class="clock-actions">
    <button type="button" data-clear>Löschen</button>
    <button type="button" data-cancel>Abbrechen</button>
    <button type="submit" class="primary">Übernehmen</button>
   </div></form>`;
  const form=dialog.querySelector('form');
  const label=source.labels?.[0]?.firstChild?.textContent?.trim();
  if(label)dialog.querySelector('strong').textContent=label+' · Uhrzeit';
  const initial=(source.value||new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'})).split(':');
  function column(name,count,index){
   const col=document.createElement('div');
   col.innerHTML=`<label>${name}<input required inputmode="numeric" autocomplete="off" maxlength="2" pattern="[0-9]{1,2}"></label>
    <div class="clock-wheel" aria-hidden="true"></div>`;
   form.querySelector('.clock-columns').append(col);
   const input=col.querySelector('input'),wheel=col.lastElementChild;
   const options=Array.from({length:count},(_,i)=>{
    const row=document.createElement('div');
    row.textContent=pad(i);
    row.onclick=()=>select(i);
    wheel.append(row);
    return row;
   });
   const step=()=>options[0].getBoundingClientRect().height;
   let selected;
   function mark(i){
    selected?.classList.remove('selected');
    selected=options[i];
    selected?.classList.add('selected');
   }
   function select(i){
    input.value=pad(i);
    input.setCustomValidity('');
    mark(i);
    wheel.scrollTop=i*step();
   }
   wheel.onscroll=()=>{
    const i=Math.max(0,Math.min(count-1,Math.round(wheel.scrollTop/step())));
    if(selected!==options[i]){
     mark(i);input.value=pad(i);input.setCustomValidity('');
    }
   };
   input.onfocus=()=>input.select();
   input.oninput=()=>{
    const ok=/^\d{1,2}$/.test(input.value)&&Number(input.value)<count;
    input.setCustomValidity(ok?'':'Bitte 00 bis '+(count-1)+' eingeben.');
    if(ok){mark(+input.value);wheel.scrollTop=Number(input.value)*step();}
   };
   input.onkeydown=e=>{
    if(['ArrowUp','ArrowDown'].includes(e.key)){
     e.preventDefault();
     select(((Number(input.value)||0)+count+(e.key==='ArrowUp'?1:-1))%count);
    }
   };
   return {input,init:()=>select(Number(initial[index]))};
  }
  const hours=column('Stunden',24,0),minutes=column('Minuten',60,1);
  const parent=source.closest('dialog');
  function close(){
   parent?.removeEventListener('close',close);
   dialog.close();dialog.remove();
   if(source.isConnected&&(!parent||parent.open))source.focus({preventScroll:true});
  }
  function apply(value){
   close();
   if(!source.isConnected||!eligible(source)||source.value===value)return;
   source.value=value;
   for(const type of ['input','change'])source.dispatchEvent(new Event(type,{bubbles:true}));
  }
  form.onsubmit=e=>{e.preventDefault();apply(pad(hours.input.value)+':'+pad(minutes.input.value));};
  form.querySelector('[data-clear]').onclick=()=>apply('');
  form.querySelector('[data-cancel]').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  parent?.addEventListener('close',close);
  document.body.append(dialog);
  dialog.querySelector('strong').tabIndex=-1;
  dialog.querySelector('strong').autofocus=true;
  dialog.showModal();
  hours.init();minutes.init();
 }
 document.addEventListener('pointerdown',e=>{
  if(eligible(e.target)&&e.button===0)e.preventDefault();
 },true);
 function activate(e){
  if(!eligible(e.target))return;
  e.preventDefault();
  open(e.target);
 }
 document.addEventListener('click',activate,true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '||(e.altKey&&e.key==='ArrowDown'))activate(e);
 },true);
})();
