import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {posix as path} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

export const root=fileURLToPath(new URL('../',import.meta.url));
export const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');

// Use the same lazy import tables as primary-catalog-v121, with the imports
// replaced by their paths. Discovering ownership never mounts a different lab.
async function table(file,begin,end,names){
  const src=read(file);
  const start=src.indexOf(begin),stop=src.indexOf(end,start);
  if(start<0 || stop<0)throw Error('Cannot locate lab routes in '+file);
  const body=src.slice(start,stop).replace(/import\(\s*['"]([^'"]+)['"]\s*\)/g,(_,url)=>
    JSON.stringify(path.join(path.dirname(file),url.split('?')[0])));
  return import('data:text/javascript;base64,'+Buffer.from(body+'\nexport {'+names+'};').toString('base64'));
}

export async function labIndex(){
  const {practiceLoaders,practiceStyles}=await table('dist/app.js','const practiceLoaders =','const directEntryLabel =','practiceLoaders,practiceStyles');
  const {models}=await table('dist/l3/practice-view.js','const gas =','export function mountPracticeView','models');
  const labs=new Map(), owners=new Map(), deps=new Map();
  const add=(file,id)=>{
    if(!owners.has(file))owners.set(file,new Set());
    owners.get(file).add(id);
  };
  function visit(file,id,seen){
    if(seen.has(file))return;
    seen.add(file);
    add(file,id);
    if(!deps.has(file)){
      const source=existsSync(file)?read(file):'';
      const imports=[...source.matchAll(/(?:\bfrom\s*|\bimport\s*(\(\s*)?)['"](\.\/[\w.-]+\.js)(?:\?[^'"]+)?['"]/g)];
      deps.set(file,imports.map(([,lazy,url])=>({lazy:!!lazy,file:path.join('dist/l3',url)})));
    }
    for(const dep of deps.get(file))visit(dep.file,id,seen);
  }
  const entries=new Map();
  for(const [id,load] of Object.entries(practiceLoaders)){
    const entry=load(), files=new Set();
    const css='dist/l3/'+(id==='electric'?'electric-projector':(practiceStyles[id]||id)+'-practice')+'.css';
    add(css,id);
    if(!entries.has(entry))entries.set(entry,new Set());
    entries.get(entry).add(id);
    visit(entry,id,files);
    // New benches load their own WebGL view from the controls. The old
    // renderer table for the same id can still refer to a retired activity.
    const own=[...files].flatMap(f=>deps.get(f)).find(d=>d.lazy);
    const view=own?.file??models[id]?.load();
    const mount=own?(id==='electric'?'mountProjector':'build'):(models[id]?.exportName??'mountBench3D');
    if(view)visit(view,id,files);
    labs.set(id,{entry,css,view,mount,files,tests:[]});
  }
  // A 3D library may import several practice modules. A direct entry
  // still belongs to its own route, not every consumer of that library.
  for(const [file,ids] of entries)owners.set(file,ids);
  for(const file of ['practice-session','laboratory-quality'])owners.delete('dist/l3/'+file+'.js');
  // A shared entry imports these models for different measurement modes.
  owners.set('dist/l3/vaporization-model.js',new Set(['vaporization']));
  owners.set('dist/l3/heat-lab-model.js',new Set(['calorimetry','phasechange']));

  // Match dedicated test files to a uniquely owned model or practice module.
  // Tests spanning several lessons belong to the opt-in full suite.
  const aliases={
    'laser-time':'laser_time','surface-tension':'surface_tension',
    'charles-lab':'isobaric','boyle-lab':'boyle','vaporization':'vaporization',
    'newton-dynamics':'newton','newton-tube':'freefall','horizontal-motion':'horizontal',
    'ohm-circuit':'ohm','standing-geometry':'standing','electric-projection':'electric',
    'electric-map':'electric','travel':'wave','hoops':'projectile'
  };
  for(const name of readdirSync('checks')){
    const match=/^(browser-)?(.+)-v\d+\.(mjs|py)$/.exec(name);
    if(!match || ['cart-track-practice','mechanical-events-practice','temperature-process-practice'].includes(match[2]))continue;
    const stem=match[2], file='checks/'+name;
    const module=owners.get('dist/l3/'+stem+'.js');
    const id=Object.hasOwn(aliases,stem)?aliases[stem]:
      labs.has(stem)?stem:module?.size===1?[...module][0]:null;
    if(id && labs.has(id)){
      add(file,id);
      if(match[3]==='mjs')labs.get(id).tests.push(file);
    }
  }
  for(const [file,ids] of [
    ['checks/doppler-lab-model-v155.mjs',['doppler_source','doppler_observer']],
    ['checks/rail-practice-v135.mjs',['uniform','acceleration']],
    ['checks/rail-physics-v135.mjs',['uniform','acceleration']],
    ['checks/heat-lab-v149.mjs',['calorimetry','phasechange']]
  ]){
    for(const id of ids){add(file,id);labs.get(id).tests.push(file)}
  }
  return {labs,owners};
}

export const isTooling=file=>['package.json','package-lock.json','.github/workflows/pages.yml',
  'scripts/lab-scope.mjs','scripts/check-changed.mjs','checks/lab-scope.mjs'].includes(file);
const tokens=value=>value.split(/[,\s]+/).filter(Boolean);
export function selectLabs(index,{files,lines=[],requested=[],explicit=false}){
  const {labs,owners}=index;
  const selected=new Set(),groups=new Set();
  function add(id){
    if(!labs.has(id))throw Error('Unknown lab: '+id);
    selected.add(id);
  }
  for(const value of requested)tokens(value).forEach(add);
  if(requested.length&&!selected.size)throw Error('Supply at least one lab ID.');
  if(explicit)return [...selected].sort();
  for(const file of files){
    const asset=/^dist\/(?:previews\/[^/]+|audio\/[^/]+|experiments)\/([\w-]+)\.(?:webp|mp3|html)$/.exec(file);
    if(asset && labs.has(asset[1]))add(asset[1]);
    const ids=owners.get(file);
    if(ids?.size===1)add([...ids][0]);
    else if(ids)groups.add(file);
    else if(/^dist\/l3\/.+\.(?:js|css)$/.test(file))groups.add(file);
  }
  for(const {file,line} of lines){
    if(/^dist\/lessons\/batch-/.test(file)){
      const id=line.split('|')[0];
      if(labs.has(id))add(id);
    }else{
      // A style table can put many keys on a single line. Only the
      // one-loader-per-line entries in app.js identify a changed route.
      if(file==='dist/app.js'&&!/^\s*\w+\s*:\s*\(\s*\)\s*=>\s*import\(/.test(line))continue;
      const id=/^\s*(?:(?:\{?\s*id\s*:\s*|(?:add|lab|l)\(\s*)['"](\w+)['"]|(\w+)\s*:)/.exec(line);
      if(id&&labs.has(id[1]||id[2]))add(id[1]||id[2]);
    }
  }
  for(const file of groups){
    const ids=owners.get(file);
    // Updating the runner may also change the argument handling in its
    // shared tests. This alone does not indicate a change to those models.
    if(file.startsWith('checks/')&&files.some(isTooling))continue;
    if(ids?[...ids].some(id=>selected.has(id)):selected.size)continue;
    throw Error('Shared file '+file+' needs a matching lab ID. Use npm run check -- ID and a Labs: ID commit trailer.');
  }
  return [...selected].sort();
}

const paths=text=>text.split('\0').filter(Boolean);
export function changes(env=process.env,cwd=root,explicit=[]){
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:32*1024*1024}).trimEnd();
  if(env.CHECK_LABS && !tokens(env.CHECK_LABS).length)throw Error('Supply at least one lab ID.');
  const base=env.CHECK_BASE;
  let range,files,requested=[];
  if(env.CHECK_LABS?.trim())return {files:[],requested:[env.CHECK_LABS]};
  if(base){
    if(!/^[0-9a-f]{40}$/.test(base)||/^0+$/.test(base))throw Error('Invalid comparison base. Run the workflow with a lab ID.');
    range=[base,'HEAD'];
  }else{
    if(env.GITHUB_ACTIONS==='true')throw Error('The workflow needs CHECK_BASE or CHECK_LABS.');
    const working=[...paths(git('diff','--no-renames','--name-only','-z','HEAD')),
      ...paths(git('ls-files','--others','--exclude-standard','-z'))];
    if(explicit.length)return {files:working,requested:explicit,explicit:true};
    if(working.length){files=working;range=['HEAD']}
    else range=['HEAD^','HEAD'];
  }
  if(!files){
    files=paths(git('diff','--no-renames','--name-only','-z',...range));
    requested=tokens(git('log','--format=%(trailers:key=Labs,valueonly)',range.join('..')));
  }
  const lines=[];
  for(const file of files){
    if(!/^dist\/(?:lessons\/batch-\d+|app|catalog-search|experiments|extended-catalog|discovery-catalog|atlas-catalog|expansion-catalog|heat-entries|l3\/practice-view)\.js$/.test(file))continue;
    const diff=git('diff','--no-ext-diff','--unified=0',...range,'--',file);
    for(const row of diff.split('\n'))if(/^[+-][^+-]/.test(row))lines.push({file,line:row.slice(1)});
  }
  return {files,lines,requested};
}
