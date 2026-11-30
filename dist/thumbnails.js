// Catalog photos are pre-rendered from the real simulations, never generated
// on a student's device. Keep existing IndexedDB/session data untouched.
let cleanups=[];
export function stopThumbnails(){for(const cleanup of cleanups)cleanup();cleanups=[];}
export function observeThumbnails(){
 stopThumbnails();
 for(const frame of document.querySelectorAll('[data-static-preview]')){
  const img=frame.querySelector('img'),picture=frame.querySelector('.preview-link'),fallback=frame.querySelector('.preview-fallback'),retry=frame.querySelector('[data-preview-retry]');
  const open=frame.closest('.experiment-card')?.querySelector('.card-open');
  if(!img||!picture||!fallback||!retry||!open)continue;
  const source=img.getAttribute('src');let attempt=0;
  const loaded=()=>{picture.hidden=false;fallback.hidden=true;frame.dataset.previewStatus='ready';};
  const failed=()=>{picture.hidden=true;fallback.hidden=false;frame.dataset.previewStatus='error';};
  const again=()=>{open.focus?.();frame.dataset.previewStatus='loading';fallback.hidden=true;picture.hidden=false;img.src=source+(source.includes('?')?'&':'?')+'retry='+(++attempt);};
  img.addEventListener('load',loaded);img.addEventListener('error',failed);retry.addEventListener('click',again);
  cleanups.push(()=>{img.removeEventListener('load',loaded);img.removeEventListener('error',failed);retry.removeEventListener('click',again);});
  if(img.complete)(img.naturalWidth?loaded:failed)();
 }
}
