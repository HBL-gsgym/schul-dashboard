// Temporary layout choice only. The timer remains the source of the automatic view.
(()=>{
 const account=()=>window.hblCloudUser?.()?.id;
 const enabled=()=>!hblIsBasic()&&prepDone.__smartHintsV1?.enabled!==false;
 let owner,override='',automatic='';
 function picker(select){
  if(!select.options.length){
   select.add(new Option('Automatisch',''));
   select.add(new Option('Allgemein','general'));
   for(const [key,title] of Object.entries(HblWorkTimeModel.labels))select.add(new Option(title,key));
   select.onchange=()=>{
    if(!enabled()||!owner||owner!==account())return;
    override=select.value;
    select.closest('dialog')?.close();
    hblSetDashboardWorkMode(automatic);
   };
  }
  select.value=override;
 }
 function update(mode){
  const user=account(),active=!!user&&enabled();
  if(!active||owner!==user)override='';
  owner=user;
  automatic=mode;
  const choice=document.getElementById('hblSmartChoice');
  if(choice){
   choice.hidden=!active||hblWorkTrackingMode()==='simple';
   if(!choice.hidden&&!choice.closest('dialog').open)picker(choice.querySelector('select'));
  }
  return !active||override==='general'?'':override||automatic;
 }
 window.HblSmart={update,picker,enabled};
})();
