// Only translate the MathML produced here by the bundled KaTeX. Never parse
// user-supplied XML as an equation, and never trust imported Word markup.
const OMML='http://schemas.openxmlformats.org/officeDocument/2006/math';
const escapeXML=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const wrap=(name,content)=>'<m:'+name+'>'+content+'</m:'+name+'>';
const option=(name,value)=>'<m:'+name+' m:val="'+escapeXML(value)+'"/>';
const arg=s=>wrap('e',s);
const unsupported=Symbol('Word conversion not supported');
const tag=n=>n.localName;
const scripts=new Set(['msub','msup','msubsup','munder','mover','munderover']);
const arity=new Map([['mfrac',2],['mroot',2],['msub',2],['msup',2],['msubsup',3],['munder',2],['mover',2],['munderover',3]]);
function kids(n){
  const elements=Array.from(n.children);
  const count=arity.get(tag(n));
  if(count&&elements.length!==count)throw unsupported;
  return elements;
}
// KaTeX can put a function and its invisible application marker in separate
// argument slots. Group them for MathML readers as well as Word so that e.g.
// the marker in \frac{\sin}{2} cannot take the place of the denominator.
function groupFunctions(doc){
  let changed=false;
  for(const mark of doc.querySelectorAll('mo')){
    if(mark.textContent!=='\u2061')continue;
    const parent=mark.parentElement,base=mark.previousElementSibling;
    if(!arity.has(tag(parent))||base?.localName!=='mi')continue;
    const row=doc.createElementNS(parent.namespaceURI,'mrow');
    parent.insertBefore(row,base);
    row.append(base,mark);
    changed=true;
  }
  return changed;
}
export const naryCommands=new Map(Object.entries({
  '∫':'int','∬':'iint','∭':'iiint','∮':'oint','∯':'oiint','∰':'oiiint','∑':'sum','∏':'prod','∐':'coprod',
  '⋃':'bigcup','⋂':'bigcap','⋀':'bigwedge','⋁':'bigvee','⨁':'bigoplus','⨂':'bigotimes','⨀':'bigodot'
}));
const accents=new Map([
  ['⃗','\u20d7'],['→','\u20d7'],['←','\u20d6'],['↔','\u20e1'],
  ['^','\u0302'],['ˆ','\u0302'],['˙','\u0307'],['¨','\u0308'],
  ['ˉ','\u0304'],['¯','\u0304'],['~','\u0303'],['˜','\u0303'],
  ['´','\u0301'],['ˊ','\u0301'],['ˋ','\u0300'],['ˇ','\u030c'],
  ['˘','\u0306'],['˚','\u030a'],['˛','\u0328']
]);
const styles=new Map([
  ['normal','p'],['italic','i'],['bold','b'],['bold-italic','bi']
]);
const families=new Set(['script','double-struck','fraktur','sans-serif','monospace']);
// Only unformatted, literal labels can round-trip through Word's normal text
// property into \text{}. Keep the same alphabet on both sides of the import.
export const literalLabel=/^[\p{Script=Latin}\d ,.;:!?()/'\u00a0-]+$/u;
function run(value,style=''){
  if(!value)return '';
  let properties='';
  if(style==='text')properties='<m:nor/>';
  else if(styles.has(style))properties=option('sty',styles.get(style));
  else if(families.has(style))properties=option('scr',style)+option('sty','p');
  else if(style)throw unsupported;
  const text='<m:t xml:space="preserve">'+escapeXML(value)+'</m:t>';
  return wrap('r',(properties?wrap('rPr',properties):'')+text);
}

function fraction(n,[numerator,denominator]){
  const thickness=n.getAttribute('linethickness');
  if(thickness&&!/^0(?:px|em|pt)?$/.test(thickness))throw unsupported;
  return wrap('f',(thickness?wrap('fPr',option('type','noBar')):'')+
    wrap('num',convert(numerator))+wrap('den',convert(denominator)));
}

function matrix(n,rows){
  if(n.hasAttribute('columnlines')||n.hasAttribute('rowlines')||n.hasAttribute('width'))throw unsupported;
  if(!rows.length||rows.some(r=>tag(r)!=='mtr'||kids(r).some(c=>tag(c)!=='mtd')))throw unsupported;
  const width=Math.max(...rows.map(r=>r.children.length));
  if(width>32||rows.length>64||!width)throw unsupported;
  return wrap('m',rows.map(row=>{
    const values=kids(row).map(c=>arg(sequence(kids(c))));
    while(values.length<width)values.push(arg(''));
    return wrap('mr',values.join(''));
  }).join(''));
}

function naryBase(n){
  const base=scripts.has(tag(n))?n.firstElementChild:n;
  return base&&tag(base)==='mo'&&naryCommands.has(base.textContent)?base.textContent:null;
}
const lower=new Set(['msub','msubsup','munder','munderover']);
const upper=new Set(['msup','msubsup','mover','munderover']);
function nary(n,symbol,operand){
  const kind=tag(n),sub=lower.has(kind),sup=upper.has(kind),children=kids(n);
  const location=['munder','mover','munderover'].includes(kind)?'undOvr':'subSup';
  const pr=option('chr',symbol)+option('limLoc',location)+
    (sub?'':option('subHide','1'))+(sup?'':option('supHide','1'));
  return wrap('nary',wrap('naryPr',pr)+wrap('sub',sub?convert(children[1]):'')+
    wrap('sup',sup?convert(children.at(-1)):'')+arg(operand));
}

// KaTeX writes the integrand or summand as following siblings. Keep grouped
// terms intact; a top-level operator starts a new term outside the n-ary.
function operandEnd(items,start){
  let depth=0;
  for(let i=start;i<items.length;i++){
    const n=items[i];
    if(tag(n)!=='mo')continue;
    const s=n.textContent;
    if('([{'.includes(s))depth++;
    else if(')]}'.includes(s)){if(!depth)return i;depth--}
    else if(!depth&&(/^[=<>≤≥≈≠,;⇔⇒]$/.test(s)||(i>start&&/^[+−±∓]$/.test(s))))return i;
  }
  return items.length;
}

function sequence(items){
  // KaTeX splits some Vietnamese vowels into nested accent nodes. Rejoin
  // the label before export so Word retains e.g. "Chiều dài dây" as one run.
  if(items.length&&items.every(n=>(tag(n)==='mtext'||tag(n)==='mover')&&
    !n.hasAttribute('mathvariant')&&!n.querySelector('[mathvariant]'))){
    const parts=items.map(accentedText),label=parts.join('');
    if(!parts.includes(null)&&literalLabel.test(label))return run(label,'text');
  }
  const fence=n=>n?.getAttribute('fence')==='true';
  if(fence(items[0])||fence(items.at(-1))){
    const group=items.slice();
    const begin=fence(group[0])?group.shift().textContent:'';
    const end=fence(group.at(-1))?group.pop().textContent:'';
    if(group.some(fence))throw unsupported;
    const normal=s=>s==='∣'?'|':s;
    return wrap('d',wrap('dPr',option('begChr',normal(begin))+option('endChr',normal(end)))+arg(sequence(group)));
  }
  let xml='';
  for(let i=0;i<items.length;i++){
    const n=items[i],symbol=naryBase(n);
    if(symbol){
      const end=operandEnd(items,i+1);
      xml+=nary(n,symbol,sequence(items.slice(i+1,end)));
      i=end-1;
    }else if(tag(n)==='msubsup'&&!n.firstElementChild.textContent&&items[i+1]){
      // Isotopes such as {}^{14}_{6}C carry scripts before the base.
      const [,sub,sup]=kids(n);
      xml+=wrap('sPre',wrap('sub',convert(sub))+wrap('sup',convert(sup))+arg(convert(items[++i])));
    }else xml+=convert(n);
  }
  return xml;
}

// Recompose accented Vietnamese text split across <mover> elements by KaTeX.
function accentedText(n){
  if(tag(n)==='mtext')return n.textContent;
  if(tag(n)!=='mover'||n.getAttribute('accent')!=='true')return null;
  const [base,mark]=kids(n),letter=accentedText(base),accent=accents.get(mark.textContent);
  if(!letter||!accent)return null;
  return (letter+accent).normalize('NFC');
}
function limitsOrAccent(n,[base,mark,over]){
  const low=tag(n)==='munder',symbol=mark.textContent;
  // Stretch the brace across the entire expression in Word. An optional
  // annotation remains a separate limit outside the grouping character.
  if(!over&&tag(mark)==='mo'&&mark.getAttribute('stretchy')==='true'&&symbol===(low?'⏟':'⏞')){
    const props=option('chr',symbol)+option('pos',low?'bot':'top')+option('vertJc',low?'top':'bot');
    return wrap('groupChr',wrap('groupChrPr',props)+arg(convert(base)));
  }
  if(n.getAttribute('accent')==='true'||n.getAttribute('accentunder')==='true'){
    const letter=accentedText(n);
    if(letter)return run(letter,'normal');
    if(symbol==='‾')return wrap('bar',wrap('barPr',option('pos',low?'bot':'top'))+arg(convert(base)));
    if(low||!accents.has(symbol))throw unsupported;
    return wrap('acc',wrap('accPr',option('chr',accents.get(symbol)))+arg(convert(base)));
  }
  const limit=(type,expression,lim)=>wrap(type,arg(expression)+wrap('lim',convert(lim)));
  if(over)return limit('limUpp',limit('limLow',convert(base),mark),over);
  return limit(low?'limLow':'limUpp',convert(base),mark);
}

function convert(n){
  const children=kids(n),[a,b,c]=children;
  const symbol=naryBase(n);
  if(symbol)return nary(n,symbol,'');
  switch(tag(n)){
    case 'mi': case 'mo': case 'mn': case 'mtext': {
      if(children.length)return sequence(children);
      const value=n.textContent;
      // Invisible function application is represented by adjacent math runs.
      if(value==='\u2061')return '';
      if(tag(n)==='mtext'&&!n.hasAttribute('mathvariant')&&literalLabel.test(value))return run(value,'text');
      const normal=tag(n)!=='mi'||Array.from(value).length>1;
      return run(value,n.getAttribute('mathvariant')||(normal?'normal':''));
    }
    case 'mstyle':
      if(n.hasAttribute('mathcolor')||n.hasAttribute('mathbackground')||n.hasAttribute('mathsize'))throw unsupported;
      return sequence(children);
    case 'mrow': return sequence(children);
    case 'menclose': {
      const notation=n.getAttribute('notation');
      if(notation==='box')return wrap('borderBox',arg(sequence(children)));
      const strikes=notation?.split(' ');
      if(!strikes?.length||strikes.some(s=>!['updiagonalstrike','downdiagonalstrike'].includes(s)))throw unsupported;
      const props=['hideTop','hideBot','hideLeft','hideRight'].map(k=>option(k,'1')).join('')+
        (strikes.includes('updiagonalstrike')?option('strikeBLTR','1'):'')+
        (strikes.includes('downdiagonalstrike')?option('strikeTLBR','1'):'');
      return wrap('borderBox',wrap('borderBoxPr',props)+arg(sequence(children)));
    }
    case 'mspace': return run('\u2003','normal');
    case 'mfrac': return fraction(n,children);
    case 'msqrt': return wrap('rad',wrap('radPr',option('degHide','1'))+wrap('deg','')+arg(sequence(children)));
    case 'mroot': return wrap('rad',wrap('deg',convert(b))+arg(convert(a)));
    case 'msub': return wrap('sSub',arg(convert(a))+wrap('sub',convert(b)));
    case 'msup': return wrap('sSup',arg(convert(a))+wrap('sup',convert(b)));
    case 'msubsup': return wrap('sSubSup',arg(convert(a))+wrap('sub',convert(b))+wrap('sup',convert(c)));
    case 'mover': case 'munder': case 'munderover': return limitsOrAccent(n,children);
    case 'mtable': return matrix(n,children);
    case 'mpadded':
      // KaTeX pads labels above reaction arrows on both sides.
      if(n.getAttribute('width')==='+0.6em'&&n.getAttribute('lspace')==='0.3em')return sequence(children);
      throw unsupported;
    default: throw unsupported;
  }
}

function officeMath(doc){
  const semantics=doc.documentElement.firstElementChild;
  if(doc.querySelector('parsererror')||semantics?.localName!=='semantics')return null;
  const expr=semantics.firstElementChild;
  if(!expr||expr.localName==='annotation')return null;
  if(expr.querySelectorAll('*').length>1600)return null;
  try{
    const xml=convert(expr);
    if(!xml||xml.length>300000)return null;
    return '<m:oMath xmlns:m="'+OMML+'">'+xml+'</m:oMath>';
  }catch(error){
    if(error===unsupported)return null;
    throw error;
  }
}

// Commands that alter parsing, define macros, or require URL/HTML privileges
// are intentionally outside the authoring subset. Never share macro state.
const forbidden=/\\(?:href|url|includegraphics|html[a-zA-Z]*|class|style|require|usepackage|input|include|openout|read|write|catcode|def|edef|gdef|xdef|let|futurelet|global|expandafter|csname|newcommand|renewcommand|providecommand|newenvironment|renewenvironment|verb|kern|raisebox|rule|char)(?![a-zA-Z])/i;
const invalidSource=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/u;
function strict(code,message,token){
  // KaTeX may not have metrics for every Vietnamese glyph in a text run.
  if(code==='unknownSymbol'&&/^\p{Script=Latin}$/u.test(token?.text||''))return 'ignore';
  return 'error';
}
export function equation(latex){
  const en=globalThis.document?.documentElement?.lang==='en';
  if(!globalThis.katex?.renderToString)throw Error(en?'Math renderer is unavailable.':'Chưa tải được bộ hiển thị công thức.');
  if(typeof latex!=='string'||latex.length>2048||!latex.trim()||invalidSource.test(latex)||forbidden.test(latex)){
    throw Error(en?'Enter a supported formula of 1–2048 characters.':'Nhập công thức hợp lệ từ 1 đến 2.048 ký tự.');
  }
  try{
    let html=globalThis.katex.renderToString(latex,{
      trust:false,strict,throwOnError:true,displayMode:true,output:'htmlAndMathml',
      maxSize:10,maxExpand:256,macros:{}
    });
    const start=html.indexOf('<math '),end=html.indexOf('</math>');
    if(start<0||end<start||html.length>1000000)throw Error();
    let mathml=html.slice(start,end+7);
    // Only parse the output of our local, pinned KaTeX build.
    const doc=new DOMParser().parseFromString(mathml,'application/xml');
    if(mathml.includes('\u2061')&&groupFunctions(doc)){
      mathml=doc.documentElement.outerHTML;
      html=html.slice(0,start)+mathml+html.slice(end+7);
    }
    return {html,mathml,omml:officeMath(doc)};
  }catch{
    // Do not expose parser errors containing a student's expression.
    throw Error(en?'Check the LaTeX syntax and complexity.':'Kiểm tra cú pháp và độ phức tạp của công thức LaTeX.');
  }
}
