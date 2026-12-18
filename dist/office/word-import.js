// Convert only known Word structures to the same typed tree as the editor.
// No imported markup, external relationships or user-supplied TeX are rendered.
import {t} from './common.js';
import {equation,literalLabel,naryCommands} from './math.js';

const mathNS='http://schemas.openxmlformats.org/officeDocument/2006/math';
const isMath=e=>e.namespaceURI===mathNS||e.namespaceURI==='http://purl.oclc.org/ooxml/officeDocument/math';
const all=(el,name)=>Array.from(el?.children||[]).filter(e=>e.localName===name);
const child=(el,name)=>all(el,name)[0];
const attr=(el,name='val')=>Array.from(el?.attributes||[]).find(a=>a.localName===name)?.value;
const prop=(el,name)=>attr(child(el,name));
const yes=(el,name)=>!!child(el,name)&&!['off','false','0','none'].includes(prop(el,name));
const fail=()=>{throw Error(t('Cấu trúc tài liệu Word chưa được hỗ trợ.','Unsupported Word structure.'))};
const symbols=new Map(Object.entries({
  '±':'pm','∓':'mp','⋅':'cdot','·':'cdot','×':'times','÷':'div','∞':'infty','∂':'partial','∇':'nabla',
  '≤':'le','≥':'ge','≠':'ne','≃':'simeq','≈':'approx','≪':'ll','≫':'gg','→':'to','⇒':'Rightarrow','←':'leftarrow',
  '∝':'propto','∈':'in','∉':'notin','∅':'emptyset','∼':'sim','≡':'equiv','…':'ldots','⋯':'cdots',
  '∖':'setminus','ℓ':'ell','ℏ':'hbar','∘':'circ','∠':'angle','⊥':'perp','∥':'parallel','∴':'therefore',
  '∣':'vert','‖':'Vert','∗':'ast','⌈':'lceil','⌉':'rceil','⌊':'lfloor','⌋':'rfloor','⟨':'langle','⟩':'rangle','〈':'langle','〉':'rangle',
  '〈':'langle','〉':'rangle','⊙':'odot','⊖':'ominus','⊘':'oslash','≐':'doteq','≲':'lesssim','≳':'gtrsim','≍':'asymp','≔':'coloneqq',
  '⇐':'Leftarrow','⟹':'Longrightarrow','⟺':'Longleftrightarrow','↗':'nearrow','↘':'searrow','↕':'updownarrow',
  '⇄':'rightleftarrows','⇋':'leftrightharpoons','⊢':'vdash','⊨':'models','∋':'ni','∄':'nexists','¬':'neg',
  '⊊':'subsetneq','⊋':'supsetneq','⊈':'nsubseteq','⊉':'nsupseteq','⊤':'top','⋮':'vdots','⋱':'ddots',
  '•':'bullet','∙':'bullet','△':'triangle','∁':'complement','∡':'measuredangle','□':'square','∵':'because',
  'ϱ':'varrho','ϖ':'varpi','ς':'varsigma','ϰ':'varkappa','µ':'mu','℧':'mho','ℜ':'Re','ℑ':'Im','ℵ':'aleph',
  '⇌':'rightleftharpoons','↔':'leftrightarrow','⇔':'Leftrightarrow','⟶':'longrightarrow','⟵':'longleftarrow',
  '↑':'uparrow','↓':'downarrow','↦':'mapsto','⊂':'subset','⊆':'subseteq','⊃':'supset','⊇':'supseteq',
  '∩':'cap','∪':'cup','∀':'forall','∃':'exists','∧':'wedge','∨':'vee','⊗':'otimes','⊕':'oplus','≅':'cong',
  'α':'alpha','β':'beta','γ':'gamma','δ':'delta','ε':'varepsilon','ϵ':'epsilon','ζ':'zeta','η':'eta','θ':'theta','ϑ':'vartheta',
  'ι':'iota','κ':'kappa','λ':'lambda','μ':'mu','ν':'nu','ξ':'xi','π':'pi','ρ':'rho','σ':'sigma','τ':'tau','υ':'upsilon',
  'φ':'varphi','ϕ':'phi','χ':'chi','ψ':'psi','ω':'omega','Γ':'Gamma','Δ':'Delta','Θ':'Theta','Λ':'Lambda','Ξ':'Xi',
  'Π':'Pi','Σ':'Sigma','Υ':'Upsilon','Φ':'Phi','Ψ':'Psi','Ω':'Omega'
}));
const accents=new Map(Object.entries({
  '‾':'overline','̅':'overline','¯':'bar','̄':'bar','⃗':'vec','→':'vec','̂':'hat','^':'hat','̃':'tilde','̇':'dot','̈':'ddot',
  '\u20d6':'overleftarrow','\u20e1':'overleftrightarrow','←':'overleftarrow','↔':'overleftrightarrow',
  '\u0301':'acute','\u0300':'grave','\u030c':'check','\u0306':'breve','\u030a':'mathring'
}));
const blackboard=new Map(Object.entries({'ℂ':'C','ℝ':'R','ℕ':'N','ℚ':'Q','ℤ':'Z','ℙ':'P','ℍ':'H'}));
const fractionGlyphs=new Map(Object.entries({'½':'12','¼':'14','¾':'34','⅓':'13','⅔':'23','⅛':'18','⅜':'38','⅝':'58','⅞':'78'}));
const functionName=/^(sin|cos|tan|cot|ln|log|exp|lim|min|max|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|det|gcd)$/;
function glyph(c){
  // Word also stores integrals and large operators directly in <m:t>.
  if(naryCommands.has(c))return '\\'+naryCommands.get(c)+' ';
  if(fractionGlyphs.has(c)){
    const [n,d]=fractionGlyphs.get(c);return '\\frac{'+n+'}{'+d+'}';
  }
  if(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱ₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎]/u.test(c))return c;
  // Decode only mathematical alphanumerics. NFKC on the whole expression
  // would destroy subscripts, superscripts and other meaningful marks.
  if(/[\u{1D400}-\u{1D7FF}]/u.test(c)){
    const k=c.codePointAt(0)-0x1d400,base=c.normalize('NFKC');
    if(base===c||Array.from(base).length!==1)fail();
    const value=glyph(base);
    if(k<676){
      const font=['mathbf','','boldsymbol','mathcal',null,'mathfrak','mathbb',null,'mathsf',null,null,null,'mathtt'][Math.floor(k/52)];
      if(font==null)fail();
      return font?'\\'+font+'{'+value+'}':value;
    }
    if(k>=974){
      const font=['mathbf','mathbb','mathsf',null,'mathtt'][Math.floor((k-974)/10)];
      if(!font)fail();
      return '\\'+font+'{'+value+'}';
    }
    if(k>=680&&k<970){
      const variant=Math.floor((k-680)/58);
      if(variant===1)return value;
      if(variant===0||variant===2)return '\\boldsymbol{'+value+'}';
    }
    fail();
  }
  if(blackboard.has(c))return '\\mathbb{'+blackboard.get(c)+'}';
  if(c==='\u2061'||c==='\u200b'||c==='\u2062')return '';
  if(c==='\u2063')return '\\,';
  if(c==='″')return '{}^{\\prime\\prime}';
  if(c==='℃'||c==='℉')return '{}^{\\circ}\\mathrm{'+(c==='℃'?'C':'F')+'}';
  if(c==='Å')return '\\mathring{A}';
  if(c==='Ω')return '\\Omega ';
  if(c==='°')return '{}^{\\circ}';
  if(c==='−'||c==='‐'||c==='–')return '-';
  if(c==='\u2009'||c==='\u202f')return '\\,';
  if(c==='\u2003')return '\\quad ';
  if(/\s/u.test(c))return '\\ ';
  if(/[a-zA-Z0-9,.;:!+*/=<>?()[\]|-]/.test(c))return c;
  if(/[{}%$&#_]/.test(c))return '\\'+c;
  if(symbols.has(c))return '\\'+symbols.get(c)+' ';
  fail();
}
const alphabets=new Map(Object.entries({'double-struck':'mathbb',script:'mathcal',fraktur:'mathfrak','sans-serif':'mathsf',monospace:'mathtt'}));
export function literalMath(raw){
  if(raw.length>2048)fail();
  if(functionName.test(raw))return '\\'+raw+' ';
  return Array.from(raw.normalize('NFC'),c=>c==='′'?'\\prime ':c==="'"?"'":glyph(c)).join('');
}
function delimiter(s){
  if(s==='')return '.';
  if(s==='‖'||s==='∥')return '\\Vert ';
  if(['(',')','[',']','|','∣','{','}','⟨','⟩','〈','〉','〈','〉','⌈','⌉','⌊','⌋'].includes(s))return glyph(s);
  fail();
}
// After a Word save a single styled run can contain e.g. "ln10",
// "cos(" or "R∖". Only apply the alphabet/operator to its letters.
function mathRun(o,pr,appendText){
  if(Array.from(o.children).some(c=>c.localName!=='rPr'&&(c.localName!=='t'||!isMath(c))))fail();
  const raw=all(o,'t').map(c=>c.textContent).join('').normalize('NFC');
  if(!raw||raw.length>2048)fail();
  const script=prop(pr,'scr'),style=prop(pr,'sty');
  const special=script&&script!=='roman';
  if(special&&(!alphabets.has(script)||style==='b'||style==='bi'))fail();
  const raised=o.parentElement?.localName==='sup';
  function symbol(c){
    if(c==='′'||(c==="'"&&raised))return '\\prime ';
    if(c==="'")return "'";
    return glyph(c);
  }
  if(style==='b'||style==='bi'){
    if(style==='b'&&/^[A-Za-z0-9]+$/.test(raw))return '\\mathbf{'+raw+'}';
    return '\\boldsymbol{'+Array.from(raw,symbol).join('')+'}';
  }
  // Keep text runs literal. Only pass known-safe characters to \text.
  if(yes(pr,'nor')&&literalLabel.test(raw)){
    const text=raw.replaceAll('\u00a0',' ');
    if(appendText){appendText(text);return ''}
    return '\\text{'+text+'}';
  }
  return raw.match(/[\p{Script=Latin}]+|[^\p{Script=Latin}]+/gu).map(part=>{
    if(!/^\p{Script=Latin}/u.test(part))return Array.from(part,symbol).join('');
    if(!/^[A-Za-z]+$/.test(part))return '\\text{'+part+'}';
    if(script==='script'&&part==='l')return '\\ell ';
    if(special)return '\\'+alphabets.get(script)+'{'+part+'}';
    if(functionName.test(part)&&(style==='p'||part===raw))return '\\'+part+' ';
    if(style==='p')return '\\mathrm{'+part+'}';
    return part;
  }).join('');
}
function texOf(root){
  let budget=1600;
  function convert(o,depth=0,appendText){
    if(!o||!isMath(o)||--budget<0||depth>36)fail();
    const arg=k=>convert(child(o,k),depth+1);
    const group=k=>'{'+arg(k)+'}';
    const optional=k=>child(o,k)?.childElementCount?group(k):'';
    const name=o.localName,pr=all(o,name+'Pr').find(isMath);
    switch(name){
      case 'oMath':case 'e':case 'num':case 'den':case 'sub':case 'sup':case 'deg':case 'lim':case 'fName':{
        // Word can split one normal-text label at each accented vowel.
        // Join validated text siblings only, never across a math operator.
        const parts=[];
        let label='';
        const collect=text=>{label+=text};
        function flush(){
          if(label)parts.push('\\text{'+label+'}');
          label='';
        }
        for(const c of o.children){
          if(c.localName==='argPr')continue;
          const value=convert(c,depth+1,collect);
          if(value){flush();parts.push(value)}
        }
        flush();
        return parts.join('');
      }
      case 'r':return mathRun(o,pr,appendText);
      case 'sSub':case 'sSup':case 'sSubSup':{
        const base=arg('e'),op=base.trim().slice(1);
        const head=base.startsWith('\\')&&functionName.test(op)?'\\'+op+'\\nolimits ':'{'+base+'}';
        return head+(name==='sSup'?'':'_'+group('sub'))+(name==='sSub'?'':'^'+group('sup'));
      }
      case 'sPre':return '{}_'+group('sub')+'^'+group('sup')+group('e');
      case 'f':{
        const kind=prop(pr,'type')||'bar';
        if(['bar','skw','lin'].includes(kind))return '\\frac'+group('num')+group('den');
        if(kind==='noBar')return '\\genfrac{}{}{0pt}{}'+group('num')+group('den');
        return fail();
      }
      case 'rad':return '\\sqrt'+(yes(pr,'degHide')||!child(o,'deg')?.childElementCount?'':'['+group('deg')+']')+group('e');
      case 'nary':{
        const op=naryCommands.get(prop(pr,'chr')??'∫');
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
      // Word omits pos for bottom bars (MS-OI29500 §2.1.1691).
      case 'bar':return (prop(pr,'pos')==='top'?'\\overline':'\\underline')+group('e');
      case 'groupChr':{
        const mark=prop(pr,'chr')??'⏟',pos=prop(pr,'pos')??'bot';
        if(mark==='⏟'&&pos==='bot')return '\\underbrace'+group('e');
        if(mark==='⏞'&&pos==='top')return '\\overbrace'+group('e');
        return fail();
      }
      case 'acc':{
        const mark=accents.get(prop(pr,'chr')??'̂')||fail(),base=arg('e');
        const wide=mark==='vec'?'overrightarrow':mark==='hat'?'widehat':mark==='tilde'?'widetilde':mark;
        return '\\'+(/^[A-Za-z]{2,}$/.test(base)?wide:mark)+'{'+base+'}';
      }
      case 'limLow':case 'limUpp':{
        const base=arg('e'),lower=name==='limLow',slot=child(o,'lim');
        // Older exports stored the brace itself as a single limit run.
        const run=child(slot,'r');
        if(slot?.childElementCount===1&&isMath(slot)&&run&&isMath(run)&&
          run.textContent===(lower?'⏟':'⏞')&&all(run,'t').length===1&&
          Array.from(run.children).every(c=>c.localName==='rPr'||(isMath(c)&&c.localName==='t')))
          return (lower?'\\underbrace':'\\overbrace')+'{'+base+'}';
        const lim=group('lim');
        if(base.startsWith(lower?'\\underbrace{':'\\overbrace{')&&child(o,'e').childElementCount===1)
          return base+(lower?'_':'^')+lim;
        if(/^\\(lim|min|max|det|gcd)$/.test(base.trim()))return base.trim()+'\\limits'+(lower?'_':'^')+lim;
        if(!lower&&base.trim()==='\\to')return '\\xrightarrow'+lim;
        if(!lower&&base.trim()==='\\leftarrow')return '\\xleftarrow'+lim;
        return (lower?'\\underset':'\\overset')+lim+'{'+base+'}';
      }
      case 'func':return arg('fName')+group('e');
      case 'box':return group('e');
      case 'borderBox':{
        const sides=['hideTop','hideBot','hideLeft','hideRight'].filter(k=>yes(pr,k)).length;
        const up=yes(pr,'strikeBLTR'),down=yes(pr,'strikeTLBR');
        if(yes(pr,'strikeH')||yes(pr,'strikeV'))fail();
        if(!sides&&!up&&!down)return '\\boxed'+group('e');
        if(sides===4&&(up||down))return '\\'+(up&&down?'xcancel':up?'cancel':'bcancel')+group('e');
        return fail();
      }
      case 'eqArr':{
        const rows=all(o,'e');
        if(!rows.length||rows.length>64)fail();
        // A leading [ after \\ would be parsed as a row spacing argument.
        return '\\begin{gathered}'+rows.map(row=>'{'+convert(row,depth+1)+'}').join('\\\\')+'\\end{gathered}';
      }
      case 'm':return '\\begin{matrix}'+all(o,'mr').map(row=>all(row,'e').map(c=>'{'+convert(c,depth+1)+'}').join('&')).join('\\\\')+'\\end{matrix}';
      default:fail();
    }
  }
  const tex=convert(root).trim();
  if(!equation(tex).omml)fail();
  return tex;
}

const color=value=>/^[0-9A-Fa-f]{6}$/.test(value)?'#'+value:undefined;
// Symbol uses an 8-bit font-specific encoding, often prefixed F0 by Word.
const greekCaps='ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ';
const greekSmall='αβχδεφγηιϕκλμνοπθρστυϖωξψζ';
const legacySigns=new Map(Object.entries({
  34:'∀',36:'∃',39:'∋',42:'∗',45:'−',64:'≅',92:'∴',94:'⊥',96:'‾',126:'∼',
  163:'≤',165:'∞',167:'♣',168:'♦',169:'♥',170:'♠',171:'↔',172:'←',173:'↑',174:'→',175:'↓',
  176:'°',177:'±',178:'″',179:'≥',180:'×',181:'∝',182:'∂',183:'•',184:'÷',185:'≠',186:'≡',187:'≈',
  191:'↵',192:'ℵ',193:'ℑ',194:'ℜ',195:'℘',196:'⊗',197:'⊕',198:'∅',199:'∩',200:'∪',201:'⊃',
  202:'⊇',203:'⊄',204:'⊂',205:'⊆',206:'∈',207:'∉',208:'∠',209:'∇',213:'∏',214:'√',215:'⋅',
  216:'¬',217:'∧',218:'∨',219:'⇔',220:'⇐',221:'⇑',222:'⇒',223:'⇓',229:'∑',242:'∫'
}));
function wordSymbol(el){
  const hex=attr(el,'char'),font=attr(el,'font')||'';
  if(!/^[a-f0-9]{2,6}$/i.test(hex||''))return '';
  const code=parseInt(hex,16);
  if(/^symbol$/i.test(font)&&(code<=255||(code&0xff00)===0xf000)){
    const k=code&255;
    if(k>=65&&k<=90)return greekCaps[k-65];
    if(k>=97&&k<=122)return greekSmall[k-97];
    return legacySigns.get(String(k))||(k>=32&&k<=126?String.fromCharCode(k):'');
  }
  if(code<32||code>0x10ffff||(code>=0xd800&&code<=0xf8ff)||code===65534||code===65535)return '';
  return String.fromCodePoint(code);
}
function run(o,legacy,picture){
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
    if(legacy.has(c)){kids.push(legacy.get(c));continue}
    if(c.localName==='sym')kids.push(wordSymbol(c)||t('[Ký hiệu cần đối chiếu]','[Check symbol in original]'));
    if(c.localName==='drawing'||c.localName==='pict')kids.push(picture(c));
    if(c.localName==='t')kids.push(c.textContent);
    if(c.localName==='br'||c.localName==='cr')kids.push({tag:'br'});
    if(c.localName==='tab')kids.push('\t');
  }
  if(!kids.length)return [];
  const align=prop(pr,'vertAlign'),tag=align==='superscript'?'sup':align==='subscript'?'sub':'span';
  return tag==='span'&&!Object.keys(style).length?kids:[{tag,style,kids}];
}
function oldMath(node){
  return (node.localName==='OLEObject'&&/^(Equation|MathType)(\.|$)/i.test(attr(node,'ProgID')||''))||
    (node.localName==='instrText'&&/^\s*EQ\b/i.test(node.textContent))||
    (node.localName==='fldSimple'&&/^\s*EQ\b/i.test(attr(node,'instr')||''));
}
// Split at direct body children only. Never cut a table, a paragraph or an
// equation to fit an editor limit. The caller keeps the entire source blob.
export function wordSection(body,part){
  const ranges=[];
  const units=[...body.children].filter(el=>el.localName!=='sectPr');
  let items=[],n=0,cells=0,chars=0,nodes=0,before=0;
  const fits=(a,b,c,d)=>a<=200&&b<=2000&&c<=200000&&d<=22000;
  function finish(){
    if(!items.length)return;
    const title=items[0].textContent.trim().replace(/\s+/gu,' ').slice(0,72);
    ranges.push({items,n,before,title});
    before+=n;items=[];n=cells=chars=nodes=0;
  }
  for(const block of units){
    let m=0,c=0,num=1;
    const size=block.textContent.length;
    for(const el of block.getElementsByTagName('*')){
      if(el.localName==='oMath'&&isMath(el)||oldMath(el))m++;
      if(el.localName==='tc')c++;
      if(!isMath(el))num++;
    }
    if(!fits(n+m,cells+c,chars+size,nodes+num))finish();
    if(m>200||c>2000||size>200000)throw Error(t('Một đoạn hoặc bảng vượt giới hạn. Hãy chia nhỏ đoạn hoặc bảng đó trong Word.',
      'One paragraph or table is too large. Split it in Word.'));
    items.push(block);n+=m;cells+=c;chars+=size;nodes+=num;
  }
  finish();
  if(ranges.length<=1)return {body,before:0};
  if(part===undefined){
    const error=Error(t('Tài liệu dài. Chọn phần muốn mở.','Long document. Choose a section.'));
    error.name='SectionChoiceError';
    error.sections=ranges.map(({n,before,title})=>({title,detail:n?t('Công thức ','Equations ')+(before+1)+'–'+(before+n):''}));
    throw error;
  }
  const range=ranges[part];
  if(!Number.isInteger(part)||!range)fail();
  const sect=child(body,'sectPr');
  body.replaceChildren(...range.items,...(sect?[sect]:[]));
  return {body,before:range.before};
}
export function importWord(body,defaults,{recover=false,media=new Map(),report={},before=0}={}){
  let formulas=0,count=0;
  let images=0,bytes=0,pixels=0;
  report.images=0;report.skipped=0;
  function picture(element){
    const fallback=t('[Xem hình trong bản gốc]','[See picture in original]');
    report.skipped++;
    const first=name=>element.getElementsByTagNameNS('*',name)[0];
    const id=attr(first('blip'),'embed')||attr(first('imagedata'),'id');
    const data=media.get(id);
    if(!data||images>=100||bytes+data.blob.size>10*1024**2||pixels+data.width*data.height>48e6)return fallback;
    const extent=first('extent');
    const width=(+attr(extent,'cx')/9525)||data.width,height=(+attr(extent,'cy')/9525)||data.height;
    if(!Number.isFinite(width+height)||width<=0||height<=0)return fallback;
    images++;bytes+=data.blob.size;pixels+=data.width*data.height;
    report.images++;report.skipped--;
    const factor=Math.min(1,2400/Math.max(width,height));
    return {tag:'img',src:data.src,w:Math.max(1,Math.round(width*factor)),h:Math.max(1,Math.round(height*factor))};
  }
  const everyMath=[],legacy=new Map();
  const unsupported=()=>Error(t('Không thể đọc chính xác công thức Word số '+(before+formulas+1)+'. Hãy mở tệp gốc trong Word.',
    'Cannot read Word equation '+(before+formulas+1)+' accurately. Open the original in Word.'));
  function review(index,old=false){
    index+=before;
    if(!recover){
      const error=old?Error(t('Tệp chứa công thức Word đời cũ.','Legacy Word equation detected.')):unsupported();
      error.name='EquationReviewError';
      error.index=index;
      throw error;
    }
    return {tag:'math-review',index};
  }
  // Legacy equations are never executed. Mark their exact positions instead.
  for(const node of body.getElementsByTagName('*')){
    const name=node.localName;
    if(name==='oMath'&&isMath(node))everyMath.push(node);
    if(oldMath(node)){
      const place=name==='OLEObject'?node.parentElement:node;
      if(!place||legacy.has(place))fail();
      everyMath.push(place);
      legacy.set(place,review(everyMath.length,true));
    }
    if(everyMath.length>200)throw Error(t('Tài liệu có hơn 200 công thức. Hãy chia thành từng phần.','More than 200 equations. Split the document into parts.'));
  }
  function take(o){
    if(everyMath[formulas]!==o)throw unsupported();
    formulas++;return legacy.get(o);
  }
  function visit(o,depth=0){
    if(++count>25000||depth>=38)fail();
    const contents=()=>Array.from(o.children).flatMap(c=>visit(c,depth+1));
    const tag=o.localName;
    if(legacy.has(o))return [take(o)];
    if(isMath(o)&&tag==='oMath'){
      if(everyMath[formulas]!==o)throw unsupported();
      let tex;
      try{tex=texOf(o)}catch{
        const marker=review(formulas+1);
        formulas++;return [marker];
      }
      formulas++;return [{tag:'math',tex}];
    }
    if(['body','sdt','sdtContent','ins','smartTag','hyperlink','oMathPara','customXml'].includes(tag))return contents();
    if(tag==='r'){
      for(const c of o.children)if(legacy.has(c))take(c);
      return run(o,legacy,picture);
    }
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
