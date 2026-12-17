export const el=(tag,cls='',text='')=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  node.textContent=text;
  return node;
};
export const field=(tag,label)=>{
  const node=el(tag);
  node.setAttribute('aria-label',label);
  node.spellcheck=false;
  node.autocomplete='off';
  return node;
};
export const button=(label,action)=>{
  const b=el('button','',label);
  b.type='button';
  b.onclick=action;
  return b;
};
