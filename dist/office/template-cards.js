import {button,node,t} from './common.js';

// Small, illustrative covers. Source strings are inserted as text, never HTML.
// The editable file is created from the unchanged template by the caller.
const modules={docx:'Docs',xlsx:'Sheets',pptx:'Slides',exam:'Exam'};
const symbols={
  docx:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h7',
  xlsx:'M3 4h18v16H3zM3 9h18M3 14.5h18M9 9v11M15 9v11',
  exam:'M5 3h14v18H5zM8 8h8M8 12h3M8 16h3m2 0 2 2 5-6',
  pptx:'M2 4h20v13H2zM12 17v4m-4 0h8M10 8l5 2.5-5 2.5z'
};
function svg(tag,attrs,parent){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  if(parent)parent.append(el);
  return el;
}
function cover(item){
  const data=item.create();
  const paper=svg('svg',{viewBox:'0 0 228 134',class:'tc-page','aria-hidden':'true'});
  const white='#fff',ink='#202b40',gray='#c5cfdc';
  const path=(d,fill,stroke='none',width=1)=>svg('path',{d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round','stroke-linecap':'round'},paper);
  const rect=(x,y,width,height,fill,rx=0)=>svg('rect',{x,y,width,height,fill,rx},paper);
  const dot=(cx,cy,r,fill)=>svg('circle',{cx,cy,r,fill},paper);
  function text(str,x,y,size,fill=ink,weight=650){
    svg('text',{x,y,'font-size':size,'font-weight':weight,fill},paper).textContent=str;
  }
  function rules(x,y,lengths){
    lengths.forEach((len,i)=>rect(x,y+i*6,len,2.3,gray,1));
  }
  function grid(rows,x,y,w,h,color,soft){
    const cols=rows[0].length,cw=w/cols,rh=h/rows.length;
    rect(x,y,w,h,white);
    rows.forEach((row,i)=>{
      const top=y+rh*i;
      if(i===0||i%2===0)rect(x,top,w,rh,i===0?color:soft);
      row.forEach((value,j)=>{
        const left=x+cw*j,body=String(value||'');
        if(!body)return;
        if(body.length*3.25<cw-3)text(body,left+3,top+rh/2+2,5.3,i?ink:white,600);
        else rect(left+4,top+rh/2-1,Math.min(cw-8,body.length*1.6),2,i?gray:white,1);
      });
    });
    for(let i=0;i<=cols;i++)rect(x+cw*i,y,.6,h,'#a7b7ca');
    for(let i=1;i<=rows.length;i++)rect(x,y+rh*i,w,.55,'#bdcadb');
  }
  if(item.kind==='pptx'){
    const [slide]=data.slides;
    rect(0,0,228,134,'#fff9ed');
    path('M176 0Q87 67 164 134H228V0Z','#ffcf8c');
    path('M210 0Q121 63 199 134H228V0Z','#ef7844');
    dot(174,67,37,'#173a4e');
    path('M157 52a17 17 0 1 1 29 12q-6 6-6 11h-13q0-6-7-12a17 17 0 0 1-3-11','#ffe078','#fff4be',1.8);
    path('M171 74l-5-19 7 5 8-5-5 19','none','#d57624',2);
    path('M167 80h13m-12 5h11m-8 5h5','none',white,2.7);
    path('M173 33v-6M148 41l-5-5m54 5 5-5m-2 21h7m-66 0h6','none','#ffc964',2);
    rect(14,18,22,3,'#e87432',1.5);
    text(t('ĐIỆN HỌC','ELECTRICITY'),14,35,7,'#a14720',800);
    text(slide.title,14,59,15.4,ink,800);
    const words=slide.body.split(' '),half=Math.ceil(words.length/2);
    text(words.slice(0,half).join(' '),14,77,7.3);
    text(words.slice(half).join(' '),14,87,7.3);
    text('U = R · I',14,116,10,'#a14720',800);
    for(let i=0;i<data.slides.length;i++)dot(82+8*i,112,2,i?'#e6d7c3':'#dd6829');
  }else if(item.kind==='xlsx'){
    const {rows}=data,grade=rows[0].length===6,check=rows[0].includes(t('Đã kiểm tra','Checked'));
    const accent=grade?'#137456':check?'#13745e':rows.length===3?'#246481':'#117565';
    const soft=grade?'#ddf5ea':'#e7f5f2';
    rect(0,0,228,134,white);
    rect(0,0,228,38,soft);
    rect(0,0,6,38,accent);
    text(item.name,13,24,item.name.length>23?10:13,accent,800);
    for(let n=0;n<4;n++){
      const height=[8,16,13,23][n];
      rect(185+n*8,31-height,5,height,[accent,'#62b09c','#efb746',accent][n],1);
    }
    rows[0].forEach((_,i)=>text(String.fromCharCode(65+i),17+i*197/rows[0].length,49,5.2,'#708199'));
    rows.forEach((_,i)=>text(i+1,5,56+(i+.5)*72/rows.length,5.5,'#708199'));
    grid(rows,14,53,202,72,accent,soft);
    if(grade)path('M48 89h33v18H48z','none',accent,1.5);
    if(check)for(let i=0;i<4;i++)path('M135 '+(71+i*14.4)+'h7v7h-7z','none',accent);
  }else{
    const blocks=data.blocks||[];
    const headers=blocks.filter(b=>b.tag==='h2').map(b=>b.kids[0]);
    const table=blocks.find(b=>b.tag==='table');
    const questions=blocks.filter(b=>b.tag==='p'&&/^\d+\./.test(b.kids[0]));
    const rows=table?.kids[0].kids.map(row=>row.kids.map(cell=>typeof cell.kids[0]==='string'?cell.kids[0]:''));
    rect(0,0,228,134,white);
    if(questions.length||item.kind==='exam'){
      const purple='#664ca3';
      rect(0,0,228,42,'#eee9fb');
      text(item.name,13,18,11.5,purple,800);
      text(headers[0]||'',13,33,7.5);
      for(let i=0;i<2;i++){
        const y=59+i*39;
        dot(22,y,8,purple);
        text(i+1,20,y+2.7,7.5,white,800);
        rules(37,y-4,[176,80+(questions[i]?.kids[0].length||0)%86]);
        path('M37 '+(y+17)+'h174','none','#b2a6ce').setAttribute('stroke-dasharray','2 3');
      }
    }else if(rows&&headers.length&&rows[0].length===4){
      const sea='#006b73';
      rect(0,0,228,134,'#f8fffe');
      rect(0,0,6,134,sea);
      dot(180,62,39,'#d7f5f0');
      if(rows[0].includes('U (V)')){
        path('M175 43h-20v39h14m22 0h14V43h-22m-8-10v20m8-16v12','none',sea,2);
        rect(169,76,22,12,white);
        path('M169 76h22v12h-22z','none',sea,2);
        text('R',177,85,8,sea,800);
        text('+',165,39,9,sea,800);
        text('−',188,39,9,sea,800);
        text('U = R · I',164,65,8,sea,800);
      }else if(rows[0].includes(t('Bước','Step'))){
        rect(157,36,45,57,white,4);
        path('M157 36h45v57h-45z','none',sea,2);
        rect(167,31,25,9,sea,3);
        for(let i=0;i<3;i++){
          path('M162 '+(52+i*13)+'l3 3 6-7','none',sea,2);
          rect(175,51+i*13,20,2.5,gray,1);
        }
      }else{
        path('M171 29h18m-15 1v21l-21 37q-3 6 3 6h48q6 0 3-6l-21-37V30',white,sea,2);
      path('M158 89l12-21q9-5 18 0l3 1 11 20Z','#22bcae');
      dot(177,77,2.5,white);dot(188,83,3,white);dot(180,59,3,'#7ddfcc');
      }
      path('M152 35h10m-5-5v10m40-20h7m-3-3v6','none','#ea9662',2);
      dot(211,43,3,'#7bd0be');
      text(item.name,16,28,item.name.length>16?10.9:11.7,sea,800);
      text(headers[0],16,46,8.2,ink,700);
      rules(16,53,[107,90]);
      grid(rows,16,73,110,48,sea,'#e4f6f5');
      path('M145 120h68M148 111h49','none',gray,2);
    }else if(rows){
      const navy='#375991';
      rect(12,12,204,27,'#e6f0ff',2);
      text(item.name,20,30,12,navy,800);
      rules(12,45,[130]);
      grid(rows,12,55,204,62,navy,'#eff5fe');
      rules(12,124,[171]);
    }else{
      const blue=headers.length>3?'#843e71':'#234ca7';
      path('M0 0H228V94Q194 49 123 61Q48 69 0 31Z','#edf1ff');
      path('M113 0H228V86C190 46 163 71 113 0Z','#d2dfff');
      path('M159 0H228V43Q171 43 159 0Z','#9dbaff');
      text(item.name,14,26,item.name.length>20?9.5:16,blue,800);
      text(blocks[1]?.kids[0]||'',14,41,5.9);
      path('M152 76q15-5 29 2 15-7 31-2l-3 23q-12-5-28 1-13-6-26-1Z',blue,blue,2);
      path('M156 66q14-5 25 4 13-9 26-4v26q-14-3-26 4-12-7-25-4Z M181 70v26',white,blue,1.5);
      path('M161 72l14 2m-14 4 14 2m-14 4 14 2m12-12 14-2m-14 8 14-2m-14 8 14-2','none','#7f9adc',1.4);
      path('M164 54v-8m-5 4h10m13 5 3-9m7 11 6-5','none','#e59336',2);
      headers.slice(0,3).forEach((heading,i)=>{
        const y=63+26*i;
        text('0'+(i+1),14,y,7,blue,800);
        text(heading,30,y,7.6,ink,780);
        rules(30,y+5,[94+i*6,74-i*3]);
      });
    }
  }
  return paper;
}

export function templateCard(item,onChoose){
  const card=button('',()=>onChoose(item),'template template-card',item.name);
  const art=node('span','tc-preview '+item.kind);
  art.setAttribute('aria-hidden','true');
  art.append(cover(item));
  const info=node('span','tc-meta '+item.kind);
  const icon=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},info);
  svg('path',{d:symbols[item.kind]},icon);
  info.append(modules[item.kind]);
  card.append(art,node('strong','',item.name),info);
  return card;
}
