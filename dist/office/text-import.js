// Map document text into a typed tree. Never execute a TeX preamble, embed
// imported HTML, fetch images or pass MathML markup to the browser renderer.
import {plain,sanitize} from './document.js';
import {equation} from './math.js';
import {t} from './common.js';
import {literalMath} from './word-import.js';

const bad=()=>{throw Error(t('Nội dung chưa hỗ trợ hoặc vượt giới hạn.','Unsupported or oversized content.'))};
const texPattern=/\$\$([\s\S]{1,2048}?)\$\$|\\\[([\s\S]{1,2048}?)\\\]|\\\(([\s\S]{1,2048}?)\\\)|(?<![\\$])\$(?![\s$])([^$\n]{1,2048}?)(?<![\\\s])\$(?!\$)/g;
export function* mathSpans(text){
  for(const match of text.matchAll(texPattern)){
    yield {start:match.index,end:match.index+match[0].length,tex:(match[1]??match[2]??match[3]??match[4]).trim()};
  }
}
export function inlineMath(text,budget={count:0,skipped:0}){
  const result=[];
  let pos=0;
  for(const {start,end,tex} of mathSpans(text)){
    if(++budget.count>200)bad();
    if(start>pos)result.push(text.slice(pos,start));
    try{equation(tex);result.push({tag:'math',tex})}
    catch{result.push(text.slice(start,end));budget.skipped++}
    pos=end;
  }
  if(pos<text.length)result.push(text.slice(pos));
  return result.length?result:[{tag:'br'}];
}

export function markup(source,type){
  const doc=plain(),budget={count:0,skipped:0};
  doc.blocks=[];
  const md=type==='md'||type==='markdown',latex=type==='tex'||type==='latex';
  // Join display math on neighbouring lines. Invalid/oversize spans remain text.
  let text=source.replace(/\$\$([\s\S]{1,2048}?)\$\$|\\\[([\s\S]{1,2048}?)\\\]/g,s=>s.replace(/\n/g,' '));
  if(latex&&!text.includes('\n')&&!text.match(texPattern)){
    try{equation(text);text='$$'+text+'$$'}catch{}
  }
  const lines=text.split('\n');
  let code=false;
  function inline(s){
    const pieces=inlineMath(s,budget);
    if(!md)return pieces;
    return pieces.flatMap(x=>{
      if(typeof x!=='string')return [x];
      const parts=x.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
      return parts.filter(Boolean).map(q=>q.startsWith('**')&&q.endsWith('**')&&q.length>4?
        {tag:'strong',kids:[q.slice(2,-2)]}:q.startsWith('`')&&q.endsWith('`')&&q.length>2?
          {tag:'span',style:{fontFamily:'Courier New'},kids:[q.slice(1,-1)]}:q);
    });
  }
  const split=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(k=>k.trim());
  for(let i=0;i<lines.length;i++){
    let s=lines[i],tag='p';
    if(md&&/^\s*```/.test(s)){code=!code;continue}
    if(code){
      doc.blocks.push({tag,style:{fontFamily:'Courier New'},kids:[s||{tag:'br'}]});continue;
    }
    if(md&&s.includes('|')&&lines[i+1]?.includes('|')&&split(lines[i+1]).every(a=>/^:?-{3,}:?$/.test(a))){
      const rows=[],cols=split(s).length;
      let cells=0;
      function row(value,k){
        const data=split(value);
        if((cells+=data.length)>2000)bad();
        rows.push({tag:'tr',kids:data.map(v=>({tag:k,kids:[{tag:'p',kids:inline(v)}]}))});
      }
      row(s,'th');i++;
      while(lines[i+1]?.includes('|')&&split(lines[i+1]).length===cols)row(lines[++i],'td');
      doc.blocks.push({tag:'table',kids:[{tag:'tbody',kids:rows}]});continue;
    }
    const heading=md&&/^(#{1,6})\s+(.+)/.exec(s);
    const section=latex&&/^\\((?:sub){0,2}section)\*?\{([^{}]+)\}\s*$/.exec(s);
    if(heading){tag='h'+Math.min(3,heading[1].length);s=heading[2]}
    if(section){tag='h'+(1+(section[1].length-7)/3);s=section[2]}
    if(md&&/^>\s/.test(s)){tag='blockquote';s=s.slice(2)}
    doc.blocks.push({tag,kids:inline(s)});
    if(doc.blocks.length>25000)bad();
  }
  if(!doc.blocks.length)doc.blocks=plain().blocks;
  return {data:sanitize(doc),skipped:budget.skipped};
}

// Only known presentation MathML nodes are read. Every token passes through
// the literal Word glyph mapper, then the local bounded equation renderer.
export function mathML(root){
  let left=1600;
  function walk(el,depth=0){
    if(!el||--left<0||depth>36)bad();
    const kids=[...el.children],all=()=>kids.map(x=>walk(x,depth+1)).join(''),
      arg=i=>'{'+walk(kids[i],depth+1)+'}';
    switch(el.localName){
      case 'math':case 'mrow':case 'mstyle':case 'mpadded':return all();
      case 'semantics':return walk(kids[0],depth+1);
      case 'mi':case 'mn':case 'mo':case 'mtext':{
        if(kids.length||el.textContent.length>2048)bad();
        const raw=el.textContent.trim();
        const variant=el.getAttribute('mathvariant');
        if(el.localName==='mtext'&&/^[\p{Script=Latin}\d .,!?/()-]+$/u.test(raw))return '\\text{'+raw+'}';
        const tex=literalMath(raw);
        const fonts=new Map([['normal','mathrm'],['bold','mathbf'],['double-struck','mathbb'],['script','mathcal'],['fraktur','mathfrak']]);
        if(fonts.has(variant)&&/^[a-zA-Z0-9]+$/.test(raw))return '\\'+fonts.get(variant)+'{'+tex+'}';
        return tex;
      }
      case 'mspace':return '\\,';
      case 'msqrt':return '\\sqrt{'+all()+'}';
      case 'mroot':if(kids.length!==2)bad();return '\\sqrt['+arg(1)+']'+arg(0);
      case 'mfrac':if(kids.length!==2)bad();return (el.getAttribute('linethickness')==='0'?'\\genfrac{}{}{0pt}{}':'\\frac')+arg(0)+arg(1);
      case 'msup':case 'msub':case 'msubsup':case 'mover':case 'munder':case 'munderover':{
        const name=el.localName,both=name==='msubsup'||name==='munderover',low=name==='msub'||name==='munder';
        if(kids.length!==(both?3:2))bad();
        const base=walk(kids[0],depth+1),symbol=kids[1].textContent;
        if(name==='mover'){
          const accent=new Map([['→','vec'],['⃗','vec'],['^','hat'],['ˆ','hat'],['¯','bar'],['‾','overline'],['˙','dot'],['¨','ddot']]).get(symbol);
          if(accent)return '\\'+accent+'{'+base+'}';
        }
        const op=/^\\(?:sum|prod|coprod|i{1,3}nt|oi{1,3}nt|lim|max|min|bigcup|bigcap)\s*$/.test(base);
        const limits=name.includes('under')||name.includes('over');
        if(!op&&limits&&!both)return (low?'\\underset':'\\overset')+arg(1)+'{'+base+'}';
        return (op?base+(limits?'\\limits ':'\\nolimits '):'{'+base+'}')+(low||both?'_':'^')+arg(1)+(both?'^'+arg(2):'');
      }
      case 'mfenced':{
        const delimiter=(s,f)=>s===null?f:s===''?'.':literalMath(s);
        const sep=literalMath(el.getAttribute('separators')??',');
        return '\\left'+delimiter(el.getAttribute('open'),'(')+kids.map(x=>walk(x,depth+1)).join(sep)+'\\right'+delimiter(el.getAttribute('close'),')');
      }
      case 'mtable':{
        if(kids.length>64||!kids.length)bad();
        return '\\begin{matrix}'+kids.map(row=>{
          if(row.localName!=='mtr'||row.childElementCount>32)bad();
          return [...row.children].map(c=>'{'+walk(c,depth+1)+'}').join('&');
        }).join('\\\\')+'\\end{matrix}';
      }
      case 'mtd':return all();
      default:bad();
    }
  }
  const annotation=[...root.getElementsByTagNameNS('*','annotation')].find(c=>c.getAttribute('encoding')==='application/x-tex');
  const tex=(annotation?.textContent||walk(root)).trim();
  equation(tex);
  return {tag:'math',tex};
}
export function parseXML(source){
  if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(source)||source.length>4194304)bad();
  const doc=new DOMParser().parseFromString(source,'application/xml');
  if(!doc.documentElement||doc.getElementsByTagName('parsererror').length)bad();
  return doc.documentElement;
}

// Decode the visible RTF story only. Ignore destinations containing objects,
// field instructions, page furniture, images or other non-text data.
export function richText(bytes){
  if(bytes.byteLength>1048576)bad();
  const data=Array.from(bytes,x=>String.fromCharCode(x)).join('');
  const ignore=new Set('fonttbl colortbl stylesheet listtable listoverridetable info generator xmlnstbl themedata datastore object objdata pict shppict nonshppict header headerf headerl headerr footer footerf footerl footerr filetbl fldinst datafield pntext latentstyles colorschememapping'.split(' '));
  const keys={par:'\n',line:'\n',page:'\n',tab:'\t',cell:'\t',row:'\n',emdash:'—',endash:'–',bullet:'•',lquote:'‘',rquote:'’',ldblquote:'“',rdblquote:'”'};
  let state={skip:false,uc:1},skip=0,text='',decoder=new TextDecoder('windows-1252'),pending=[];
  const groups=[];
  function flush(){if(pending.length){text+=decoder.decode(new Uint8Array(pending));pending=[]}}
  function push(x){
    if(skip){skip--;return}
    if(state.skip)return;
    if(typeof x==='number')pending.push(x);
    else{flush();text+=x}
    if(text.length+pending.length>200000)bad();
  }
  for(let i=0;i<data.length;){
    const c=data[i++];
    if(c==='{'){if(groups.length>=128)bad();groups.push(state);state={...state};continue}
    if(c==='}'){if(!groups.length)bad();state=groups.pop();skip=0;continue}
    if(c==='\n'||c==='\r')continue;
    if(c!=='\\'){push(c.charCodeAt(0));continue}
    const ch=data[i++];
    if(ch==="'"){
      const hex=data.slice(i,i+2);if(!/^[a-f\d]{2}$/i.test(hex))bad();i+=2;push(parseInt(hex,16));continue;
    }
    if(ch==='*'){state.skip=true;continue}
    if(!/[A-Za-z]/.test(ch||'')){
      if(['\\','{','}'].includes(ch))push(ch);
      else if(ch==='~')push(' ');
      continue;
    }
    const word=/^[a-zA-Z]{1,50}/.exec(data.slice(i-1,i+50))[0];i+=word.length-1;
    const val=/^-?\d{1,10}/.exec(data.slice(i,i+12))?.[0];
    const n=Number(val);
    if(val)i+=val.length;
    if(data[i]===' ')i++;
    if(word==='bin'){if(!Number.isInteger(n)||n<0||n>data.length-i)bad();i+=n;continue}
    if(ignore.has(word))state.skip=true;
    if(state.skip)continue;
    if(word==='ansicpg'){
      if(![1250,1251,1252,1253,1254,1255,1256,1257,1258,65001,932,936,949,950].includes(n))bad();
      flush();decoder=new TextDecoder(({65001:'utf-8',932:'shift_jis',936:'gbk',949:'euc-kr',950:'big5'})[n]||'windows-'+n);
    }else if(word==='uc'){if(!Number.isInteger(n)||n<0||n>16)bad();state.uc=n}
    else if(word==='u'){if(!Number.isInteger(n)||n<-32768||n>65535)bad();skip=0;push(String.fromCharCode(n&65535));skip=state.uc}
    else if(Object.hasOwn(keys,word))push(keys[word]);
  }
  flush();
  if(groups.length||!text.trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff]/u.test(text))bad();
  return text.normalize('NFC').trimEnd();
}
