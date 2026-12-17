// Google Identity Services requires a public OAuth web client ID, never a secret.
// Bind it to the registered HTTPS origin and the matching Firebase project only.
const clientId='556106110126-8to6hjrpmvkon3tqpssao1rr77ve14lg.apps.googleusercontent.com';
const source='https://accounts.google.com/gsi/client';
let loading;
function loadIdentity(){
 if(loading)return loading;
 loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  let timer;
  function fail(){
   clearTimeout(timer);script.remove();loading=null;reject(new Error('Google sign-in unavailable'));
  }
  script.async=true;script.src=source;script.onerror=fail;
  script.onload=()=>{
   const id=globalThis.google?.accounts?.id;
   if(!id?.initialize||!id.renderButton){fail();return;}
   clearTimeout(timer);resolve(id);
  };
  timer=setTimeout(fail,12000);
  document.head.append(script);
 });
 return loading;
}

export function googleButton(client,{host,retry,active,selected,accept}){
 if(globalThis.location?.origin!=='https://physicslab.tech'||client.authDomain!=='quanh-lab.firebaseapp.com')return null;
 let initialized=false,pending=false,drawn='',clicked=false;
 async function show(){
  if(pending||!active())return;
  const locale=host.closest('dialog').lang.startsWith('en')?'en':'vi';
  const width=Math.min(400,host.clientWidth);
  const key=locale+'-'+width;
  if(width<1||key===drawn)return;
  pending=true;retry.hidden=true;host.setAttribute('aria-busy','true');
  try{
   const id=await loadIdentity();
   if(!active())return;
   if(!initialized){
    id.initialize({client_id:clientId,ux_mode:'popup',auto_select:false,
     callback:response=>{
      if(!clicked||!active())return;
      clicked=false;
      if(typeof response?.credential==='string'&&response.credential)accept(response.credential);
     }});
    initialized=true;
   }
   host.replaceChildren();
   id.renderButton(host,{type:'standard',theme:'outline',size:'large',text:'signin_with',
    shape:'rectangular',logo_alignment:'center',width,locale,
    click_listener:()=>{if(active()){clicked=true;selected();}}});
   drawn=key;
  }catch{
   retry.hidden=false;
  }finally{
   pending=false;host.removeAttribute('aria-busy');
  }
 }
 retry.addEventListener('click',show);
 // The SDK button uses a fixed pixel width. Repaint only on an actual width change.
 const sizing=new ResizeObserver(()=>{if(retry.hidden)void show()});
 sizing.observe(host);
 return {show,cancel(){clicked=false},destroy(){clicked=false;sizing.disconnect()}};
}
