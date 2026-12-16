// Honour the system preference until the learner explicitly chooses otherwise.
// Keep the setting local to guided assembly, independent of simulation speed.
export function motionChoice(panel,en,signal){
  const key='quanh-guided-motion-v1';
  const system=matchMedia('(prefers-reduced-motion: reduce)');
  const label=document.createElement('label');
  label.className='assembly-choice';
  const box=document.createElement('input');
  box.type='checkbox';box.dataset.assemblyAnimation='';
  let setting;
  try{setting=localStorage.getItem(key)}catch{}
  function sync(){
    box.checked=setting==null?!system.matches:setting==='on';
  }
  sync();
  system.addEventListener('change',sync,{signal});
  box.addEventListener('change',()=>{
    setting=box.checked?'on':'off';
    try{localStorage.setItem(key,setting)}catch{}
  },{signal});
  label.append(box,en?'Animate assembly':'Hiện chuyển động lắp');
  panel.append(label);
  return {get matches(){return !box.checked}};
}
