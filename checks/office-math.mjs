// Run via node checks/office-math.mjs, or use --cases for Chrome.
import assert from 'node:assert/strict';
import {DOMParser} from 'linkedom';
import katex from 'katex';
import {equation} from '../dist/office/math.js';

const m=String.raw;
// Each fixture checks a structural element and the content of Word math runs.
const fixtures=[
  [m`\frac{a+b}{c-d}`,'f','a+b'],
  [m`\dfrac{1}{2}+\tfrac{1}{3}=\frac56`,'den','12+13=56'],
  [m`\sqrt{a^2+b^2}`,'rad','a2+b2'],
  [m`\sqrt[3]{x^2+y}`,'deg','3x2+y'],
  [m`a^{n+1}=a^n a`,'sSup','an+1'],
  [m`x_1+x_2=0`,'sSub','x1+x2=0'],
  [m`x_{i+1}^{2}`,'sSubSup','xi+12'],
  [m`\binom{n}{k}=\frac{n!}{k!(n-k)!}`,'d','nk'],
  [m`\lim_{x\to0}\frac{\sin x}{x}=1`,'limLow','limx→0sinxx=1'],
  [m`\int_0^\pi \sin x\,dx=2`,'nary','0πsinxdx=2'],
  [m`\int x^2 dx=\frac{x^3}{3}+C`,'nary','x2dx=x33+C'],
  [m`\iint_D f(x,y)\,dx\,dy`,'nary','Df(x,y)dxdy'],
  [m`\sum_{k=1}^{n} k=\frac{n(n+1)}2`,'nary','k=1nk='],
  [m`\prod_{k=1}^n k=n!`,'nary','k=1nk=n!'],
  [m`y'=\frac{dy}{dx}`,'sSup','y′=dydx'],
  [m`\frac{\partial f}{\partial x}=2x`,'f','∂f∂x=2x'],
  [m`\sin^2 x+\cos^2 x=1`,'sSup','sin2x+cos2x=1'],
  [m`\tan\theta=\frac{\sin\theta}{\cos\theta}`,'f','tanθ=sinθcosθ'],
  [m`\log_{10}x=\frac{\ln x}{\ln 10}`,'sSub','log10x=lnxln10'],
  [m`\alpha+\beta+\gamma=\pi`,'r','α+β+γ=π'],
  [m`\mathbb{R}\setminus\{0\}`,'scr','R'],
  [m`\mathbf{u}\cdot\mathbf{v}`,'sty','u⋅v'],
  [m`\overline{AB}+\underline{x}`,'bar','AB+x'],
  [m`\vec a+\overrightarrow{BC}`,'acc','a+BC'],
  [m`\begin{pmatrix}a&b\\c&d\end{pmatrix}`,'m','abcd'],
  [m`\begin{bmatrix}1&0&0\\0&1&0\\0&0&1\end{bmatrix}`,'mr','100010001'],
  [m`\begin{vmatrix}a&b\\c&d\end{vmatrix}=ad-bc`,'d','abcd=ad−bc'],
  [m`\begin{cases}x+y=3\\x-y=1\end{cases}`,'m','x+y=3x−y=1'],
  [m`\begin{aligned}a&=1\\b&=2\end{aligned}`,'m','a=1b=2'],
  [m`\left(\frac{x+1}{x-1}\right)^2`,'d','x+1x−12'],
  [m`x<y\leq z`,'r','x<y≤z'],
  [m`\text{tốc độ của vật}=\frac{s}{t}`,'f','tốcđộcủavật=st'],
  [m`\vec F=m\vec a`,'acc','F=ma'],
  [m`\Delta E=mc^2`,'sSup','ΔE=mc2'],
  [m`F=G\frac{m_1m_2}{r^2}`,'f','F=Gm1m2r2'],
  [m`A=Fs\cos\alpha`,'r','A=Fscosα'],
  [m`E_k=\frac12 mv^2`,'sSub','Ek=12mv2'],
  [m`x=A\cos(\omega t+\varphi)`,'r','x=Acos(ωt+φ)'],
  [m`v=\dot{x},\quad a=\ddot{x}`,'acc','v=x,a=x'],
  [m`T=2\pi\sqrt{\frac{\ell}{g}}`,'rad','T=2πℓg'],
  [m`f=\frac1{2\pi\sqrt{LC}}`,'rad','f=12πLC'],
  [m`pV=nRT`,'r','pV=nRT'],
  [m`\frac{F_1}{S_1}=\frac{F_2}{S_2}`,'f','F1S1=F2S2'],
  [m`I=\frac{U}{R}`,'f','I=UR'],
  [m`P=I^2R=\frac{U^2}{R}`,'sSup','P=I2R=U2R'],
  [m`C=\frac{Q}{U}`,'f','C=QU'],
  [m`\vec p_1+\vec p_2=\vec p'_1+\vec p'_2`,'acc','p1+p2='],
  [m`\oint\vec E\cdot d\vec S=\frac{Q}{\epsilon_0}`,'nary','E⋅dS=Qϵ0'],
  [m`\lambda=\frac{h}{p}`,'f','λ=hp'],
  [m`g=9.81\,\mathrm{m\,s^{-2}}`,'sSup','g=9.81ms−2'],
  [m`c=3\times10^8\,\mathrm{m/s}`,'sSup','c=3×108m/s'],
  [m`\rho=\frac{m}{V}`,'f','ρ=mV'],
  [m`\mathrm{H_2O}`,'sSub','H2O'],
  [m`2\mathrm{H_2}+\mathrm{O_2}\rightarrow 2\mathrm{H_2O}`,'sSub','2H2+O2→2H2O'],
  [m`\mathrm{Na}^++\mathrm{Cl}^-\to\mathrm{NaCl}`,'sSup','Na++Cl−→NaCl'],
  [m`\mathrm{SO_4^{2-}}`,'sSubSup','SO42−'],
  [m`\mathrm{Fe}^{3+}+3e^-\rightarrow\mathrm{Fe}`,'sSup','Fe3++3e−→Fe'],
  [m`{}^{14}_{6}\mathrm C`,'sPre','614C'],
  [m`\mathrm{N_2}+3\mathrm{H_2}\rightleftharpoons 2\mathrm{NH_3}`,'sSub','N2+3H2⇌2NH3'],
  [m`\mathrm{CaCO_3}\xrightarrow{t^\circ}\mathrm{CaO}+\mathrm{CO_2}`,'limUpp','CaCO3→t∘CaO+CO2'],
  [m`\mathrm{pH}=-\log_{10}[\mathrm H^+]`,'sSub','pH=−log10[H+]'],
  [m`n=\frac{m}{M}`,'f','n=mM'],
  [m`C_M=\frac nV`,'sSub','CM=nV'],
  [m`N_A=6.022\times10^{23}\,\mathrm{mol}^{-1}`,'sSup','NA=6.022×1023mol−1'],
  [m`\frac{\sin}{\cos}x`,'den','sincosx'],
  [m`\sqrt[3]{\sin}`,'deg','3sin'],
  [m`\vec{u}\cdot\vec{v}=|u||v|\cos\theta`,'acc','u⋅v=∣u∣∣v∣cosθ'],
  [m`n\in\mathbb{N}^{*}`,'sSup','n∈N∗'],
  [m`\left\lfloor x\right\rfloor+\left\lceil y\right\rceil`,'d','x+y'],
  [m`\left\Vert \vec{u}\right\Vert`,'d','u'],
  [m`\overleftarrow{BA},\quad\overleftrightarrow{AB}`,'acc','BA,AB'],
  [m`\bigoplus_{i=1}^n V_i`,'nary','i=1nVi'],
  [m`\underbrace{x+y}_{A}`,'groupChr','x+yA'],
  [m`\overbrace{a+b+c}^{n}`,'groupChr','a+b+cn'],
  [m`\text{Chiều dài dây}`,'nor','Chiềudàidây'],
  [m`\text{sin}`,'nor','sin'],
  [m`\text{Vận tốc (m/s)}=\frac{s}{t}`,'nor','Vậntốc(m/s)=st'],
  [m`\underbrace{x+x+x}_{\text{ba lần}}`,'nor','x+x+xbalần'],
  [m`\boxed{\frac{a}{b}}`,'borderBox','ab'],
  [m`\cancel{x}`,'strikeBLTR','x'],
  [m`\bcancel{y}`,'strikeTLBR','y'],
  [m`\xcancel{a+b}`,'borderBox','a+b'],
  [m`Z_{12}=\iint e^{-\beta(H_1+H_2)}d\Gamma_1d\Gamma_2`,'nary','Z12=e−β(H1+H2)dΓ1dΓ2'],
  [m`\iiint_V \rho\,dV`,'nary','VρdV'],
  [m`\oiint_S \vec E\cdot d\vec S`,'nary','SE⋅dS'],
  [m`\hbar=\frac{h}{2\pi}`,'f','ℏ=h2π'],
  [m`\left\langle E\right\rangle=-\frac{\partial\ln Z}{\partial\beta}`,'d','E=−∂lnZ∂β'],
  [m`\mathcal{E}=-\frac{d\Phi}{dt}`,'scr','E=−dΦdt'],
  [m`\vec{a}\perp\vec{b}\Rightarrow\vec a\cdot\vec b=0`,'acc','a⊥b⇒a⋅b=0'],
  [m`\nabla\times\vec E=-\frac{\partial\vec B}{\partial t}`,'acc','∇×E=−∂B∂t']
];
const invalid=['',' ',null,{},'x'.repeat(2049),'a\u0000b',m`\frac{a}`,m`\sqrt{`,m`\badcommand{x}`,
  m`\href{https://example.invalid}{x}`,m`\htmlClass{abc}{x}`,m`\url{https://example.invalid}`,
  m`\includegraphics{a}`,m`\def\foo{X}\foo`,m`\newcommand{\foo}{a}`,m`\input{a}`];
const unsupported=[m`\phantom{x}`,m`\colorbox{yellow}{x}`,m`\color{blue}{x}`,m`\begin{array}{c|c}1&2\\3&4\end{array}`];
if(process.argv.includes('--cases')){
  console.log(JSON.stringify({fixtures,invalid,unsupported}));
}else{
  Object.assign(globalThis,{DOMParser,katex});
  const xml=s=>new DOMParser().parseFromString(s,'application/xml');
  for(const [source,element,expected] of fixtures){
    const {html,mathml,omml}=equation(source);
    assert.ok(html.includes('<span class="katex-html"')&&html.includes(mathml),source);
    assert.equal(xml(mathml).querySelector('annotation')?.textContent,source,source);
    assert.ok(omml,source);
    const parsed=xml(omml);
    assert.equal(parsed.documentElement.nodeName,'m:oMath');
    assert.ok(parsed.getElementsByTagName('m:'+element).length,source);
    assert.ok(parsed.documentElement.textContent.replace(/\s+/g,'').includes(expected),source);
  }
  for(const [src,tag,arity,slot,expected] of [
    [m`{\sin }^{2}x`,'msup',2,'sup','2'],
    [m`{\log }_{10}x`,'msub',2,'sub','10'],
    [m`{\sin}_{a}^{b}x`,'msubsup',3,'sup','b'],
    [m`\frac{\sin}{2}`,'mfrac',2,'den','2'],
    [m`\frac{\sin}{\cos}`,'mfrac',2,'den','cos'],
    [m`\sqrt[3]{\sin}`,'mroot',2,'deg','3']
  ]){
    const {html,mathml,omml}=equation(src);
    assert.ok(html.includes(mathml),src);
    assert.equal(xml(mathml).querySelector(tag).children.length,arity,src);
    assert.equal(xml(omml).getElementsByTagName('m:'+slot)[0]?.textContent,expected,src);
  }
  for(const s of invalid)assert.throws(()=>equation(s));
  for(const s of unsupported)assert.equal(equation(s).omml,null,s);
  const malicious=equation(m`\text{<script>abc</script>}`);
  assert.ok(!malicious.html.includes('<script>')&&!malicious.omml.includes('<script>'));
  assert.ok(equation(m`\frac{a}{b}`).omml.includes('<m:num><m:r><m:t xml:space="preserve">a</m:t>'));
  assert.ok(equation(m`\vec v`).omml.includes('m:val="⃗"'));
  assert.ok(equation(m`\sqrt[4]{a}`).omml.includes('<m:deg><m:r>'));
  assert.ok(equation(m`\sum_{k=1}^n k^2`).omml.includes('<m:e><m:sSup>'));
  console.log('PASS Office math:',fixtures.length,'formulas,',invalid.length,'invalid,',unsupported.length,'fallbacks');
}
