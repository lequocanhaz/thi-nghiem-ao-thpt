// Convert only known Word structures to the same typed tree as the editor.
// No imported markup, external relationships or user-supplied TeX are rendered.
import {t} from './common.js';
import {equation} from './math.js';

const mathNS='http://schemas.openxmlformats.org/officeDocument/2006/math';
const isMath=e=>e.namespaceURI===mathNS||e.namespaceURI==='http://purl.oclc.org/ooxml/officeDocument/math';
const all=(el,name)=>Array.from(el?.children||[]).filter(e=>e.localName===name);
const child=(el,name)=>all(el,name)[0];
const attr=(el,name='val')=>Array.from(el?.attributes||[]).find(a=>a.localName===name)?.value;
const prop=(el,name)=>attr(child(el,name));
const yes=(el,name)=>!!child(el,name)&&!['off','false','0','none'].includes(prop(el,name));
const fail=()=>{throw Error(t('Cấu trúc tài liệu Word chưa được hỗ trợ.','Unsupported Word structure.'))};
const symbols=new Map(Object.entries({
  '±':'pm','∓':'mp','⋅':'cdot','·':'cdot','×':'times','÷':'div','∞':'infty','∂':'partial','∇':'nabla','∫':'int','∑':'sum','∏':'prod',
  '≤':'le','≥':'ge','≠':'ne','≃':'simeq','≈':'approx','≪':'ll','≫':'gg','→':'to','⇒':'Rightarrow','←':'leftarrow',
  '∝':'propto','∈':'in','∉':'notin','∅':'emptyset','∼':'sim','≡':'equiv','…':'ldots','⋯':'cdots',
  'α':'alpha','β':'beta','γ':'gamma','δ':'delta','ε':'varepsilon','ϵ':'epsilon','ζ':'zeta','η':'eta','θ':'theta','ϑ':'vartheta',
  'ι':'iota','κ':'kappa','λ':'lambda','μ':'mu','ν':'nu','ξ':'xi','π':'pi','ρ':'rho','σ':'sigma','τ':'tau','υ':'upsilon',
  'φ':'varphi','ϕ':'phi','χ':'chi','ψ':'psi','ω':'omega','Γ':'Gamma','Δ':'Delta','Θ':'Theta','Λ':'Lambda','Ξ':'Xi',
  'Π':'Pi','Σ':'Sigma','Υ':'Upsilon','Φ':'Phi','Ψ':'Psi','Ω':'Omega'
}));
const operators=new Map(Object.entries({'∫':'int','∬':'iint','∭':'iiint','∮':'oint','∑':'sum','∏':'prod','⋃':'bigcup','⋂':'bigcap'}));
const accents=new Map(Object.entries({'‾':'overline','̅':'overline','¯':'bar','̄':'bar','⃗':'vec','→':'vec','̂':'hat','^':'hat','̃':'tilde','̇':'dot','̈':'ddot'}));
function glyph(c){
  if(c==='°')return '{}^{\\circ}';
  if(c==='′')return '\\prime ';
  if(c==='−')return '-';
  if(c==='\u2009'||c==='\u202f')return '\\,';
  if(/\s/u.test(c))return '\\ ';
  if(/[a-zA-Z0-9,.;:!+*/=<>?()[\]|-]/.test(c))return c;
  if(/[{}%$&#_]/.test(c))return '\\'+c;
  if(symbols.has(c))return '\\'+symbols.get(c)+' ';
  fail();
}
const delimiters=new Map(Object.entries({'‖':'\\Vert ','⟨':'\\langle ','⟩':'\\rangle '}));
const alphabets=new Map(Object.entries({'double-struck':'mathbb',script:'mathcal',fraktur:'mathfrak','sans-serif':'mathsf',monospace:'mathtt'}));
function delimiter(s){
  if(s==='')return '.';
  if(['(',')','[',']','|','{','}'].includes(s))return glyph(s);
  return delimiters.get(s)||fail();
}
function texOf(root){
  let budget=1600;
  function convert(o,depth=0){
    if(!o||!isMath(o)||--budget<0||depth>36)fail();
    const arg=k=>convert(child(o,k),depth+1);
    const group=k=>'{'+arg(k)+'}';
    const optional=k=>child(o,k)?.childElementCount?group(k):'';
    const name=o.localName,pr=all(o,name+'Pr').find(isMath);
    switch(name){
      case 'oMath':case 'e':case 'num':case 'den':case 'sub':case 'sup':case 'deg':case 'lim':case 'fName':
        return Array.from(o.children).filter(c=>c.localName!=='argPr').map(c=>convert(c,depth+1)).join('');
      case 'r':{
        if(Array.from(o.children).some(c=>c.localName!=='rPr'&&(c.localName!=='t'||!isMath(c))))fail();
        const raw=all(o,'t').map(c=>c.textContent).join('');
        if(!raw||raw.length>2048)fail();
        const script=prop(pr,'scr'),style=prop(pr,'sty');
        if(script&&script!=='roman'){
          if(!alphabets.has(script)||!/^[A-Za-z]+$/.test(raw)||style==='b'||style==='bi')fail();
          return '\\'+alphabets.get(script)+'{'+raw+'}';
        }
        if(style==='b'||style==='bi'){
          if(style==='b'&&/^[A-Za-z0-9]+$/.test(raw))return '\\mathbf{'+raw+'}';
          return '\\boldsymbol{'+Array.from(raw,glyph).join('')+'}';
        }
        if(/^(sin|cos|tan|cot|ln|log|exp|lim|min|max|sec|arcsin|arccos|arctan)$/.test(raw))return '\\'+raw+' ';
        const value=Array.from(raw,glyph).join('');
        if(prop(pr,'sty')==='p'&&/^[a-zA-Z]+$/.test(raw))return '\\mathrm{'+value+'}';
        return value;
      }
      case 'sSub':return group('e')+'_'+group('sub');
      case 'sSup':return group('e')+'^'+group('sup');
      case 'sSubSup':return group('e')+'_'+group('sub')+'^'+group('sup');
      case 'sPre':return '{}_'+group('sub')+'^'+group('sup')+group('e');
      case 'f':{
        const kind=prop(pr,'type')||'bar';
        if(['bar','skw','lin'].includes(kind))return '\\frac'+group('num')+group('den');
        if(kind==='noBar')return '\\genfrac{}{}{0pt}{}'+group('num')+group('den');
        return fail();
      }
      case 'rad':return '\\sqrt'+(yes(pr,'degHide')||!child(o,'deg')?.childElementCount?'':'['+group('deg')+']')+group('e');
      case 'nary':{
        const op=operators.get(prop(pr,'chr')??'∫');
        if(!op)fail();
        const low=yes(pr,'subHide')?'':optional('sub'),high=yes(pr,'supHide')?'':optional('sup');
        return '\\'+op+(prop(pr,'limLoc')==='undOvr'?'\\limits ':'\\nolimits ')+(low?'_'+low:'')+(high?'^'+high:'')+group('e');
      }
      case 'd':{
        const parts=all(o,'e').map(c=>convert(c,depth+1));
        if(!parts.length)fail();
        const sep=parts.length>1?'\\middle'+delimiter(prop(pr,'sepChr')??'|'):'';
        return '\\left'+delimiter(prop(pr,'begChr')??'(')+parts.join(sep)+'\\right'+delimiter(prop(pr,'endChr')??')');
      }
      case 'bar':return (prop(pr,'pos')==='bot'?'\\underline':'\\overline')+group('e');
      case 'acc':return '\\'+(accents.get(prop(pr,'chr')??'̂')||fail())+group('e');
      case 'limLow':case 'limUpp':return group('e')+(name==='limLow'?'_':'^')+group('lim');
      case 'func':return arg('fName')+group('e');
      case 'box':return group('e');
      case 'm':return '\\begin{matrix}'+all(o,'mr').map(row=>all(row,'e').map(c=>convert(c,depth+1)).join('&')).join('\\\\')+'\\end{matrix}';
      default:fail();
    }
  }
  const tex=convert(root).trim();
  if(!equation(tex).omml)fail();
  return tex;
}

const color=value=>/^[0-9A-Fa-f]{6}$/.test(value)?'#'+value:undefined;
function run(o){
  const pr=child(o,'rPr'),style={},kids=[];
  const sz=Number(prop(pr,'sz'))/2;
  if(sz>=6&&sz<=96)style.fontSize=sz+'pt';
  if(yes(pr,'b'))style.fontWeight='bold';
  if(yes(pr,'i'))style.fontStyle='italic';
  if(yes(pr,'u'))style.textDecoration='underline';
  if(yes(pr,'strike'))style.textDecoration='line-through';
  if(color(prop(pr,'color')))style.color=color(prop(pr,'color'));
  const font=attr(child(pr,'rFonts'),'ascii');
  if(font)style.fontFamily=font;
  for(const c of o.children){
    if(c.localName==='t')kids.push(c.textContent);
    if(c.localName==='br'||c.localName==='cr')kids.push({tag:'br'});
    if(c.localName==='tab')kids.push('\t');
  }
  if(!kids.length)return [];
  const align=prop(pr,'vertAlign'),tag=align==='superscript'?'sup':align==='subscript'?'sub':'span';
  return tag==='span'&&!Object.keys(style).length?kids:[{tag,style,kids}];
}
export function importWord(body,defaults){
  let formulas=0,count=0;
  const everyMath=Array.from(body.getElementsByTagNameNS('*','oMath')).filter(isMath);
  const unsupported=()=>Error(t('Không thể đọc chính xác công thức Word số '+(formulas+1)+'. Hãy mở tệp gốc trong Word.',
    'Cannot read Word equation '+(formulas+1)+' accurately. Open the original in Word.'));
  // Legacy OLE and field equations cannot be recovered from text runs.
  for(const node of body.getElementsByTagName('*')){
    const name=node.localName;
    if((name==='OLEObject'&&/^(Equation|MathType)(\.|$)/i.test(attr(node,'ProgID')||''))||
       (name==='instrText'&&/^\s*EQ\b/i.test(node.textContent))||
       (name==='fldSimple'&&/^\s*EQ\b/i.test(attr(node,'instr')||''))){
      throw Error(t('Tệp chứa công thức Word đời cũ. Hãy chuyển sang công thức Word hiện đại (OMML) trước khi nhập.',
        'Legacy equation detected. Convert it to a native Word equation (OMML) before importing.'));
    }
  }
  function visit(o,depth=0){
    if(++count>25000||depth>=38)fail();
    const contents=()=>Array.from(o.children).flatMap(c=>visit(c,depth+1));
    const tag=o.localName;
    if(isMath(o)&&tag==='oMath'){
      if(formulas>=200||everyMath[formulas]!==o)throw unsupported();
      let tex;
      try{tex=texOf(o)}catch{throw unsupported()}
      formulas++;return [{tag:'math',tex}];
    }
    if(['body','sdt','sdtContent','ins','smartTag','hyperlink','oMathPara','customXml'].includes(tag))return contents();
    if(tag==='r')return run(o);
    if(tag==='p'){
      const pr=child(o,'pPr'),style={};
      const heading=/^Heading([1-3])$/i.exec(prop(pr,'pStyle'));
      const align=prop(pr,'jc');
      if(align)style.textAlign=align==='both'?'justify':align;
      const after=attr(child(pr,'spacing'),'after');
      if(after!=null&&+after<=1980)style.marginBottom=Math.round(after/20)+'pt';
      const kids=contents();
      return [{tag:heading?'h'+heading[1]:'p',style,kids:kids.length?kids:[{tag:'br'}]}];
    }
    if(tag==='tbl'){
      const cols=all(child(o,'tblGrid'),'gridCol').map(c=>+attr(c,'w'));
      const sum=cols.reduce((a,b)=>a+b,0);
      const rows=contents().filter(r=>r.tag==='tr');
      if(sum>0&&cols.length===rows[0]?.kids.length){
        rows[0].kids.forEach((c,i)=>{if(cols[i]>0)c.style.width=(100*cols[i]/sum).toFixed(3)+'%'});
      }
      return [{tag:'table',kids:[{tag:'tbody',kids:rows}]}];
    }
    if(tag==='tr'){
      const kids=contents().filter(c=>c.tag==='td');
      if(yes(child(o,'trPr'),'tblHeader'))for(const c of kids)c.tag='th';
      return [{tag:'tr',kids}];
    }
    if(tag==='tc'){
      const shade=color(attr(child(child(o,'tcPr'),'shd'),'fill'));
      return [{tag:'td',style:shade?{backgroundColor:shade}:{},kids:contents()}];
    }
    return [];
  }
  const blocks=visit(body);
  if(formulas!==everyMath.length)throw unsupported();
  const sect=child(body,'sectPr'),size=child(sect,'pgSz'),margin=+attr(child(sect,'pgMar'),'left')*25.4/1440;
  const w=+attr(size,'w'),h=+attr(size,'h');
  const page={...defaults,landscape:w>h};
  if(margin>=8&&margin<=40)page.margin=Math.round(margin);
  if(Math.abs(Math.min(w,h)-8391)<100)page.paper='A5';
  if(Math.abs(Math.min(w,h)-12240)<100)page.paper='Letter';
  return {schema:1,page,blocks};
}
