import {collectionEntries,selectionInfo} from '../dist/library-selection-v77.js';
// Build crawlable, script-independent entry pages from the existing catalog.
// Follow the canonical already selected on main. This generator neither changes
// domain configuration nor claims DNS/HTTPS has been verified.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {experiments} from '../dist/experiments.js';
import {experiments as classroomCatalog} from '../dist/practice-catalog.js';
import {dictionaries} from '../dist/i18n.js';
import {precisionEntries} from '../dist/precision-entries.js';
import {formulaCatalog} from '../dist/formula-catalog.js';
import katex from 'katex';

export const siteURL=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').match(/<link rel="canonical" href="([^"]+)"/)?.[1];
if(!['https://physicslab.tech/','https://lequocanhaz.github.io/thi-nghiem-ao-thpt/'].includes(siteURL))throw new Error('Review the canonical domain before generating discovery pages');
const root=new URL('../dist/',import.meta.url);
const pages=experiments.concat(classroomCatalog.filter(e=>e.standalone));
// A crawlable page must never advertise an image that is absent from the
// published tree. New benches can ship before their optional cover render.
// Use the existing branded fallback until a dedicated preview is generated.
const previewURL=e=>{
 const candidate=e?.id==='venturi'?'previews/v199/venturi.webp':e?.standalone?'previews/v197/'+e.id+'.webp':`previews/v193/${e?.id}.webp`;
 return fs.existsSync(new URL(candidate,root))?candidate:'video/black-hole.webp';
};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const url=path=>new URL(path,siteURL).href;
export function discoveryPage(e){
 const bench=precisionEntries[e.id];
 if(bench)e=classroomCatalog.find(entry=>entry.id===e.id);
 const path=`experiments/${e.id}.html`,title=`${e.shortTitle} · Vật lí ${e.grade} | Quanh Lab`;
 const description=e.description,status=selectionInfo(e.id);
 const notice=status.kind==='needs-work'?`<aside class="note" aria-label="Cần hoàn thiện"><strong>Cần hoàn thiện</strong><p>${esc(status.reason)}</p><a href="../#library">Về thư viện</a></aside>`:'';
 const data={'@context':'https://schema.org','@type':'LearningResource',name:e.title,description,url:url(path),inLanguage:'vi',educationalLevel:`Lớp ${e.grade}`,learningResourceType:'Thí nghiệm Vật lí tương tác',isAccessibleForFree:true,about:{'@type':'Thing',name:e.topic},publisher:{'@type':'Organization',name:'Quanh Lab'}};
 const formula=katex.renderToString(bench?.latex??formulaCatalog[e.id],{throwOnError:true,trust:false,strict:'ignore',output:'htmlAndMathml',displayMode:true});
 return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url(path)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Quanh Lab"><meta property="og:locale" content="vi_VN"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url(path)}"><meta property="og:image" content="${url(previewURL(e))}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="../brand/quanh-mark.svg?v=173" type="image/svg+xml"><link rel="stylesheet" href="../vendor/katex/katex.min.css?v=48"><link rel="stylesheet" href="../product.css?v=173"><script type="application/ld+json">${json(data)}</script></head>
<body><a class="skip" href="#content">Đến nội dung</a><header><a class="wordmark" href="../"><img src="../brand/quanh-mark.svg?v=173" width="44" height="40" alt="">QUANH <b>LAB</b></a><nav aria-label="Điều hướng"><a href="../#library">Thư viện</a><a href="../books.html">Sách giáo khoa</a><a href="../about.html">Giới thiệu</a></nav></header>
<main id="content"><a class="back" href="./">← Danh mục thí nghiệm</a><p class="eyebrow">Lớp ${e.grade} · ${esc(e.topic)}</p><h1>${esc(e.title)}</h1>${notice}<p class="lead">${esc(description)}</p><p class="english-title" lang="en">${esc(bench?.name?.[1]??dictionaries['en-US'].experiments[e.id].title)}</p><a class="button" href="../#lab/${e.id}">Mở thí nghiệm tương tác <span aria-hidden="true">↗</span></a>
<section aria-labelledby="relationship"><h2 id="relationship">Quan hệ khảo sát</h2><div class="formula" tabindex="0" role="region" aria-label="Công thức khảo sát">${formula}</div><p>${esc(e.theory)}</p></section><section aria-labelledby="conditions"><h2 id="conditions">Điều kiện mô hình</h2><p>${esc(e.limit)}</p></section><section aria-labelledby="procedure"><h2 id="procedure">Gợi ý khảo sát</h2><ol>${e.tasks.map(task=>`<li>${esc(task)}</li>`).join('')}</ol></section><p class="note">Mở không gian tương tác để thay tham số, quan sát mô hình, ghi số liệu và xem đồ thị. Phiên thí nghiệm được lưu trên thiết bị đang dùng.</p></main><footer><a href="../about.html">Quanh Lab · Lê Quốc Anh</a><a href="../#sources">Nguồn học liệu</a><a href="../about.html#rights">Thông tin tài nguyên</a></footer></body></html>\n`;
}
export function catalogPage(){
 const entries=collectionEntries(classroomCatalog,'all');
 // Earlier classroom-only labs without a static page link directly to the bench.
 const staticIds=new Set(pages.map(e=>e.id));
 const href=id=>staticIds.has(id)?`${id}.html`:`../#lab/${id}`;
 const grades=[10,11,12];
 const list=items=>`<ul class="catalog-list">${items.map(e=>`<li><a href="${href(e.id)}"><span>${esc(e.title)}</span><small>Lớp ${e.grade} · ${esc(e.topic)}${selectionInfo(e.id).kind==='needs-work'?' · Cần hoàn thiện':''}</small><span aria-hidden="true">↗</span></a></li>`).join('')}</ul>`;
 const title='Thư viện thí nghiệm Vật lí | Quanh Lab';
 const sections=grades.map(grade=>`<section id="grade-${grade}"><h2>Vật lí ${grade}</h2>${list(entries.filter(e=>e.grade===grade))}</section>`).join('\n');
 return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title}</title><meta name="description" content="Tra cứu thí nghiệm Vật lí lớp 10, 11 và 12 theo chủ đề. Xem công thức, điều kiện mô hình và mở từng thí nghiệm tương tác."><link rel="canonical" href="${url('experiments/')}"><link rel="icon" href="../brand/quanh-mark.svg?v=173" type="image/svg+xml"><link rel="stylesheet" href="../product.css?v=173"></head>
<body><a class="skip" href="#content">Đến nội dung</a><header><a class="wordmark" href="../"><img src="../brand/quanh-mark.svg?v=173" width="44" height="40" alt="">QUANH <b>LAB</b></a><nav aria-label="Điều hướng"><a href="../#library">Tìm thí nghiệm</a><a href="../books.html">Sách giáo khoa</a></nav></header>
<main id="content"><h1>Thư viện thí nghiệm Vật lí</h1>
${sections}</main><footer><a href="../about.html">Giới thiệu Quanh Lab</a><a href="../#sources">Nguồn học liệu</a></footer></body></html>\n`;
}
export function sitemap(){
 const paths=[...new Set(['','books.html','about.html','about-en.html','experiments/',...collectionEntries(pages,'all').map(e=>`experiments/${e.id}.html`)])];
 return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(path=>`  <url><loc>${esc(url(path))}</loc></url>`).join('\n')}\n</urlset>\n`;
}
export function buildDiscoveryPages(){
 fs.mkdirSync(new URL('experiments/',root),{recursive:true});
 for(const e of pages)fs.writeFileSync(new URL(`experiments/${e.id}.html`,root),discoveryPage(e));
 fs.writeFileSync(new URL('experiments/index.html',root),catalogPage());
 fs.writeFileSync(new URL('sitemap.xml',root),sitemap());
 // This project is below a shared github.io host. Only the host root can serve
 // /robots.txt; do not pretend a project-subpath robots file controls crawlers.
 console.log(`Generated ${pages.length} entry pages, one catalog and a sitemap. No scientific records were changed.`);
}
if(process.argv[1]===fileURLToPath(import.meta.url))buildDiscoveryPages();
