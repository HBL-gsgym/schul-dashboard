/* School organization shares the dashboard navigation and account session. */
(()=>{
 let host,screen,view='overview',overview,adminData,epoch=0;
 const labels={overview:'Übersicht',teachers:'Lehrkräfte',requests:'Anträge',subjects:'Fachgruppen',committees:'Gremien',accounts:'Benutzerkonten',settings:'Schuleinstellungen'};
 const statuses={active:'Bestätigt',invited:'Eingeladen',suspended:'Gesperrt',revoked:'Entzogen',pending:'Offen',approved:'Bestätigt',rejected:'Abgelehnt'};
 const kinds={join:'Schulbeitritt',membership:'Mitgliedschaft',subject:'Vorgeschlagenes Fach',committee:'Vorgeschlagenes Gremium'};
 const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const button=(text,fn)=>{const e=node('button',text);e.type='button';e.onclick=fn;return e;};
 const call=async(op,p={})=>{
  const response=await window.hblCloudClient.rpc('hbl_school_action',{op,p});
  if(response.error)throw Error(response.error.code==='42501'?'Für diese Aktion fehlt die Berechtigung.':response.error.code==='23505'?'Dieser Eintrag ist bereits vorhanden.':response.error.message);
  return response.data;
 };
 const groups=()=>overview?.groups||[];
 const groupName=id=>(adminData?.groups||groups()).find(g=>g.id===id)?.name||'';
 const memberName=m=>{
  const id=m.user_id||m.id;
  if(id&&id===window.hblCloudUser?.()?.id&&window.hblCurrentUsername)return window.hblCurrentUsername;
  const member=adminData?.members?.find(item=>item.user_id===id)||m;
  return [member.first_name,member.last_name].filter(Boolean).join(' ')||m.name||'Lehrkraft';
 };
 function input(label,name,type='text',value='',required=false){
  const row=node('label',label),field=node('input');Object.assign(field,{name,type,value,required});row.append(field);return row;
 }
 function select(label,name,entries){
  const row=node('label',label),field=node('select');field.name=name;
  for(const [value,title] of entries){const option=node('option',title);option.value=value;field.append(option);}
  row.append(field);return row;
 }
 function groupChooser(list,selected=[]){
  const wrap=node('fieldset');wrap.className='hbl-school-choices';wrap.append(node('legend','Auswahl'));
  const search=node('input');search.type='search';search.placeholder='Auswahl durchsuchen';search.setAttribute('aria-label','Auswahl durchsuchen');
  wrap.append(search);
  for(const g of list){
   const row=input(g.name,'group','checkbox',g.id);row.querySelector('input').checked=selected.includes(g.id);
   row.dataset.choice=g.name.toLocaleLowerCase('de');wrap.append(row);
  }
  search.oninput=()=>{for(const r of wrap.querySelectorAll('[data-choice]'))r.hidden=!r.dataset.choice.includes(search.value.toLocaleLowerCase('de').trim());};
  return wrap;
 }
 function form(children,text,fn){
  const f=node('form');f.className='hbl-school-form';f.append(...children);
  const submit=node('button',text);submit.type='submit';
  const note=node('p');note.setAttribute('role','status');
  f.onsubmit=async e=>{
   e.preventDefault();submit.disabled=true;note.textContent='Wird verarbeitet …';
   try{await fn(new FormData(f),note);if(note.textContent==='Wird verarbeitet …')note.textContent='Gespeichert';}
   catch(error){note.textContent=error.message;}
   finally{submit.disabled=false;}
  };
  f.append(submit,note);return f;
 }
 async function change(op,params){await call(op,params);await load();}
 function section(title,...children){const box=node('section');box.className='hbl-school-section';box.append(node('h2',title),...children);return box;}
 function bindMembership(field,m,id,name,message,refresh){
  const restrict=()=>{field.disabled=m.user_id===window.hblCloudUser?.()?.id||!field.checked&&!['active','invited'].includes(m.status);};
  restrict();
  field.onchange=async()=>{
   const enabled=field.checked;
   field.disabled=true;
   message.textContent=name+' wird gespeichert …';
   try{
    await call('group_member',{user_id:m.user_id,group_id:id,enabled});
    if(!field.isConnected)return;
    m.groups=enabled?[...new Set([...m.groups,id])]:m.groups.filter(g=>g!==id);
    refresh();
    message.textContent=name+(enabled?' hinzugefügt.':' entfernt.');
   }catch(error){
    field.checked=!enabled;message.textContent=name+' · '+error.message;
   }finally{restrict();}
  };
 }
 function teacherProfile(m){
  const card=node('article'),title=node('div'),summary=node('p');
  title.className='school-profile-title';
  const self=m.user_id===window.hblCloudUser?.()?.id;
  title.append(node('strong',memberName(m)),node('span','Schulzugang: '+(statuses[m.status]||'Unbekannt')));
  card.append(title,summary);
  function refresh(){
   const names=m.groups.map(groupName).filter(Boolean);
   summary.textContent=(m.status==='active'?'Gruppen: ':'Hinterlegte Gruppen: ')+(names.join(', ')||'Keine');
   card.dataset.memberSearch=[memberName(m),...names].join(' ').toLocaleLowerCase('de');
  }
  refresh();
  if(self){
   card.append(node('small','Eigenes Profil · Änderungen über „Schulzugehörigkeit“ beantragen.'));
   return card;
  }
  const access=node('details');
  access.append(node('summary','Schulzugang ändern'));
  const actions=[['active','Bestätigen'],['suspended','Sperren'],['revoked','Entziehen']];
  const status=select('Änderung','status',[['','Bitte wählen'],...actions.filter(([value])=>value!==m.status)]);
  status.querySelector('select').required=true;
  access.append(form([status],'Status speichern',(d,note)=>{
   if(d.get('status')==='revoked'&&!confirm('Schulzugehörigkeit und Gruppenmitgliedschaften entziehen?')){
    note.textContent='Schulzugang unverändert.';
    return;
   }
   return change('member_status',{user_id:m.user_id,status:d.get('status')});
  }));
  const editor=node('details');editor.append(node('summary','Gruppen bearbeiten'));
  editor.ontoggle=()=>{
   if(!editor.open||editor.querySelector('.school-memberships'))return;
   const body=node('div');body.className='school-memberships';
   const message=node('small');message.setAttribute('role','status');
   message.textContent='Jedes Häkchen wird sofort gespeichert.';
   body.append(message);
   for(const [kind,label] of [['subject','Fachgruppen'],['committee','Gremien']]){
    const options=groups().filter(g=>g.kind===kind&&g.active!==false);
    const box=groupChooser(options,m.groups);
    box.querySelector('legend').textContent=label;
    const search=box.querySelector('input[type=search]');
    search.placeholder=label+' durchsuchen';search.setAttribute('aria-label',search.placeholder);
    if(options.length<6)search.remove();
    if(!options.length)box.append(node('small','Keine Gruppen verfügbar.'));
    for(const field of box.querySelectorAll('input[type=checkbox]')){
     const id=field.value,name=groupName(id);
     bindMembership(field,m,id,name,message,refresh);
    }
    body.append(box);
   }
   editor.append(body);
  };
  card.append(editor,access);return card;
 }
 function teacherPane(){
  const actions=node('div');actions.className='school-intake';
  const identity=()=>[input('Vorname','first_name','text','',true),input('Nachname','last_name','text','',true)];
  function choices(){
   return [['subject','Fachgruppen'],['committee','Gremien']].map(([kind,title])=>{
    const box=groupChooser(groups().filter(g=>g.kind===kind));
    box.querySelector('legend').textContent=title;
    const search=box.querySelector('input[type=search]');
    search.placeholder=title+' durchsuchen';search.setAttribute('aria-label',search.placeholder);
    return box;
   });
  }
  const invite=node('details'),existing=node('details');
  invite.name=existing.name='school-intake';
  actions.append(invite,existing);
  invite.append(node('summary','+ Neu einladen'),node('p','Für Lehrkräfte ohne HBL-Konto. Gib den Link anschließend persönlich weiter.'));
  const invitation=form([...identity(),input('E-Mail','email','email','',true),...choices()],'Einladungslink erstellen',async(data,note)=>{
   const params=Object.fromEntries(data);params.groups=data.getAll('group');
   const result=await hblCloudClient.functions.invoke('hbl-school-invite',{body:params});
   if(result.error){
    const failure=await result.error.context?.json?.().catch(()=>null);
    if(failure?.error?.startsWith('Konto bereits vorhanden')){
     note.replaceChildren(node('span','Für diese Adresse gibt es bereits ein Konto.'),button('Konto suchen',()=>{
      existing.open=true;invite.open=false;
      filter.value=params.email.trim();filter.oninput();filter.focus();
      for(const key of ['first_name','last_name'])assignment.elements[key].value=params[key];
     }));return;
    }
    throw Error(failure?.error||'Einladung fehlgeschlagen.');
   }
   if(!result.data?.action_link)throw Error('Kein Einladungslink erhalten.');
   const link=node('input');link.value=result.data.action_link;link.readOnly=true;link.setAttribute('aria-label','Einmaliger Einrichtungslink');
   const feedback=node('span');feedback.setAttribute('role','status');
   const copy=button('Link kopieren',async()=>{
    try{await navigator.clipboard.writeText(link.value);feedback.textContent='Link kopiert.';}
    catch(_){link.focus();link.select();feedback.textContent='Bitte den markierten Link manuell kopieren.';}
   });
   invitation.replaceChildren(node('strong','Einladung für '+params.email),node('span','Nur einmal verwendbar. Bitte nicht selbst öffnen.'),link,copy,feedback,button('Fertig',()=>{link.value='';void load();}));
   copy.focus();
  });
  invite.append(invitation);
  existing.append(node('summary','Konto übernehmen'),node('p','Für bestehende HBL-Konten. Der persönliche Arbeitsplatz bleibt erhalten.'));
  const filter=node('input');filter.type='search';filter.placeholder='Benutzername oder E-Mail';filter.setAttribute('aria-label',filter.placeholder);
  const accounts=new Map(adminData.eligible.map(a=>[a.id,a]));
  const approved=new Set(accounts.keys());
  const directory=node('div');directory.className='hbl-school-directory';
  const status=node('small');status.setAttribute('role','status');
  const account=select('Konto','user_id',[]),picker=account.querySelector('select');picker.required=true;
  const consent=input('Dieses Konto der Schule zuweisen','confirm','checkbox','yes',true);
  const check=consent.querySelector('input');
  picker.onchange=()=>{check.checked=false;consent.firstChild.textContent=(accounts.get(picker.value)?.email||'Dieses Konto')+' der Schule zuweisen';};
  filter.oninput=()=>{
   const q=filter.value.trim().toLocaleLowerCase('de');
   const matches=[...accounts.values()].filter(a=>[a.username,a.email].join(' ').toLocaleLowerCase('de').includes(q));
   picker.replaceChildren(new Option('Bitte auswählen',''));
   for(const a of matches)picker.add(new Option([a.username,a.email].filter(Boolean).join(' · '),a.id));
   if(matches.length===1)picker.selectedIndex=1;
   picker.onchange();
   status.textContent=matches.length?matches.length+' zuweisbar · Ohne Schulzuordnung':'Kein passendes freigegebenes Konto. Alternativ kann die Lehrkraft den Schulbeitritt beantragen.';
  };
  filter.oninput();
  directory.append(filter,status,account);
  const assignment=form([directory,...identity(),...choices(),consent],'Der Schule zuweisen',async d=>{
   const selected=accounts.get(d.get('user_id'));
   if(!selected||!d.has('confirm'))throw Error('Bitte die Zuordnung bestätigen.');
   if(!approved.has(selected.id))await call('allow_existing',{email:selected.email});
   await change('assign_existing',{user_id:selected.id,first_name:d.get('first_name'),last_name:d.get('last_name'),groups:d.getAll('group')});
  });
  existing.append(assignment);
  let loaded=false;
  existing.ontoggle=async()=>{
   if(!existing.open||loaded||!window.hblCanManageUsers?.())return;
   loaded=true;status.textContent='Konten werden geladen …';
   try{
    const users=await window.hblListManagedUsers();
    if(!existing.isConnected)return;
    const members=new Set(adminData.members.map(m=>m.user_id));
    for(const a of users)if(a.is_member&&a.confirmed_at&&!members.has(a.id))accounts.set(a.id,a);
    filter.oninput();
   }catch(error){loaded=false;status.textContent=error.message;}
  };
  const search=node('input');search.type='search';search.placeholder='Name, Fachgruppe oder Gremium suchen';search.setAttribute('aria-label',search.placeholder);
  const list=node('div');list.className='school-profiles';
  for(const m of [...adminData.members].sort((a,b)=>memberName(a).localeCompare(memberName(b),'de'))){
   list.append(teacherProfile(m));
  }
  search.oninput=()=>{for(const row of list.children)row.hidden=!row.dataset.memberSearch.includes(search.value.toLocaleLowerCase('de').trim());};
  return section('Lehrkräfte',actions,search,list);
 }
 function groupCard(g,candidates){
  const card=node('details'),summary=node('summary'),counts=node('small');
  card.className='school-group';
  summary.append(node('strong',g.name),counts);card.append(summary);
  const assigned=m=>m.groups.includes(g.id);
  function refresh(){
   const members=candidates.filter(assigned);
   const active=members.filter(m=>m.status==='active').length,invited=members.length-active;
   counts.textContent=active+(active===1?' Mitglied':' Mitglieder')+
    (invited?' · '+invited+(invited===1?' Einladung offen':' Einladungen offen'):'');
  }
  refresh();
  const settings=node('details');
  const active=input('Im Katalog verfügbar','active','checkbox','yes');
  active.querySelector('input').checked=g.active!==false;
  settings.append(node('summary','Gruppe bearbeiten'),form([input('Name','name','text',g.name,true),active],'Gruppe speichern',
   d=>change('group_settings',{group_id:g.id,name:d.get('name').trim(),active:d.has('active')})));
  card.append(settings);
  if(g.active===false)return card;
  card.ontoggle=()=>{
   if(!card.open||card.querySelector('.school-roster'))return;
   const roster=node('div'),search=node('input'),message=node('small'),list=node('div');
   roster.className='school-roster';list.className='school-memberships';
   search.type='search';search.placeholder='Lehrkraft suchen';search.setAttribute('aria-label',search.placeholder);
   message.setAttribute('role','status');message.textContent='Änderungen werden sofort gespeichert.';
   const empty=node('p','Keine passende Lehrkraft gefunden.');
   const rows=[];
   for(const m of [...candidates].sort((a,b)=>Number(assigned(b))-Number(assigned(a)))){
    const name=memberName(m),self=m.user_id===window.hblCloudUser?.()?.id;
    const label=input(name+(self?' (du)':'')+(m.status==='invited'?' · Eingeladen':''),'member','checkbox',m.user_id);
    const field=label.querySelector('input');field.checked=assigned(m);
    label.prepend(field);
    bindMembership(field,m,g.id,name,message,refresh);
    rows.push({label,name:name.toLocaleLowerCase('de')});list.append(label);
   }
   search.oninput=()=>{
    const q=search.value.trim().toLocaleLowerCase('de');
    for(const row of rows)row.label.hidden=!row.name.includes(q);
    empty.hidden=rows.some(row=>!row.label.hidden);
   };
   search.oninput();
   roster.append(search,message,list,empty);settings.before(roster);
  };
  return card;
 }
 function groupPane(kind){
  const title=kind==='subject'?'Fachgruppen':'Gremien';
  const create=node('details'),archive=node('details'),list=node('div'),search=node('input');
  create.append(node('summary',kind==='subject'?'+ Fachgruppe':'+ Gremium'));
  archive.append(node('summary','Archiviert'));
  const candidates=adminData.members.filter(m=>['active','invited'].includes(m.status))
   .sort((a,b)=>memberName(a).localeCompare(memberName(b),'de'));
  const cards=(adminData.groups||groups()).filter(g=>g.kind===kind).map(g=>{
   const card=groupCard(g,candidates);
   (g.active===false?archive:list).append(card);
   return {card,name:g.name.toLocaleLowerCase('de')};
  });
  const empty=node('p','Keine passenden Gruppen gefunden.');
  search.type='search';search.placeholder=title+' durchsuchen';search.setAttribute('aria-label',search.placeholder);
  search.oninput=()=>{
   const q=search.value.trim().toLocaleLowerCase('de');
   for(const row of cards)row.card.hidden=!row.name.includes(q);
   archive.hidden=!archive.querySelector('.school-group:not([hidden])');
   if(q)archive.open=!archive.hidden;
   empty.hidden=cards.some(row=>!row.card.hidden);
  };
  search.oninput();
  create.append(form([input('Neuer Name','name','text','',true)],'Hinzufügen',d=>{
   const name=String(d.get('name')).trim();
   const close=groups().find(g=>g.kind===kind&&(g.name.toLocaleLowerCase('de').includes(name.toLocaleLowerCase('de'))||name.toLocaleLowerCase('de').includes(g.name.toLocaleLowerCase('de'))));
   if(close&&!confirm('Ähnlicher Eintrag: '+close.name+'. Trotzdem hinzufügen?'))return;
   return change('create_group',{kind,name});
  }));
  const pane=section(title,create,search,list,archive,empty);
  pane.classList.add('school-catalog');return pane;
 }
 function requestPane(){
  const requests=adminData.requests;
  const box=section('Anträge · '+requests.length+' offen');
  const notice=node('p');notice.className='school-decision';notice.setAttribute('role','status');
  box.append(notice);
  const errors={
   'Account unavailable':'Das Konto ist nicht verfügbar. Bitte den Kontostatus prüfen.',
   'Restore suspended member explicitly':'Bitte zuerst unter „Lehrkräfte“ den Schulzugang wieder aktivieren.',
   'Confirm school membership first':'Bitte zuerst den Schulbeitritt bestätigen.',
   'Group unavailable':'Diese Gruppe ist nicht mehr verfügbar. Bitte den Katalog prüfen.'
  };
  for(const [index,r] of requests.entries()){
   const row=node('article');row.className='school-request';
   const own=r.user_id===window.hblCloudUser?.()?.id;
   const name=memberName(r),target=r.proposed_name||groupName(r.group_id);
   const group=(adminData.groups||groups()).find(g=>g.id===r.group_id);
   const kind=r.kind==='membership'&&group?(group.kind==='subject'?'Fachgruppe':'Gremium'):kinds[r.kind];
   row.append(node('small',kind),node('strong',name+(own?' (du)':'')));
   if(target)row.append(node('span',target));
   if(r.kind==='subject'||r.kind==='committee')row.append(node('small','Die Bestätigung ergänzt den Katalog. Sie vergibt keine Mitgliedschaft.'));
   if(own&&(!adminData.sole_admin||!['membership','subject','committee'].includes(r.kind))){
    row.append(node('p','Ein anderer Schuladmin muss deinen Antrag entscheiden.'));
   }else{
    const actions=node('div'),status=node('small');
    status.setAttribute('role','status');
    for(const [label,approved] of [['Bestätigen',true],['Ablehnen',false]]){
     const choice=button(label,async()=>{
      if(box.hasAttribute('aria-busy'))return;
      box.setAttribute('aria-busy','true');
      const buttons=box.querySelectorAll('button');
      buttons.forEach(b=>b.disabled=true);
      status.textContent='Entscheidung wird gespeichert …';
      let result;
      try{
       await call('decide',{request_id:r.id,approved});
       result=[name,target||kind,approved?'bestätigt':'abgelehnt'].join(' · ');
      }catch(error){
       if(error.message==='Open request not found')result='Dieser Antrag ist nicht mehr offen. Die Liste wurde aktualisiert.';
       else{
        status.textContent=errors[error.message]||error.message;
        box.removeAttribute('aria-busy');buttons.forEach(b=>b.disabled=false);choice.focus();return;
       }
      }
      if(!box.isConnected)return;
      status.textContent='Antrag abgeschlossen. Liste wird aktualisiert …';
      const page=host;
      const refreshed=await load();
      if(page!==host||!page.isConnected||view!=='requests')return;
      if(!refreshed){
       if(box.isConnected)status.replaceChildren(node('span','Antrag abgeschlossen. Liste konnte nicht aktualisiert werden.'),button('Erneut laden',()=>void load()));
       return;
      }
      const feedback=page.querySelector('.school-decision');
      if(!feedback)return;
      const cards=page.querySelectorAll('.school-request');
      const next=cards[Math.min(index,cards.length-1)];
      const output=feedback;
      if(next)next.before(output);
      output.textContent=result;output.tabIndex=-1;output.focus();
     });
     choice.dataset.decision=approved?'approve':'reject';
     choice.setAttribute('aria-label',[label,name,target||kind].join(' · '));
     actions.append(choice);
    }
    row.append(actions,status);
   }
   box.append(row);
  }
  if(!requests.length)box.append(node('p','Keine offenen Anträge.'));
  return box;
 }
 function auditList(limit){
  const operations={bootstrap:'Schule eingerichtet',invite:'Lehrkraft eingeladen',assign_existing:'Konto zugeordnet',allow_existing:'Konto zur Übernahme freigegeben',group_member:'Gruppe geändert',member_status:'Schulzugang geändert',create_group:'Gruppe angelegt',group_settings:'Gruppe geändert',decide:'Antrag entschieden',school_settings:'Schulprofil geändert',accept_existing_invitation:'Einladung angenommen'};
  const list=node('ol');list.className='school-audit';
  const person=id=>{
   if(id===window.hblCloudUser?.()?.id)return 'Du';
   const member=adminData.members.find(m=>m.user_id===id);
   if(!member||![member.first_name,member.last_name].some(Boolean))return 'Name nicht verfügbar';
   return memberName(member);
  };
  const time=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
  for(const item of adminData.audit.slice(0,limit)){
   const row=node('li'),d=item.details||{};
   let title=operations[item.action]||'Verwaltungsaktion';
   if(item.action==='group_member'&&typeof d.enabled==='boolean')title=d.enabled?'Mitglied hinzugefügt':'Mitglied entfernt';
   if(item.action==='decide'&&typeof d.approved==='boolean')title=d.approved?'Antrag bestätigt':'Antrag abgelehnt';
   if(item.action==='member_status'&&statuses[d.status])title='Schulzugang · '+statuses[d.status];
   const names=[d.group_id,...(Array.isArray(d.groups)?d.groups:[])].filter(Boolean).map(id=>groupName(id)||'Gruppenname nicht verfügbar');
   const who=['Von: '+person(item.actor_id)];
   if(item.target_id&&item.target_id!==item.actor_id)who.push('Für: '+person(item.target_id));
   row.append(node('small',time.format(new Date(item.recorded_at))),node('strong',[title,...names].join(' · ')),node('span',who.join(' · ')));
   list.append(row);
  }
  return list.children.length?list:node('p','Noch keine Änderungen protokolliert.');
 }
 function settingsPane(){
  const pane=node('div');pane.className='school-settings';
  const school=adminData.school;
  const fields=[['name','Schulname',160],['state','Bundesland',80],['address','Anschrift',400],['contact','Kontakt',200]];
  const profile=section('Schulprofil');
  const facts=node('dl');
  for(const [key,label] of fields)facts.append(node('dt',label),node('dd',school[key]||'Nicht angegeben'));
  const edit=button('Schulprofil bearbeiten',()=>{
   const inputs=fields.map(([key,label,max],i)=>{
    const row=input(label,key,'text',school[key]||'',i<2);
    row.querySelector('input').maxLength=max;return row;
   });
   const editor=form(inputs,'Speichern',async data=>{
    const params=Object.fromEntries(fields.map(([key])=>[key,data.get(key).trim()]));
    if(!params.name||!params.state)throw Error('Bitte Schulname und Bundesland eintragen.');
    await call('school_settings',params);
    if(!profile.isConnected)return;
    const page=host;
    if(await load()&&host===page&&view==='settings'){
     const note=page.querySelector('.school-profile-status');
     if(note)note.textContent='Schulprofil gespeichert.';
    }
   });
   const cancel=button('Abbrechen',()=>{if(editor.querySelector('[type=submit]').disabled)return;editor.remove();facts.hidden=edit.hidden=false;edit.focus();});
   editor.append(cancel);

   facts.hidden=edit.hidden=true;notice.textContent='';profile.append(editor);editor.querySelector('input').focus();
  });
  const notice=node('small');notice.className='school-profile-status';notice.setAttribute('role','status');
  profile.append(facts,edit,notice);
  const roles=section('Rollen und Berechtigungen');
  const owner=!!window.hblCanManageUsers?.();
  roles.append(node('strong',owner?'Deine Rechte · Schuladministration und globale Kontoverwaltung':'Deine Rechte · Schuladministration'));
  if(adminData.sole_admin)roles.append(node('p','Du bist der einzige aktive Schuladmin und kannst eigene Gruppenanträge und Katalogvorschläge entscheiden.'));
  const rights=node('dl');
  for(const [name,info] of [
   ['Hauptadministrator','Verwaltet die globalen Dashboard-Konten.'],
   ['Schuladministrator','Verwaltet Schulprofil, Lehrkräfte, Gruppen und Anträge.'],
   ['Schulleitung','Für spätere offizielle Schulfunktionen vorgesehen. Weder Schuladministration noch Gremienmitgliedschaft verleihen diese Rechte.'],
   ['Lehrkraft','Verwaltet den persönlichen Arbeitsplatz. Private Noten und Kalender bleiben geschützt.']
  ])rights.append(node('dt',name),node('dd',info));
  roles.append(rights);
  const log=section('Verwaltungsprotokoll',node('small','Bis zu 20 letzte Änderungen · Berliner Zeit · Namen aus dem aktuellen Schulverzeichnis'),auditList(20));
  const title=log.querySelector('h2');title.className='school-audit-title';title.tabIndex=-1;
  pane.append(profile,roles,log);return pane;
 }
 function renderAdmin(){
  if(!overview.admin||!adminData){host.append(node('p','Die Schulverwaltung ist für dieses Konto nicht freigegeben.'));return;}
  if(view!=='overview'){
   const previous=view;
   const back=button('‹ Übersicht',()=>{
    view='overview';render();
    host.querySelector('[data-admin-area="'+previous+'"]')?.focus();
   });
   back.className='school-return';host.append(back);
  }
  if(view==='teachers'){host.append(teacherPane());return;}
  if(view==='subjects'||view==='committees'){host.append(groupPane(view==='subjects'?'subject':'committee'));return;}
  if(view==='requests'){host.append(requestPane());return;}
  if(view==='settings'){host.append(settingsPane());return;}
  const grid=node('nav');grid.className='school-hub';grid.setAttribute('aria-label','Schulverwaltung');
  const members=status=>adminData.members.filter(m=>m.status===status).length;
  const pending=adminData.requests.length;
  function tile(id,icon,info,action){
   const b=button('',action||(()=>{
    view=id;render();
    host.querySelector('.school-return').focus({preventScroll:true});window.scrollTo(0,0);
   }));
   b.dataset.adminArea=id;
   const badge=node('span');badge.className='mini-badge';badge.append(hblNavIcon(icon));
   const detail=node('span',info);
   if(id==='requests'&&pending)detail.className='school-pending';
   b.append(badge,node('strong',labels[id]),detail);grid.append(b);
  }
  tile('teachers','account',members('active')+' bestätigt · '+members('invited')+' eingeladen');
  tile('requests','bell',pending?pending+' offen':'Keine offenen Anträge');
  for(const [id,kind,icon] of [['subjects','subject','subjects'],['committees','committee','chat']]){
   const count=groups().filter(g=>g.kind===kind).length;
   tile(id,icon,count+(count===1?' Gruppe':' Gruppen'));
  }
  if(window.hblCanManageUsers?.())tile('accounts','shield','Global verwalten',()=>window.hblOpenAdminUsers?.());
  tile('settings','settings',[adminData.school.name,adminData.school.state].filter(Boolean).join(' · '));
  host.append(grid);
  const preview=section('Letzte Änderungen',auditList(3));
  preview.append(button('Verwaltungsprotokoll öffnen',()=>{
   view='settings';render();host.querySelector('.school-audit-title').focus();
  }));
  host.append(preview);
 }
 function renderSelf(){
  const school=overview.school;
  host.append(section(school.name,node('p',school.state+' · '+(statuses[overview.membership]||'Ohne Schulzugehörigkeit'))));
  const pending=overview.requests.some(r=>r.kind==='join'&&r.status==='pending');
  if(pending)host.append(node('p','Der Beitrittsantrag ist offen.'));
  else if(!['active','invited','suspended'].includes(overview.membership))host.append(form([input('Vorname','first_name','text','',true),input('Nachname','last_name','text','',true)],'Schulbeitritt beantragen',d=>change('request',{kind:'join',...Object.fromEntries(d)})));
  host.append(section('Persönliche Unterrichtsfächer',form([groupChooser(groups().filter(g=>g.kind==='subject'),overview.subjects)],'Fächer speichern',d=>change('subjects',{groups:d.getAll('group')}))));
  if(overview.membership==='active'||pending){
   host.append(section('Fachgruppen und Gremien',form([groupChooser(groups())],'Mitgliedschaften beantragen',async d=>{
    for(const group_id of d.getAll('group'))if(!overview.confirmed.includes(group_id))await call('request',{kind:'membership',group_id});
    await load();
   }),form([select('Art','kind',[['subject','Fach'],['committee','Gremium']]),input('Vorschlag','name','text','',true)],'Vorschlagen',d=>change('request',Object.fromEntries(d)))));
  }
  host.append(section('Bestätigte Mitgliedschaften',node('p',overview.confirmed.map(groupName).join(', ')||'Noch keine.')),
   section('Meine Anträge',...overview.requests.map(r=>node('p',[kinds[r.kind],groupName(r.group_id)||r.proposed_name,statuses[r.status]].filter(Boolean).join(' · ')))));
  if(overview.onboarding)host.append(form([],'Einrichtung abschließen',async()=>{await call('finish_onboarding');hblNavigate('./');}));
 }
 function render(){
  if(!host?.isConnected)return;
  const back=button('Zum Dashboard',()=>hblNavigate('./'));back.classList.add('hbl-page-return');
  host.replaceChildren(node('h1',screen==='admin'?'Administration':'Schulzugehörigkeit'),back);
  host.querySelector('h1').insertAdjacentHTML('beforeend',overview?.admin&&screen==='admin'?'<button type="button" class="guide-trigger" data-help="admin" aria-label="Hilfe öffnen">?</button>':'<button type="button" class="guide-trigger" data-help="schule" aria-label="Hilfe öffnen">?</button>');
  if(!overview){host.append(node('p','Schuldaten werden geladen …'));return;}
  if(!overview.available){host.append(node('p','Die Schulorganisation ist derzeit nicht verfügbar.'));return;}
  if(screen==='admin')renderAdmin();else renderSelf();
 }
 // Only the school administrator may request the school-wide pending list.
 let badgeAccount=null,pendingCount=0,badgeRevision=0,lastCheck=0,checking=false,badgeTimer;
 function paintRequests(){
  const count=badgeAccount===window.hblCloudUser?.()?.id&&document.documentElement.dataset.access==='ready'?pendingCount:0;
  const selector='#workspaceNav [data-action=settings],#hblMiniNav [data-mini-action=settings],#hblMobileNav [aria-label^="Mein HBL"],#hblQSettings,.hbl-hero-settings,[data-guide-admin]';
  for(const button of document.querySelectorAll(selector)){
   if(!count&&!button.hasAttribute('data-school-count'))continue;
   const label=button.hasAttribute('data-guide-admin')?'Administration':button.closest('#workspaceNav')||button.matches('.hbl-hero-settings')?'Einstellungen':'Mein HBL';
   const description=count?label+' · '+count+(count===1?' offener Antrag':' offene Anträge'):label;
   if(count)button.dataset.schoolCount=count>99?'99+':String(count);
   else delete button.dataset.schoolCount;
   button.setAttribute('aria-label',description);button.title=description;
  }
 }
 function setRequests(account,count){
  clearTimeout(badgeTimer);badgeRevision++;checking=false;
  badgeAccount=account;pendingCount=count;lastCheck=account?Date.now():0;
  paintRequests();
  if(account&&!document.hidden)badgeTimer=setTimeout(refreshRequests,300000);
 }
 async function refreshRequests(){
  clearTimeout(badgeTimer);
  const account=window.hblCloudUser?.()?.id;
  if(!account||!window.HblSchool.canAdmin()||document.documentElement.dataset.access!=='ready')return setRequests(null,0);
  if(document.hidden||checking)return;
  if(badgeAccount===account&&Date.now()-lastCheck<30000){
   badgeTimer=setTimeout(refreshRequests,300000);return;
  }
  if(navigator.onLine===false)return;
  const revision=++badgeRevision;
  checking=true;
  try{
   const result=await window.hblCloudClient.rpc('hbl_school_action',{op:'admin_view',p:{}});
   if(revision!==badgeRevision||account!==window.hblCloudUser?.()?.id)return;
   if(result.error?.code==='42501'){personalSchool.admin=false;setRequests(null,0);return;}
   if(!result.error&&Array.isArray(result.data?.requests))setRequests(account,result.data.requests.length);
  }catch(_){/* Keep the last confirmed count until the next successful refresh. */}finally{
   if(revision===badgeRevision){
    checking=false;
    if(!document.hidden)badgeTimer=setTimeout(refreshRequests,300000);
   }
  }
 }
 async function load(){
  const account=window.hblCloudUser?.()?.id;
  if(!account||document.documentElement.dataset.access!=='ready')return;
  const request=++epoch,element=host;
  const stillCurrent=()=>request===epoch&&element?.isConnected&&account===window.hblCloudUser?.()?.id;
  try{
   const data=await call('overview');
   const administration=screen==='admin'&&data.admin?await call('admin_view'):null;
   if(!stillCurrent())return;
   if(personalSchool?.id===account)personalSchool.admin=data.admin===true;
   if(!data.admin)setRequests(null,0);
   else if(administration)setRequests(account,administration.requests.length);
   overview=data;adminData=administration;render();return true;
  }catch(error){if(stillCurrent())element.append(node('p',error.message));}
 }
 let personalSchool=null;
 window.HblSchool={
 paintRequests,
 canAdmin(){return personalSchool?.id===window.hblCloudUser?.()?.id&&personalSchool?.admin===true;},
 currentName(){return personalSchool?.id===window.hblCloudUser?.()?.id?personalSchool?.name:'';},
 mount(admin){
  epoch++;overview=null;adminData=null;screen=admin?'admin':'self';view='overview';
  hblSetView('school','<main id="hblSchoolPage"></main>');host=document.getElementById('hblSchoolPage');render();void load();
 },async accountAccess(){
  if(document.documentElement.dataset.access!=='ready')return null;
  const id=window.hblCloudUser?.()?.id;
  try{
   const data=await call('overview');
   if(id&&id===window.hblCloudUser?.()?.id&&personalSchool?.id===id)personalSchool.admin=data?.admin===true;
   if(id&&id===window.hblCloudUser?.()?.id&&!data?.admin)setRequests(null,0);
   return data;
  }catch(_){return null;}
 }};
 async function sessionChanged(){
  const account=window.hblCloudUser?.()?.id;
  if(!account||account!==badgeAccount||document.documentElement.dataset.access!=='ready')setRequests(null,0);
  if(!account){personalSchool=null;epoch++;overview=null;adminData=null;render();return;}
  if(document.documentElement.dataset.access!=='ready')return;
  const data=await window.HblSchool.accountAccess();
  if(account!==window.hblCloudUser?.()?.id||!data?.available)return;
  personalSchool={id:account,admin:data.admin===true,name:data.membership==='active'?data.school?.name:''};
  if(data.membership==='invited'){try{await call('accept_existing_invitation');}catch(_){}}
  if(host?.isConnected)void load();
  else if(data.admin)void refreshRequests();
  if(data.onboarding&&new URLSearchParams(location.search).size===0&&!document.getElementById('hblProfileOverlay')?.matches(':not([hidden])')){
   hblNavigate('?schule');
  }
 }
 window.addEventListener('hbl-cloud-status',sessionChanged);
 window.addEventListener('hbl-profile-changed',sessionChanged);
 window.addEventListener('focus',()=>{
  if(host?.isConnected&&!host.contains(document.activeElement))void load();
  else if(!document.hidden)void refreshRequests();
 });
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)clearTimeout(badgeTimer);
  else void refreshRequests();
 });
 window.addEventListener('online',refreshRequests);
 window.addEventListener('hbl-route-changed',()=>requestAnimationFrame(paintRequests));
})();
