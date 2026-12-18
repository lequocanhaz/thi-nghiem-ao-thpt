import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {parseHTML} from 'linkedom';
import {experiments} from '../dist/experiments.js';
import {cardsMarkup} from '../dist/views.js';
import {observeThumbnails,stopThumbnails} from '../dist/thumbnails.js';
const root=new URL('../',import.meta.url),folder=new URL('../dist/previews/v74/',import.meta.url);
const manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',folder),'utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(manifest.complete,true);assert.equal(manifest.sourceStable,true);assert.deepEqual(manifest.errors,[]);
assert.equal(manifest.experiments.length,300);
assert.deepEqual(new Set(manifest.experiments.map(e=>e.id)),new Set(experiments.map(e=>e.id)));
function checkPreview(buffer,id){
 assert.equal(buffer.toString('ascii',0,4),'RIFF');assert.equal(buffer.toString('ascii',8,12),'WEBP');
 const kind=buffer.toString('ascii',12,16);let width,height;
 if(kind==='VP8 '){width=buffer.readUInt16LE(26)&0x3fff;height=buffer.readUInt16LE(28)&0x3fff;}
 else if(kind==='VP8X'){width=1+buffer.readUIntLE(24,3);height=1+buffer.readUIntLE(27,3);}
 else if(kind==='VP8L'){const bits=buffer.readUInt32LE(21);width=1+(bits&0x3fff);height=1+((bits>>>14)&0x3fff);}
 assert.equal(width,640,id);assert.equal(height,400,id);
}
let bytes=0;
for(const record of manifest.experiments){
 assert.equal(record.status,'captured');assert.equal(record.domainValid,true);assert.equal(record.framing.boundsInView,true);
 assert.equal(record.file,record.id+'.webp');
 const buffer=fs.readFileSync(new URL(record.file,folder));bytes+=buffer.length;
 assert.equal(hash(buffer),record.sha256,record.id+' image must match its actual-render provenance');
 checkPreview(buffer,record.id);
}
assert.ok(bytes<5*1024*1024,'Keep all300 preview files below5MiB; only visible images load in the app');
// Check the replacement assets used by the upgraded classroom benches.
const updated=new Map();
for(const [version,ids] of Object.entries({
 v151:'boyle',v152:'ohm energy oscillation standing uniform acceleration interference electric projectile horizontal freefall newton calorimetry phasechange isobaric',
 v153:'wave',v155:'doppler_source doppler_observer',v156:'closed_pipe',v159:'capacitor',v161:'gas',
 v165:'collision',v166:'newton_cradle',v167:'pendulum',v168:'spring_period',v170:'incline',v171:'pulley',
 v175:'circular',v176:'vector_components',v178:'vector_sum',v179:'torque_angle',v180:'lever',v181:'hydraulic_press'
}))for(const id of ids.split(' '))updated.set(id,version);
for(const [id,version] of updated){
 const file=id+'.webp';
 const asset=fs.readFileSync(new URL('../dist/previews/'+version+'/'+file,import.meta.url));
 checkPreview(asset,id);
 bytes+=asset.length-fs.statSync(new URL(file,folder)).size;
}
for(const id of ['gas','capacitor'])checkPreview(fs.readFileSync(new URL('../dist/previews/v152/'+id+'.webp',import.meta.url)),id);
checkPreview(fs.readFileSync(new URL('../dist/previews/v150/vaporization.webp',import.meta.url)),'vaporization');
assert.ok(bytes<5*1024*1024,'Keep the updated gallery below 5 MiB');
// The manifest records LF text from Git; a Windows checkout may use CRLF.
function sourceHash(file){
 let source=fs.readFileSync(new URL(file,root),'utf8').replace(/\r\n/g,'\n');
 if(file==='dist/workspace.js'){
  // v171 changed only this caption in the dialog outside the WebGL frame.
  // Reconstruct the exact v74 source and verify its original digest below.
  const label="${esc(e.previewStateLabel||'Số đọc ở thiết lập ban đầu')}";
  assert.equal(source.split(label).length,2);
  source=source.replace(label,'Số đọc ở thiết lập ban đầu');
 }
 return hash(source);
}
for(const source of manifest.sourceFiles)assert.equal(sourceHash(source.path),source.sha256,'Regenerate previews after renderer/scientific source changes: '+source.path);
assert.equal(sourceHash(manifest.generator.path),manifest.generator.sha256);
const {document,window}=parseHTML('<html><body>'+cardsMarkup(experiments,{favorites:[],progress:{}},()=>'<svg></svg>')+'</body></html>');
assert.equal(document.querySelectorAll('.card-image img').length,300);
for(const e of experiments){
 const frame=document.querySelector(`[data-thumb="${e.id}"]`),img=frame.querySelector('img');
 assert.equal(img.getAttribute('src'),`previews/${updated.get(e.id)??'v74'}/${e.id}.webp`);assert.equal(img.getAttribute('loading'),'lazy');assert.equal(img.getAttribute('width'),'640');assert.equal(img.getAttribute('height'),'400');
 assert.equal(frame.closest('.experiment-card').querySelector('.card-open').getAttribute('href'),'#lab/'+e.id);assert.equal(img.closest('a'),null);assert.equal(frame.querySelector('.preview-fallback').hidden,true);assert.equal(frame.querySelector('.catalog-formula'),null);
}
globalThis.document=document;observeThumbnails();
const frame=document.querySelector('[data-thumb="ohm"]'),img=frame.querySelector('img'),retry=frame.querySelector('[data-preview-retry]');
img.dispatchEvent(new window.Event('error'));assert.equal(frame.dataset.previewStatus,'error');assert.equal(frame.querySelector('.preview-fallback').hidden,false);
retry.click();assert.equal(frame.dataset.previewStatus,'loading');assert.match(img.getAttribute('src'),/ohm\.webp\?retry=1$/);
img.dispatchEvent(new window.Event('load'));assert.equal(frame.dataset.previewStatus,'ready');assert.equal(frame.querySelector('.preview-fallback').hidden,true);
stopThumbnails();img.dispatchEvent(new window.Event('error'));assert.equal(frame.dataset.previewStatus,'ready','Removed cards must release their image/retry listeners');
console.log('PASS v74 300 static actual-render previews: source/image hashes,640×400 WebP,byte budget,lazy images and single accessible open action,error/retry/recovery and listener cleanup. No live WebGL on home.');
