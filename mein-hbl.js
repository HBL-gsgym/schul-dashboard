/* Persönliche Einstellungen auf Dashboard und Kursseiten. */
window.openMeinHbl=function(){
 const dialog=document.createElement('dialog');
 dialog.className='mein-hbl';
 dialog.setAttribute('aria-labelledby','meinHblTitle');
 const opener=document.activeElement;
 dialog.innerHTML=`
  <header><h2 id="meinHblTitle">Einstellungen</h2><button type="button" data-close>Schließen</button></header>
  <section data-home>
   <div class="settings-search"><input type="search" data-settings-search placeholder="Einstellungen suchen …" aria-label="Einstellungen suchen" autocomplete="off" spellcheck="false"><button type="button" data-clear-filter hidden aria-label="Suche leeren">×</button></div>
   <small role="status" data-settings-result hidden></small>
   <div class="settings-group" role="group" aria-labelledby="workspaceGroup">
    <h3 id="workspaceGroup">Arbeitsplatz</h3>
    <label class="mode-choice"><span>Modus</span><select data-workspace-mode aria-describedby="hblModeInfo"><option value="basic">Basis</option><option value="expert">Experte</option></select></label>
    <small id="hblModeInfo"></small><small role="status" data-mode-status hidden></small>
    <button data-design>Design</button>
    <button data-tiles>Dashboard anpassen</button>
    <button data-arrange-mini hidden>Kacheln anordnen</button>
    <label><span data-tracking-label>Arbeitszeiterfassung</span>
     <select data-work-tracking><option value="detailed">Detailliert</option><option value="simple">Einfach (An/Aus)</option></select>
    </label>
    <label hidden>Intelligente Arbeitsansichten aktivieren<input type="checkbox" role="switch" data-smart-enabled></label>
    <label hidden>Arbeitsansicht<select data-smart-picker></select></label>
    <label hidden>Vorbereitungshinweise anzeigen<input type="checkbox" data-smart-prep></label>
    <label hidden>Unterrichtshinweise anzeigen<input type="checkbox" data-smart-lesson></label>
    <small data-work-tracking-status role="status" hidden></small>
   </div>
   <div class="settings-group" data-services role="group" aria-labelledby="servicesGroup">
    <h3 id="servicesGroup">Konto &amp; Dienste</h3>
    <button data-account>Mein Konto</button>
    <button data-notifications>Benachrichtigungen</button>
    <button type="button" data-help="center">Hilfe-Center</button>
    <button data-sync>Daten &amp; Synchronisierung</button>
   </div>
   <footer><strong>Über HBL</strong><p>Persönlicher Arbeitsplatz für Lehrkräfte · <span data-version></span></p><a href="https://github.com/HBL-gsgym/schul-dashboard/blob/main/CHANGELOG.md" target="_blank" rel="noopener">Änderungsprotokoll</a></footer>
  </section>
  <section data-detail hidden><button data-back>← Zurück</button><label>Dashboard-Ansicht<select data-mini-view><option value="mini">Mini-Kacheln</option><option value="classic">Klassisch</option></select></label><label hidden>Haptisches Feedback<input type="checkbox" data-haptics></label><label>Designwelt<select data-world-choice><option value="organic">Organic</option><option value="professional">Professional</option><option value="glass">Glass</option><option value="futuristic">Futuristic</option></select></label><label>Desktop-Navigation<select data-position><option value="top">Oben</option><option value="bottom">Unten</option><option value="left">Links</option><option value="right">Rechts</option></select></label><label>Darstellung<select data-mode><option value="light">Hell</option><option value="dark">Dunkel</option></select></label></section>`;
 const get=selector=>dialog.querySelector(selector);
 const byId=id=>document.getElementById(id);
 function mark(entry,key){
  if(window.hblNavIcon)entry.prepend(window.hblNavIcon(key));
 }
 for(const [field,key] of Object.entries({design:'palette',tiles:'home','arrange-mini':'grip','tracking-label':'unterricht',account:'account',notifications:'bell',help:'help',sync:'refresh'})){
  mark(get('[data-'+field+']'),key);
 }
 const notifications=get('[data-notifications]');
 notifications.onclick=()=>{
  if(!window.hblCloudUser?.()){
   openSection(notifications);
   const info=document.createElement('p');info.textContent='Melde dich an, um deine Benachrichtigungen einzustellen.';extra.append(info);
   existing('hblCloudLogin','Anmelden');return;
  }
  handedOff=true;dialog.close();window.hblOpenPushSettings(()=>window.openMeinHbl());
 };
 const tilesButton=get('[data-tiles]');
 tilesButton.onclick=()=>{
  openSection(tilesButton);
  if(window.hblIsBasic()){
   const hint=document.createElement('p');
   hint.textContent='Wähle deine Extras. Kacheln kannst du direkt auf dem Dashboard verschieben, minimieren und vergrößern.';
   const group=document.createElement('fieldset');
   const legend=document.createElement('legend');legend.textContent='Extras für Basis';group.append(legend);
   const status=document.createElement('small');status.setAttribute('role','status');
   for(const [key,name] of Object.entries(HBL_BASIC_EXTRAS)){
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.dataset.extra=key;input.checked=window.hblFeatureEnabled(key);
    input.onchange=async()=>{
     if(!window.hblIsBasic()){dialog.close();return;}
     group.disabled=true;status.textContent='Speichert …';
     try{await window.hblSaveWorkspaceMode('basic',{[key]:input.checked});status.textContent='Gespeichert';}
     catch(error){status.textContent=error.message||'Bitte Synchronisierung prüfen.';}
     finally{group.disabled=false;input.checked=window.hblFeatureEnabled(key);}
    };
    label.append(input,name);group.append(label);
   }
   extra.append(hint,group,status);
   if(byId('dashboardBoard'))action('Basislayout zurücksetzen',()=>hblResetTileLayout());
   return;
  }
  if(!byId('dashboardBoard')){
   const p=document.createElement('p');p.textContent='Kacheln lassen sich auf dem Dashboard anpassen.';extra.append(p);
   action('Zum Dashboard',()=>{if(!window.hblNavigate?.('./'))location.href='./';});return;
  }
  const app=hblLayoutProfile()==='app';
  const hint=document.createElement('p');
  hint.textContent=hblWorkLayoutMode?'Diese Einstellungen gelten für die aktuelle Aktivität · '+(app?'installierte App':'Browser')+'.':app?'Diese Einstellungen gelten für deine installierte App.':'Diese Einstellungen gelten für deinen Browser. Links, Stundenplan und Kurse bleiben erreichbar.';
  extra.append(hint);
  function renderRows(){
   extra.querySelectorAll('fieldset').forEach(row=>row.remove());
   for(const el of byId('dashboardBoard').children){
    const spec=HBL_TILE_SPECS.find(s=>s.id===el.dataset.tile);
    if(!spec)continue;
    const row=document.createElement('fieldset'),title=document.createElement('legend');
    title.textContent=spec.title;row.append(title);
    function option(label,checked,disabled,change){
     const wrap=document.createElement('label'),control=document.createElement('input');
     control.type='checkbox';control.checked=checked;control.disabled=disabled;
     control.onchange=()=>change(control.checked);wrap.append(control,label);row.append(wrap);
    }
    option('Auf Dashboard anzeigen',!el.hidden,!hblWorkLayoutMode&&!app&&spec.core,value=>{el.hidden=!value;hblPersistTileLayout();});
    option('Minimiert starten',el.classList.contains('tile-collapsed'),false,value=>hblSetTileFold(el,value,true));
    extra.append(row);
   }
  }
  action('Standardansicht wiederherstellen',()=>{hblResetTileLayout();renderRows();});
  renderRows();
 };
 const accountId=()=>window.hblCloudUser?.()?.id;
 const initialId=accountId();
 let handedOff=false;
 const arrange=get('[data-arrange-mini]');
 arrange.hidden=!document.querySelector('#hblMiniGrid:not([hidden])');
 arrange.onclick=()=>{handedOff=true;dialog.close();HblActions.edit(true);};
 function launch(id,leave=true){
  const target=byId(id);
  if(!target||target.hidden||target.disabled||accountId()!==initialId)return;
  if(leave){handedOff=true;dialog.close();}
  target.click();
 }
 const extra=document.createElement('section');
 extra.hidden=true;dialog.append(extra);
 let origin;
 function action(label,fn){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=fn;extra.append(button);return button;
 }
 function openSection(trigger){
  origin=trigger;extra.replaceChildren();extra.hidden=false;get('[data-home]').hidden=true;
  get('h2').textContent=origin.textContent;
  action('← Zurück',()=>{
   extra.replaceChildren();extra.hidden=true;get('[data-home]').hidden=false;
   get('h2').textContent='Einstellungen';origin.focus();
  }).focus();
 }
 function existing(id,label,leave){
  if(byId(id)&&!byId(id).hidden)action(label,()=>launch(id,leave));
 }
 const chatEntry=document.createElement('button');
 chatEntry.type='button';chatEntry.textContent='Kollegium-Chat';mark(chatEntry,'chat');
 chatEntry.onclick=()=>launch('hblChatToggle');
 const chatTarget=byId('hblChatToggle');
 if(chatTarget&&!chatTarget.hidden)get('[data-services]').append(chatEntry);
 get('[data-account]').onclick=()=>{
  openSection(get('[data-account]'));
  const info=document.createElement('p'),user=window.hblCloudUser?.();
  info.textContent=user?[window.hblCurrentUsername,user.email].filter(Boolean).join(' · '):'Nur lokal · nicht angemeldet';extra.append(info);
  existing('hblCloudLogin','Anmelden');
  existing('hblProfileButton','Benutzernamen ändern');
  if(user&&byId('hblProfileButton')&&!byId('hblProfileButton').hidden){
   const form=document.createElement('form');form.hidden=true;
   form.innerHTML='<label>Bisheriges Passwort<input required type="password" autocomplete="current-password"></label><label>Neues Passwort<input required minlength="10" type="password" autocomplete="new-password"></label><label>Neues Passwort bestätigen<input required type="password" autocomplete="new-password"></label><button>Neues Passwort speichern</button><p role="status"></p>';
   const fields=form.querySelectorAll('input'),submit=form.querySelector('button'),status=form.querySelector('p');
   action('Passwort ändern',()=>{form.hidden=false;fields[0].focus();});extra.append(form);
   form.onsubmit=async event=>{
    event.preventDefault();if(submit.disabled)return;
    if(fields[1].value!==fields[2].value){status.textContent='Die neuen Passwörter stimmen nicht überein.';return;}
    submit.disabled=true;status.textContent='Passwort wird geändert …';
    try{await window.hblChangeOwnPassword(initialId,fields[0].value,fields[1].value);form.reset();status.textContent='Passwort geändert.';}
    catch(error){status.textContent=error.message;}
    finally{submit.disabled=false;}
   };
  }
  existing('hblCloudLogout','Abmelden');
 };
 function syncStatus(){
  const output=extra.querySelector('[data-sync-status]');
  const info=extra.querySelector('[data-sync-info]');
  if(info)window.HblSyncInfo?.details(info);
  if(output)output.textContent=(navigator.onLine?'':'Offline · ')+(byId('hblCloudState')?.textContent||byId('prepStorageStatus')?.textContent||'Speicherstatus noch nicht verfügbar')+(window.HblDocuments?.status?' · '+window.HblDocuments.status.message:'');
 }
 get('[data-sync]').onclick=()=>{
  openSection(get('[data-sync]'));
  const state=document.createElement('p');state.dataset.syncStatus='';state.setAttribute('role','status');const info=document.createElement('div');info.dataset.syncInfo='';
  info.innerHTML='<div data-current-issues role="status"></div><details><summary></summary><ol></ol></details><button type="button" data-help="sync">Fehlercodes erklären</button>';
  extra.append(info,state);syncStatus();
  existing('hblLocalBackup','Lokale Sicherung herunterladen',false);
  existing('hblCloudRefresh','Jetzt abgleichen',false);
  existing('hblCloudRetry','Erneut speichern',false);
  existing('hblCloudImport','Lokale Testdaten übertragen',false);
 };
 const observer=new MutationObserver(syncStatus);
 if(byId('hblCloudState'))observer.observe(byId('hblCloudState'),{childList:true,subtree:true,characterData:true});
 if(byId('prepStorageStatus'))observer.observe(byId('prepStorageStatus'),{childList:true,subtree:true,characterData:true});
 function accountChanged(){if(accountId()!==initialId&&dialog.open)dialog.close();}
 window.addEventListener('hbl-cloud-status',accountChanged);
 window.addEventListener('hbl-sync-details',syncStatus);
 window.addEventListener('online',syncStatus);window.addEventListener('offline',syncStatus);
 dialog.addEventListener('close',()=>{
  observer.disconnect();window.removeEventListener('hbl-cloud-status',accountChanged);
  window.removeEventListener('hbl-sync-details',syncStatus);
  window.removeEventListener('online',syncStatus);window.removeEventListener('offline',syncStatus);
 },{once:true});
 get('[data-version]').textContent='v'+document.querySelector('meta[name="hbl-version"]').content+' Pre-Alpha';
 get('footer').append(document.getElementById('hblCreator').content.cloneNode(true));
 const admin=document.createElement('button');
 admin.dataset.guideAdmin='';admin.type='button';admin.textContent='Administration';mark(admin,'shield');
 let schoolAdmin=false;
 const school= document.createElement('button');school.type='button';school.textContent='Schulzugehörigkeit';
 school.onclick=()=>{handedOff=true;dialog.close();window.hblNavigate('?schule');};
 const tracking=get('[data-work-tracking]'),trackingStatus=get('[data-work-tracking-status]');
 const mode=get('[data-workspace-mode]'),modeStatus=get('[data-mode-status]');
 const prepHints=get('[data-smart-prep]'),smart=get('[data-smart-enabled]'),lesson=get('[data-smart-lesson]'),picker=get('[data-smart-picker]');
 for(const [field,key] of [[smart,'enabled'],[lesson,'lesson'],[prepHints,'preparation']]){
  field.onchange=async()=>{
   field.disabled=true;trackingStatus.hidden=true;
   try{
    if(!serverReady||initialId!==accountId()||window.hblIsBasic())throw Error('Bitte zuerst synchronisieren.');
    prepDone.__smartHintsV1={...prepDone.__smartHintsV1,[key]:field.checked};
    window.dispatchEvent(new Event('hbl-work-mode-changed'));
    await savePrepFile();
   }catch(error){
    trackingStatus.textContent=error.message||'Bitte Synchronisierung prüfen.';
    trackingStatus.hidden=false;
   }finally{field.disabled=false;paintMode();}
  };
 }
 function paintMode(){
  const basic=window.hblIsBasic();
  mode.value=basic?'basic':'expert';
  get('#hblModeInfo').textContent=basic?'Einfacher Zeitschalter und vier wählbare Extras.':'Alle Werkzeuge, Aktivitätslayouts und detaillierte Zeiterfassung verfügbar.';
  smart.parentElement.hidden=basic;
  smart.checked=prepDone.__smartHintsV1?.enabled!==false;
  prepHints.checked=prepDone.__smartHintsV1?.preparation!==false;
  prepHints.parentElement.hidden=basic||!smart.checked;
  lesson.checked=prepDone.__smartHintsV1?.lesson!==false;
  lesson.parentElement.hidden=basic||!smart.checked;
  picker.parentElement.hidden=basic||!smart.checked||window.hblWorkTrackingMode()!=='simple';
  if(!picker.parentElement.hidden)window.HblSmart.picker(picker);
  tracking.parentElement.hidden=basic;
  tracking.value=window.hblWorkTrackingMode();
  tilesButton.lastChild.textContent=basic?'Extras auswählen':'Dashboard anpassen';
  if(dialog.open)filterSettings();
 }
 mode.onchange=async()=>{
  mode.disabled=true;tilesButton.disabled=true;modeStatus.hidden=false;modeStatus.textContent='Speichert …';
  try{await window.hblSaveWorkspaceMode(mode.value,{});modeStatus.hidden=true;}
  catch(error){modeStatus.textContent=error.message||'Bitte Synchronisierung prüfen.';}
  finally{mode.disabled=false;tilesButton.disabled=false;paintMode();}
 };
 paintMode();
 window.addEventListener('hbl-work-mode-changed',paintMode);
 dialog.addEventListener('close',()=>window.removeEventListener('hbl-work-mode-changed',paintMode),{once:true});
 tracking.onchange=async()=>{
  tracking.disabled=true;trackingStatus.hidden=true;
  try{await window.hblSaveWorkTrackingMode(tracking.value);}
  catch(error){
   trackingStatus.textContent=error.message||'Die Einstellung konnte nicht synchronisiert werden.';
   trackingStatus.hidden=false;
  }finally{tracking.value=window.hblWorkTrackingMode();tracking.disabled=false;}
 };
 const accountEntry=get('[data-account]');
 accountEntry.addEventListener('click',()=>queueMicrotask(()=>{
  if(dialog.open&&school.dataset.available==='true')extra.append(school);
 }));
 admin.onclick=()=>{
  if(schoolAdmin||window.hblCanManageUsers?.()){
   handedOff=true;dialog.close();
   if(schoolAdmin)window.hblNavigate('?administration');else window.hblOpenAdminUsers?.();
  }
 };
 function syncAdminAccess(){
  const allowed=schoolAdmin||!!window.hblCanManageUsers?.();
  if(allowed&&!admin.isConnected)get('[data-services]').append(admin);
  else if(!allowed&&admin.isConnected)admin.remove();
  if(dialog.open)filterSettings();
 }
 syncAdminAccess();
 window.HblSchool?.accountAccess().then(data=>{
  if(!dialog.open||accountId()!==initialId)return;
  schoolAdmin=!!data?.admin;school.dataset.available=String(!!data?.available);
  if(data?.available&&(get('h2').textContent==='Mein Konto'))extra.append(school);
  syncAdminAccess();
 });
 window.addEventListener('hbl-admin-rights-changed',syncAdminAccess);
 dialog.addEventListener('close',()=>window.removeEventListener('hbl-admin-rights-changed',syncAdminAccess),{once:true});
 function showDesign(detail){
  get('[data-home]').hidden=detail;get('[data-detail]').hidden=!detail;
  get('h2').textContent=detail?'Design':'Einstellungen';
  get('[data-world-choice]').value=document.documentElement.dataset.world;
  get('[data-position]').parentElement.hidden=document.documentElement.dataset.platform!=='desktop';
  const feedback=get('[data-haptics]');
  feedback.parentElement.hidden=!window.HblActions?.hapticsAvailable();
  feedback.checked=prepDone.__workspace?.haptics!==false;
  feedback.onchange=()=>{window.hblWorkspace.change({haptics:feedback.checked});if(feedback.checked)HblActions.pulse(150);};
  get('[data-mini-view]').value=HblMini.preference()?'mini':'classic';
  get('[data-position]').value=document.documentElement.dataset.dock;
  get('[data-mode]').value=document.body.classList.contains('dark')?'dark':'light';
  get(detail?'[data-back]':'[data-design]').focus();
 }
 get('[data-design]').onclick=()=>{
  showDesign(true);
  if(query.value.trim()){
   const match=designFields.find(([,terms,allowed])=>(!allowed||allowed())&&normalize(query.value).split(/\s+/).every(word=>normalize(terms).includes(word)));
   if(match)get('[data-'+match[0]+']').focus();
  }
 };
 get('[data-world-choice]').onchange=e=>window.hblWorkspace.change({theme:e.target.value});
 get('[data-mini-view]').onchange=e=>HblMini.choose(e.target.value==='mini');
 get('[data-position]').onchange=e=>window.hblWorkspace.change({position:e.target.value});
 get('[data-back]').onclick=()=>showDesign(false);
 get('[data-mode]').onchange=event=>{
  if((event.target.value==='dark')!==document.body.classList.contains('dark'))toggleTheme();
 };
 get('[data-close]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{dialog.remove();if(!handedOff)opener?.focus();},{once:true});
 // Filter the actual controls. An unavailable action never becomes a search result.
 const home=get('[data-home]'),query=get('[data-settings-search]'),status=get('[data-settings-result]');
 const clear=get('[data-clear-filter]');
 const normalize=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/[-/]/g,' ').trim();
 const available=id=>byId(id)&&!byId(id).hidden;
 const designFields=[
  ['mode','Darstellung Hell Dunkel Dunkelmodus Nachtmodus Dark Mode Light'],
  ['world-choice','Designwelt Farben Theme Organic Professional Glass Futuristic'],
  ['mini-view','Dashboard Ansicht Mini Kacheln Minikacheln Klassisch'],
  ['position','Desktop Navigation Menüleiste Position oben unten rechts links',()=>document.documentElement.dataset.platform==='desktop'],
  ['haptics','Haptisches Feedback Vibration vibrieren Berührung',()=>window.HblActions?.hapticsAvailable()]
 ];
 const hints=new Map([
  [get('[data-design]'),'Farben, Hell- oder Dunkelmodus und Ansicht'],
  [arrange,'Reihenfolge der Mini-Kacheln ändern'],
  [get('[data-account]'),'Profil und Zugang verwalten'],
  [notifications,'Push-Mitteilungen und Ruhezeiten festlegen'],
  [get('[data-help]'),'Anleitungen und Antworten finden'],
  [get('[data-sync]'),'Speicherstand prüfen und Daten abgleichen'],
  [chatEntry,'Nachrichten im Kollegium öffnen'],
  [admin,'Benutzer und Zugänge verwalten']
 ]);
 function describe(button,hint){
  let span=button.querySelector('.setting-name');
  if(!span){
   span=document.createElement('span');span.className='setting-name';
   span.append(button.lastChild);button.append(span);
  }
  span.dataset.hint=hint;button.setAttribute('aria-description',hint);
 }
 for(const [button,hint] of hints)describe(button,hint);
 function filterSettings(){
  const basic=window.hblIsBasic();
  describe(tilesButton,basic?'Zusätzliche Werkzeuge aktivieren':'Kacheln einblenden oder minimieren');
  const words=normalize(query.value).split(/\s+/).filter(Boolean);
  const matches=text=>words.every(word=>normalize(text).includes(word));
  const options=designFields.filter(([, ,allowed])=>!allowed||allowed());
  const keys=new Map([
   [get('[data-design]'),options.map(o=>o[1]).join(' ')],
   [tilesButton,basic?Object.values(HBL_BASIC_EXTRAS).join(' '):HBL_TILE_SPECS.map(s=>s.title).join(' ')+' Standardansicht zurücksetzen'],
   [mode.parentElement,'Basis Experte Arbeitszeit einfach detailliert'],
   [smart.parentElement,'Smart Workspace Automatik Dashboard Arbeitsansicht'],
   [tracking.parentElement,'Timer Stoppuhr Arbeitszeit einfach detailliert'],
   [get('[data-account]'),[available('hblProfileButton')?'Benutzername Passwort Kennwort ändern':'',available('hblCloudLogout')?'Abmelden Logout':'',school.dataset.available==='true'?'Schule Schulzugehörigkeit Fachgruppen Gremien':''].join(' ')],
   [get('[data-sync]'),[available('hblLocalBackup')?'Backup Sicherung herunterladen':'',available('hblCloudRetry')?'Erneut speichern':'',available('hblCloudImport')?'Import Testdaten übertragen':'','Cloud Sync'].join(' ')],
   [admin,schoolAdmin?'Schule Lehrkräfte Anträge Fachgruppen Gremien':'Einladen Einladung'],
   [notifications,'Nachrichten Benachrichtigung Push']
  ]);
  let count=0;
  for(const group of home.querySelectorAll('.settings-group')){
   let found=0;
   for(const el of group.querySelectorAll(':scope > button,:scope > label')){
    const name=el.querySelector('.setting-name');
    const text=[group.querySelector('h3').textContent,el.textContent,name?.dataset.hint,keys.get(el)].join(' ');
    const hit=!el.hidden&&matches(text);
    el.toggleAttribute('data-filtered',!hit);
    if(hit)found++;
   }
   group.toggleAttribute('data-filtered',!found);count+=found;
  }
  get('#hblModeInfo').toggleAttribute('data-filtered',mode.parentElement.hasAttribute('data-filtered'));
  get('footer').hidden=!!words.length;
  clear.hidden=!query.value;status.hidden=!words.length;
  status.textContent=count?count+' passende '+(count===1?'Einstellung':'Einstellungen'):'Keine Treffer. Versuche einen anderen Begriff.';
 }
 function resetSearch(){query.value='';filterSettings();query.focus();}
 query.oninput=filterSettings;clear.onclick=resetSearch;
 query.onkeydown=e=>{
  if(e.key==='Escape'&&query.value){e.preventDefault();resetSearch();}
  if(e.key==='Enter'&&query.value.trim()&&!e.isComposing){
   e.preventDefault();
   const target=home.querySelector('.settings-group > :is(button,label):not([hidden],[data-filtered])');
   if(target?.matches('button'))target.click();else target?.querySelector('select')?.focus();
  }
 };
 filterSettings();
 document.body.append(dialog);dialog.showModal();
};
