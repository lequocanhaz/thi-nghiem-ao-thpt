// Apply Content Security Policy to all public HTML pages during deployment.
// GitHub Pages serves static files; this policy is an HTML meta tag, not a response header.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {experiments} from '../dist/experiments.js';
import {collectionEntries} from '../dist/library-selection-v77.js';
import {authConfig} from '../dist/auth-config.js';
import {validateAuthConfig} from '../dist/auth-client.js';

export const policy=[
 "default-src 'self'",
 "base-uri 'self'",
 "object-src 'none'",
 "frame-src 'none'",
 "form-action 'self'",
 "script-src 'self' 'wasm-unsafe-eval'",
 "style-src 'self' 'unsafe-inline'",
 "img-src 'self' data: blob: https:",
 "font-src 'self' data:",
 "media-src 'self' blob:",
 "connect-src 'self' https:",
 "worker-src 'self' blob:",
 "upgrade-insecure-requests"
].join('; ');
export function accountPolicy(config=authConfig){
 const checked=validateAuthConfig(config);
 if(!checked.valid)return policy;
 // Only the Quanh Lab client renders the Google Identity Services button.
 // Preserve Firebase's existing popup capability on legacy preview origins.
 const gis=checked.firebase.projectId==='quanh-lab'?' https://accounts.google.com/gsi/':'';
 return policy.replace("frame-src 'none'",'frame-src https://'+checked.firebase.authDomain+gis)
  .replace("style-src 'self' 'unsafe-inline'","style-src 'self' 'unsafe-inline'"+(gis?gis+'style':''))
  .replace("script-src 'self' 'wasm-unsafe-eval'","script-src 'self' 'wasm-unsafe-eval' https://apis.google.com"+(gis?gis+'client':''));
}
const officePolicy="default-src 'self'; base-uri 'none'; connect-src 'self'; worker-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; object-src 'none'; frame-src 'none'; form-action 'none'";
export function policyForHTML(source,config=authConfig){
 if(source.includes('<meta name="application-name" content="Quanh Office">'))return officePolicy;
 return /<script\b[^>]*src=["']account-ui\.js\?v=\d+["']/i.test(source)?accountPolicy(config):policy;
}
const markerFor=source=>'<meta http-equiv="Content-Security-Policy" content="'+policyForHTML(source)+'">';
const referrer='<meta name="referrer" content="strict-origin-when-cross-origin">';
const root=fileURLToPath(new URL('../dist/',import.meta.url));

export function secureHTML(source){
 if(typeof source!=='string'||!/<head\b[^>]*>/i.test(source))throw Error('Missing document head');
 const marker=markerFor(source);
 if(source.includes(marker))return source;
 if(/<meta\s[^>]*http-equiv=["']Content-Security-Policy["']/i.test(source))throw Error('Review existing security policy');
 return source.replace(/<head\b[^>]*>/i,head=>head+marker+referrer);
}
function walk(dir){
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const full=path.join(dir,entry.name);
  return entry.isDirectory()?walk(full):[full];
 });
}
// Legacy bookmarks still open. Keep retired entries out of the public index
// without rewriting the original lesson files in the source tree.
const publishedIds=new Set(collectionEntries(experiments,'all').map(e=>e.id));
const unlisted=new Set(experiments.filter(e=>!publishedIds.has(e.id)).map(e=>'experiments/'+e.id+'.html'));
const noIndex='<meta name="robots" content="noindex">';
export function publicationHTML(source,relative){
 const secured=secureHTML(source);
 if(!unlisted.has(relative))return secured;
 return secured.includes(noIndex)?secured:secured.replace('</head>',noIndex+'</head>');
}
export function processPages({write=false,verify=false}={}){
 // QA dashboards have inline scripts and iframes and must never ship to the public website.
 const review=path.join(root,'review');
 if(write&&fs.existsSync(review))fs.rmSync(review,{recursive:true,force:true});
 if(verify&&fs.existsSync(review))throw Error('Internal QA pages were included in the published artifact');
 const htmlFiles=walk(root).filter(file=>file.endsWith('.html')&&!path.relative(root,file).replaceAll(path.sep,'/').startsWith('review/'));
 if(htmlFiles.length<300)throw Error('Expected at least 300 published pages');
 for(const file of htmlFiles){
  const original=fs.readFileSync(file,'utf8');
  const relative=path.relative(root,file).replaceAll(path.sep,'/');
  if(verify){
   if(unlisted.has(relative)!==original.includes(noIndex))throw Error('Unexpected indexing policy: '+relative);
   if(!original.includes(markerFor(original))||!original.includes(referrer))throw Error('Unprotected HTML page: '+path.relative(root,file));
   continue;
  }
  const secured=publicationHTML(original,relative);
  if(write&&secured!==original)fs.writeFileSync(file,secured);
 }
 return htmlFiles.length;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const cmd=process.argv[2];
 if(!['--write','--verify'].includes(cmd))throw Error('Choose --write or --verify');
 console.log('Secured public HTML pages:',processPages({write:cmd==='--write',verify:cmd==='--verify'}));
}
