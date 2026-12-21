// Opt-in. Never cache document URLs, user data, API requests or other apps.
const prefix='quanh-office-static-',cacheName=prefix+'v27';
const pdfBase=new URL('../vendor/pdfjs/',self.location).href;
const urls=['./','index.html','office.js','app-icons.js','workspace.js','workspace.css','template-cards.css','template-cards.js','doc-tools.css','doc-view.js','settings.js','common.js','storage.js','office.css','docs.js','document.js',
 'math.js','ooxml.js','zip.js','archive-worker.js','editors.js','editors.css','editor-controls.js','word-import.js','sheets.js','sheets.css','slides.js','slides.css','slide-themes.js','ribbon.js','ribbon.css','templates.js','exam.js','exam.css','exam-model.js','exam-import.js','exam-practice.js','exam-latex.js',
 'motion.css','motion.js','math-tools.js','formats.js','text-import.js','open-document.js','slide-layout.js','question-bank.js','handbook.js','handbook.css','pdf.css','pdf.js','pdf-search.js','pdf-tools.js','../brand/quanh-mark.svg','../brand/quanh-type.woff2','../fonts/ManropeVariable.woff2',
 'compound.js','legacy-office.js','batch.js','pdf-docs.js','web-text.js','sheets-stats.js','sheets-graph.js','measurements.js','../fonts/MANROPE-LICENSE.txt','../fonts/INTER-LICENSE.txt','THIRD_PARTY_NOTICES.txt',
 '../vendor/katex/katex.min.js','../vendor/katex/katex.min.css',
 ...['AMS-Regular','Caligraphic-Bold','Caligraphic-Regular','Fraktur-Bold','Fraktur-Regular','Main-Bold',
 'Main-BoldItalic','Main-Italic','Main-Regular','Math-BoldItalic','Math-Italic','SansSerif-Bold','SansSerif-Italic',
 'SansSerif-Regular','Script-Regular','Size1-Regular','Size2-Regular','Size3-Regular','Size4-Regular',
 'Typewriter-Regular'].map(f=>'../vendor/katex/fonts/KaTeX_'+f+'.woff2')].map(p=>new URL(p,self.location).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 const manifest=await fetch(pdfBase+'offline.json',{cache:'reload'});
 if(!manifest.ok)throw Error('Missing PDF resources');
 const pdf=await manifest.json();
 if(!Array.isArray(pdf)||pdf.length>256||!pdf.every(f=>/^(?:(?:build|cmaps|standard_fonts|wasm)\/)?[\w-]+(?:\.[\w-]+)*$/.test(f)))
   throw Error('Invalid PDF resource list');
 // Only promote the new worker once all chunks are available.
 const all=[...urls,...pdf.map(f=>pdfBase+f)];
 for(let i=0;i<all.length;i+=12)
   await cache.addAll(all.slice(i,i+12).map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 url.hash='';
 if(e.request.method==='GET'&&(urls.includes(url.href)||url.href.startsWith(pdfBase)))e.respondWith(
   caches.open(cacheName).then(async c=>(await c.match(url.href))||fetch(e.request)));
});
