// Opt-in. Never cache document URLs, user data, API requests or other apps.
const prefix='quanh-office-static-',cacheName=prefix+'v6';
const urls=['./','index.html','office.js','app-icons.js','workspace.js','workspace.css','template-cards.css','template-cards.js','doc-tools.css','doc-view.js','settings.js','common.js','storage.js','office.css','docs.js','document.js',
 'math.js','ooxml.js','zip.js','archive-worker.js','editors.js','editors.css','editor-controls.js','word-import.js','sheets.js','sheets.css','slides.js','slides.css','slide-themes.js','ribbon.js','ribbon.css','templates.js','exam.js','exam.css',
 '../brand/quanh-mark.svg','../brand/quanh-type.woff2','../fonts/ManropeVariable.woff2',
 '../fonts/MANROPE-LICENSE.txt','../fonts/INTER-LICENSE.txt','THIRD_PARTY_NOTICES.txt',
 '../vendor/katex/katex.min.js','../vendor/katex/katex.min.css',
 ...['AMS-Regular','Caligraphic-Bold','Caligraphic-Regular','Fraktur-Bold','Fraktur-Regular','Main-Bold',
 'Main-BoldItalic','Main-Italic','Main-Regular','Math-BoldItalic','Math-Italic','SansSerif-Bold','SansSerif-Italic',
 'SansSerif-Regular','Script-Regular','Size1-Regular','Size2-Regular','Size3-Regular','Size4-Regular',
 'Typewriter-Regular'].map(f=>'../vendor/katex/fonts/KaTeX_'+f+'.woff2')].map(p=>new URL(p,self.location).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 url.hash='';
 if(e.request.method==='GET'&&urls.includes(url.href))e.respondWith(
   caches.open(cacheName).then(async c=>(await c.match(url.href))||fetch(e.request)));
});
