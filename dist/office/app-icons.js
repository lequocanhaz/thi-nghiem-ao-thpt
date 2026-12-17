import {node} from './common.js';

// Original artwork, built from local shapes only. Names and file contents never enter SVG.
const paper='M27 6h30l17 17v40a7 7 0 0 1-7 7H27a7 7 0 0 1-7-7V13a7 7 0 0 1 7-7';
const fold='<path d="M57 6v12a5 5 0 0 0 5 5h12" fill="white" opacity=".58"/>';
const sheet='<path fill="url(#back)" d="'+paper+'"/>'+fold;
const layers={
  docx:['#62c9ff','#144ccc','#458cff','#0937ad',
    sheet+'<path d="M32 21h13M32 31h28M32 41h28M32 51h20M32 61h28" stroke="white" stroke-width="3.8" opacity=".82" stroke-linecap="round"/>',
    '<path d="M14 46h5c11 0 11 17 0 17h-5Z" fill="none" stroke="white" stroke-width="4" stroke-linejoin="round"/>'],
  xlsx:['#4bdca8','#008459','#24bf80','#006146',
    '<rect x="19" y="8" width="56" height="61" rx="7" fill="url(#back)"/><path d="M19 24h56M19 39h56M19 54h56M38 24v45M56 24v45" opacity=".72" stroke="white" stroke-width="2.8"/><path fill="white" opacity=".27" d="M38 24h18v15H38zm18 30h18v8q0 6-6 6H56Z"/>',
    '<path d="M25 48c-3-4-12-3-12 2 0 6 13 2 13 9 0 5-9 6-14 2" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>'],
  pptx:['#ffbf56','#fa5a1d','#ff8238','#c9370b',
    '<rect x="14" y="12" width="64" height="51" rx="7" fill="url(#back)"/><path d="M53 22a15 15 0 1 0 15 15H53Z" fill="white" opacity=".95"/><path d="M56 19a15 15 0 0 1 15 15H56Z" fill="white" opacity=".56"/><path d="M28 66h35" stroke="url(#front)" stroke-width="5" stroke-linecap="round"/>',
    '<path d="M14 63V46h7c8 0 8 10 0 10h-7" fill="none" stroke="white" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'],
  exam:['#49e1df','#0494aa','#12bfc1','#00677c',
    '<rect x="20" y="10" width="53" height="60" rx="7" fill="url(#back)"/><rect x="34" y="5" width="25" height="11" rx="5" fill="url(#front)"/><path d="M30 28l3 3 6-7m5 4h17M44 41h17M44 54h13" fill="none" stroke="white" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"/>',
    '<path d="m11 55 6 6 12-13" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'],
  pdf:['#ff8892','#e52448','#ff5362','#b10a30',
    sheet+'<path d="M32 50c4 6 19-28 12-28s7 31 17 24c5-4-28-6-29 4Z" fill="none" stroke="white" stroke-width="2.8"/><path stroke="white" stroke-width="3" opacity=".55" d="M32 59h28" />',
    '<path d="M9 59v-9h3c4 0 4 5 0 5H9m9 4v-9h2a4 4 0 0 1 0 9Zm10 0v-9h5m-5 4h4" stroke="white" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none"/>'],
  image:['#bb94ff','#6741d6','#a772fa','#5823b3',
    '<rect x="17" y="10" width="54" height="50" rx="7" transform="rotate(-12 44 36)" fill="url(#front)"/><rect x="18" y="15" width="59" height="50" rx="7" fill="url(#back)"/><circle cx="59" cy="29" r="6" fill="#fff1bd"/><path d="M23 52 39 32l20 26H23" fill="white" opacity=".7"/><path d="m40 58 18-18 14 14v4" fill="white"/>',
    '<path d="m11 60 12-12 4 4-12 12-6 1Z" fill="white"/><path d="m25 46 4 4" stroke="white" stroke-width="3" stroke-linecap="round"/>']
};
let count=0;
export function illustration(kind){
  const [a,b,c,d,art,mark]=layers[kind],id='qo-icon-'+(++count)+'-';
  const icon=node('span','miniature');icon.setAttribute('aria-hidden','true');
  function gradient(name,start,end){
    return '<linearGradient id="'+id+name+'" x1="0" x2="0.55" y1="0" y2="1"><stop stop-color="'+start+'"/><stop offset="1" stop-color="'+end+'"/></linearGradient>';
  }
  icon.innerHTML='<svg viewBox="0 0 84 78"><defs>'+gradient('back',a,b)+gradient('front',c,d)+'</defs>'+
    art.replaceAll('url(#','url(#'+id)+'<rect x="5" y="39" width="36" height="35" rx="8" fill="#141930" opacity=".15"/>'+
    '<rect x="3" y="36" width="36" height="35" rx="8" fill="url(#'+id+'front)"/>'+mark+'</svg>';
  return icon;
}
