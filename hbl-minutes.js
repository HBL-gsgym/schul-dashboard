(()=>{
'use strict';
const kinds={text:'Text',topic:'TOP',decision:'Beschluss',task:'Aufgabe',vote:'Abstimmung',ink:'Handschrift'};
const meta={school:'Schule',date:'Datum',start:'Beginn',end:'Ende',place:'Ort',author:'Protokollführung',people:'Teilnehmende'};
const fields={task:{who:'Verantwortlich',due:'Frist'},vote:{yes:'Ja',no:'Nein',abstain:'Enthaltungen'}};
const clock=()=>new Date().toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'});
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const block=kind=>({kind,text:''});
function init(n){
 const event=window.HblCalendar?.ongoingMeeting?.();
 n.title=event?.title||'';
 n.minutes={school:window.HblSchool?.currentName?.()||'',date:day(),start:clock(),end:'',
  author:window.hblCurrentUsername||'',place:event?.place||'',people:'',done:false,blocks:[block('text')]};
}
function node(tag,text){
 const el=document.createElement(tag);
 if(text!=null)el.textContent=text;
 return el;
}
function button(text,action){
 const el=node('button',text);
 el.type='button';el.onclick=action;return el;
}
function heading(b,i,m){
 return b.kind==='topic'?'TOP '+m.blocks.slice(0,i+1).filter(t=>t.kind==='topic').length:kinds[b.kind];
}
function grow(field){
 field.style.height='auto';
 field.style.height=(field.scrollHeight+4)+'px';
}
let resize;
function mount(host,n,save,ink,show,preview,dock=()=>{}){
 resize?.disconnect();
 let lastWidth=0;
 resize=new ResizeObserver(()=>{
  if(!host.clientWidth||lastWidth===host.clientWidth)return;
  lastWidth=host.clientWidth;
  host.querySelectorAll('[data-kind] textarea').forEach(grow);
 });
 resize.observe(host);
 const m=n.minutes;
 const bar=node('div'),sheet=node('article'),tools=node('div');
 bar.className='minutes-bar';tools.className='minutes-tools';
 host.append(bar,sheet);
 const status=node('b',m.done?'Abgeschlossen':'Entwurf');
 bar.append(status,button('Drucken / PDF',()=>printMinutes(n,preview)),button(m.done?'Bearbeiten':'Abschließen',()=>{
  if(!m.done){
   if(!n.title.trim()){document.querySelector('#hblNotebook [data-title]').focus();status.textContent='Bitte Titel eintragen';return;}
   if(!m.end&&m.date===day())m.end=clock();
  }
  m.done=!m.done;save();show();
 }));
 const details=node('details'),head=node('div');
 details.open=false;
 head.className='minutes-fields';
 const caption=node('summary');
 function updateCaption(){
  caption.textContent=['Protokollkopf',m.date?m.date.split('-').reverse().join('.'):'Datum wählen',[m.start,m.end].filter(Boolean).join(' – '),m.place,m.author].filter(Boolean).join(' · ');
 }
 updateCaption();details.append(caption,head);
 const summary=node('label','Zusammenfassung ab zwei Einträgen (Beschlüsse, Aufgaben, Abstimmungen)');
 const toggle=node('input');toggle.type='checkbox';toggle.checked=!!m.summary;
 toggle.disabled=m.done;toggle.onchange=()=>{m.summary=toggle.checked;save();};
 summary.prepend(toggle);details.append(summary);
 sheet.append(details,tools);
 function field(obj,key,label){
  const wrap=node('label',label);
  const el=node(key==='people'?'textarea':'input');
  if(key!=='people'){
   el.type=['date','due'].includes(key)?'date':['start','end'].includes(key)?'time':
    ['yes','no','abstain'].includes(key)?'number':'text';
   if(el.type==='number'){el.min='0';el.step='1';el.inputMode='numeric';el.placeholder='–';}
  }
  el.value=obj[key]??'';el.readOnly=m.done;
  el.oninput=el.onchange=()=>{
   if(!el.validity.valid||obj[key]===el.value)return;
   obj[key]=el.value;
   if(obj===m)updateCaption();
   save();
  };
  wrap.append(el);return wrap;
 }
 for(const [key,label] of Object.entries(meta))head.append(field(m,key,label));
 const sections=node('div');sheet.append(sections);
 let active=m.blocks.at(-1),cursor=null;
 function insert(kind){
  const i=m.blocks.indexOf(active);
  const b=block(kind),added=[b];
  if(kind==='ink'){b.page=n.pages.length;n.pages.push([]);}
  if(cursor&&cursor.selectionStart<active.text.length){
   // Split at the caret without dropping selected text.
   const rest=active.text.slice(cursor.selectionStart);
   active.text=active.text.slice(0,cursor.selectionStart);
   added.push({...block('text'),text:rest});
  }else if(kind!=='text'&&m.blocks[i+1]?.kind!=='text')added.push(block('text'));
  const replace=active.kind==='text'&&!active.text&&kind!=='text';
  const at=replace?i:i+1;
  m.blocks.splice(at,replace?1:0,...added);
  active=b;cursor=null;save();render();
  const target=sections.children[at];
  target.scrollIntoView({block:'nearest'});
  if(kind==='ink')ink(b.page,target);
  else target.querySelector('textarea').focus();
 }
 const toggleTools=button('＋ Einfügen',()=>{
  const visible=tools.classList.toggle('expanded');
  toggleTools.setAttribute('aria-expanded',String(visible));
  toggleTools.textContent=visible?'× Schließen':'＋ Einfügen';
 });
 toggleTools.className='minutes-toggle';toggleTools.setAttribute('aria-expanded','false');
 if(!m.done)tools.append(toggleTools);
 if(!m.done)for(const kind of ['topic','decision','task','vote','ink','text']){
  const add=button('+ '+kinds[kind],()=>{if(tools.classList.contains('expanded'))toggleTools.click();insert(kind);});
  add.dataset.insert=kind;tools.append(add);
 }
 function render(){
  dock();sections.replaceChildren();
  m.blocks.forEach((b,i)=>{
   const part=node('section'),top=node('div');
   part.dataset.kind=b.kind;
   top.className='minutes-heading';
   top.append(node('b',heading(b,i,m)));
   if(!m.done&&m.blocks.length>1){
    const remove=button('×',()=>{
     if(!confirm('Diesen Abschnitt entfernen?'))return;
     if(b.kind==='ink'){
      n.pages.splice(b.page,1);
      for(const other of m.blocks)if(other.page>b.page)other.page--;
     }
     m.blocks.splice(i,1);active=m.blocks[Math.max(0,i-1)];cursor=null;save();render();
    });
    remove.setAttribute('aria-label',heading(b,i,m)+' entfernen');top.append(remove);
   }
   part.append(top);sections.append(part);
   part.addEventListener('focusin',e=>{active=b;cursor=e.target.matches('textarea')?e.target:null;});
   if(b.kind==='ink'){
    const img=node('img');img.src=preview(b.page);img.alt='Handschriftlicher Abschnitt';
    if(m.done)part.append(img);
    else{
     const edit=button('',()=>ink(b.page,part));edit.className='minutes-ink';
     edit.append(img,node('span','Mit Stift bearbeiten'));part.append(edit);
    }
   }else{
    const text=node('textarea');
    text.placeholder=b.kind==='text'?'Hier schreiben …':kinds[b.kind]+' eintragen …';
    text.setAttribute('aria-label',heading(b,i,m));text.value=b.text;text.readOnly=m.done;
    const selectText=()=>{active=b;cursor=text;};
    text.onfocus=text.onselect=text.onclick=selectText;
    let displayed=text.value;
    text.oninput=text.onchange=()=>{
     if(displayed===text.value||b.text!==displayed)return;
     displayed=text.value;
     selectText();b.text=text.value;grow(text);save();
    };
    part.append(text);grow(text);
    if(fields[b.kind]){
     const row=node('div');row.className='minutes-fields';
     for(const [key,label] of Object.entries(fields[b.kind]))row.append(field(b,key,label));
     part.append(row);
     if(b.kind==='vote'){
      const total=node('output');
      const inputs=[...row.querySelectorAll('input')];
      const count=()=>{
       const valid=inputs.every(input=>input.validity.valid);
       const votes=inputs.reduce((sum,input)=>sum+Number(input.value),0);
       total.textContent=valid?(votes===1?'1 Stimme':votes+' Stimmen'):'Bitte nur ganze Zahlen ab 0 eintragen.';
      };
      for(const input of inputs){
       const label=input.parentElement;
       const name=label.firstChild.textContent;
       input.setAttribute('aria-label',name);
       input.addEventListener('input',count);input.addEventListener('change',count);
       if(m.done)continue;
       const controls=node('div');controls.className='vote-controls';
       const adjust=delta=>{
        const current=input.valueAsNumber||0;
        input.value=String(Math.max(0,Math.floor(current)+delta));
        input.dispatchEvent(new Event('input',{bubbles:true}));
       };
       const minus=button('−',()=>adjust(-1)),plus=button('+',()=>adjust(1));
       minus.setAttribute('aria-label',name+' verringern');plus.setAttribute('aria-label',name+' erhöhen');
       label.replaceWith(controls);
       const caption=node('span',name);
       controls.append(caption,minus,input,plus);
      }
      count();part.append(total);
     }
    }
   }
  });
 }
 render();
}
function labelled(obj,labels){
 return Object.entries(labels).filter(([k])=>String(obj[k]??'').trim()!=='').map(([k,label])=>{
  const v=String(obj[k]);
  return label+' '+(['date','due'].includes(k)?v.split('-').reverse().join('.'):v);
 }).join('   ·   ');
}
function printMinutes(n,preview){
 const m=n.minutes;
 document.querySelector('#hblMinutesPrint')?.remove();
 const frame=node('iframe');frame.id='hblMinutesPrint';frame.title='Druckansicht';
 frame.style.cssText='position:fixed;left:-200vw;top:0;width:210mm;height:297mm;border:0';
 document.body.append(frame);
 const doc=frame.contentDocument;
 doc.documentElement.lang='de';doc.title=n.title||'Protokoll';
 doc.head.append(node('style',`
 @page{size:A4;margin:18mm}
 dl{margin:8pt 0 14pt;border-top:1pt solid #708396}
 dl div{display:grid;grid-template-columns:34mm 1fr;padding:3pt 0;border-bottom:.5pt solid #d6dfe5}
 dt{font-weight:bold;font-size:10pt}dd{margin:0;white-space:pre-wrap}
 body{font:11pt/1.5 system-ui;color:#172e42;margin:0;overflow-wrap:anywhere}
 h1,h2,h3{break-after:avoid;margin:1em 0 .25em;line-height:1.2}
 h2{border-top:1pt solid #708396;padding-top:6pt;font-size:14pt}
 h3{font-size:11pt;color:#24504b}
 p{white-space:pre-wrap;margin:0 0 8pt;orphans:2;widows:2}
 img{width:100%;break-inside:avoid}
 small{font-size:10pt;letter-spacing:.04em}
 `));
 doc.body.append(node('small',[m.school,'PROTOKOLL',m.done?'':'ENTWURF'].filter(Boolean).join(' · ')),
  node('h1',n.title||'Ohne Titel'));
 const header=node('dl');
 for(const [k,label] of Object.entries(meta)){
  if(k==='school'||!String(m[k]??'').trim())continue;
  const row=node('div');
  row.append(node('dt',label),node('dd',k==='date'?m[k].split('-').reverse().join('.'):m[k]));
  header.append(row);
 }
 doc.body.append(header);
 let topic=0;
 const summary={decision:[],task:[],vote:[]};
 for(const b of m.blocks){
  if(b.kind==='ink'){
   if(!n.pages[b.page]?.length)continue;
   const pic=node('img');pic.alt='Handschrift';pic.src=preview(b.page);doc.body.append(pic);
   continue;
  }
  const text=String(b.text??'').trim();
  const extra=fields[b.kind]?labelled(b,fields[b.kind]):'';
  if(b.kind==='vote'){
   const result=Object.entries(fields.vote).map(([k,label])=>label+' '+(String(b[k]??'').trim()||'–')).join('   ·   ');
   const vote=node('section');
   vote.style.breakInside='avoid';
   vote.append(node('h3',kinds.vote));
   if(text)vote.append(node('p',b.text));
   vote.append(node('p',result));
   doc.body.append(vote);
   if(text||extra)summary.vote.push([text,result].filter(Boolean).join(' · '));
   continue;
  }
  if(!text&&!extra)continue;
  if(b.kind==='topic')doc.body.append(node('h2','TOP '+(++topic)));
  else if(b.kind!=='text')doc.body.append(node('h3',kinds[b.kind]));
  if(text)doc.body.append(node('p',b.text));
  if(extra)doc.body.append(node('p',extra));
  if(Object.hasOwn(summary,b.kind))summary[b.kind].push([text,extra].filter(Boolean).join(' · '));
 }
 if(m.summary&&summary.decision.length+summary.task.length+summary.vote.length>1){
  doc.body.append(node('h2','Zusammenfassung'));
  for(const [kind,entries] of Object.entries(summary)){
   if(!entries.length)continue;
   doc.body.append(node('h3',({decision:'Beschlüsse',task:'Aufgaben',vote:'Abstimmungen'})[kind]));
   for(const entry of entries)doc.body.append(node('p',entry));
  }
 }
 const win=frame.contentWindow;
 win.onafterprint=()=>frame.remove();
 Promise.all([...doc.images].map(img=>img.decode())).then(()=>{
  if(frame.isConnected)win.print();
 }).catch(()=>{frame.remove();alert('Handschrift konnte nicht geladen werden. Bitte erneut versuchen.');});
}
window.HblMinutes={init,mount};
})();
