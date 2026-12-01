/* Standalone grading thresholds in exact decimal arithmetic. */
((root)=>{
 'use strict';
 const scales={
  'sek1':[['1',96],['2',80],['3',60],['4',45],['5',16],['6',0]],
  'sek2':[['1+',95],['1',90],['1−',85],['2+',80],['2',75],['2−',70],['3+',65],['3',60],
   ['3−',55],['4+',50],['4',45],['4−',40],['5+',33],['5',27],['5−',20],['6',0]]
 };
 function decimal(input){
  const value=String(input??'').trim();
  if(value.length>80||!/^(?:[0-9]+(?:[,.][0-9]*)?|[,.][0-9]+)$/.test(value))return null;
  const [whole,fraction='']=value.split(/[,.]/);
  return {integer:BigInt(whole+fraction),scale:fraction.length};
 }
 function formatThreshold(value,percent){
  if(!value)return null;
  const places=value.scale+2;
  const digits=String(value.integer*BigInt(percent)).padStart(places+1,'0');
  const fraction=digits.slice(-places).replace(/0+$/,'').padEnd(2,'0');
  return digits.slice(0,-places)+','+fraction;
 }
 function threshold(maximum,percent){return formatThreshold(decimal(maximum),percent);}
 function rows(level,maximum){
  const secondary=level==='sek2',value=decimal(maximum);
  return scales[secondary?'sek2':'sek1'].map(([grade,percent],index)=>({
   grade,percent,points:secondary?15-index:null,required:formatThreshold(value,percent)
  }));
 }
 root.HblGradeKey={threshold,rows};
 if(typeof document==='undefined')return;

 let activeTile,owner=null,draft=null,timer;
 const account=()=>root.hblCloudUser?.()?.id||null;
 function paint(tile){
  const input=tile.querySelector('[data-grade-maximum]');
  const level=tile.querySelector('[data-grade-level]').value;
  const data=rows(level,input.value);
  const invalid=input.value.trim()!==''&&data[0].required===null;
  input.setAttribute('aria-invalid',String(invalid));
  tile.querySelector('[data-grade-input-status]').textContent=invalid?'Bitte eine Zahl ab 0 eingeben.':'';
  tile.querySelector('[data-grade-points]').hidden=level!=='sek2';
  const fragment=document.createDocumentFragment();
  for(const [index,row] of data.entries()){
   const tr=document.createElement('tr'),heading=document.createElement('th');
   heading.scope='row';heading.textContent=row.grade;
   heading.style.setProperty('--grade-hue',String(Math.round(124*(1-index/(data.length-1)))));
   tr.append(heading);
   for(const value of [...(level==='sek2'?[row.points]:[]),row.percent+' %',row.required??'–']){
    const td=document.createElement('td');td.textContent=value;tr.append(td);
   }
   fragment.append(tr);
  }
  tile.querySelector('tbody').replaceChildren(fragment);
 }
 function flush(){
  clearTimeout(timer);
  if(!draft||!owner||account()!==owner||!serverReady)return;
  const user=owner,changes=draft;
  draft=null;
  prepDone.__gradeKey={...prepDone.__gradeKey,...changes};
  const status=activeTile?.querySelector('[data-grade-save-status]');
  if(status)status.textContent='';
  void savePrepFile().catch(()=>{
   if(status&&account()===user)status.textContent='Bitte den Speicherstatus prüfen.';
  });
 }
 function sync(data){
  const tile=document.querySelector('[data-grade-key]');
  const user=account();
  const changedAccount=user!==owner;
  if(changedAccount){clearTimeout(timer);owner=user;draft=null;}
  if(!tile)return;
  const level=tile.querySelector('[data-grade-level]'),maximum=tile.querySelector('[data-grade-maximum]');
  if(activeTile!==tile){
   activeTile=tile;
   level.onchange=()=>{
    draft={...draft,level:level.value};paint(tile);flush();
   };
   maximum.oninput=()=>{
    paint(tile);
    const value=maximum.value.trim();
    if(value&&decimal(value)===null)return;
    draft={...draft,maximum:value};
    clearTimeout(timer);timer=setTimeout(flush,250);
   };
   maximum.onchange=flush;
  }
  const settings={...data?.__gradeKey,...draft};
  level.value=settings.level==='sek2'?'sek2':'sek1';
  if(changedAccount||document.activeElement!==maximum){
   const stored=typeof settings.maximum==='string'&&decimal(settings.maximum)?settings.maximum:'';
   maximum.value=stored;
  }
  paint(tile);
 }
 root.HblGradeKey.sync=sync;
 root.addEventListener('hbl-cloud-status',()=>sync(prepDone));
})(typeof window==='undefined'?globalThis:window);
