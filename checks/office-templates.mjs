// Run with node checks/office-templates.mjs. This checks data, not browser rendering.
import assert from 'node:assert/strict';
import {templates} from '../dist/office/templates.js';
import {sanitize, textOf, forWord} from '../dist/office/document.js';
import {limits} from '../dist/office/ooxml.js';

const names=[
  'Giáo án','Kế hoạch bài dạy','Phiếu học tập','Đề kiểm tra thường xuyên',
  'Đề kiểm tra giữa kì','Đề kiểm tra cuối kì','Ma trận đề thi','Bản đặc tả',
  'Đáp án và hướng dẫn chấm','Báo cáo thực hành','Báo cáo thí nghiệm',
  'Báo cáo nghiên cứu khoa học','Bài giảng PowerPoint','Bảng điểm',
  'Phiếu đánh giá','Rubric','Bảng kiểm','Kế hoạch nghiên cứu'
];

globalThis.document={documentElement:{lang:'vi'}};
const vi=templates();
assert.deepEqual(vi.map(card=>card.name),names);
document.documentElement.lang='en';
const en=templates();
assert.equal(en.length,vi.length);
assert.equal(new Set(en.map(card=>card.name)).size,vi.length);
for(const [i,card] of en.entries()){
  assert.ok(card.name.trim() && card.name!==vi[i].name);
  assert.equal(card.kind,vi[i].kind);
  assert.notDeepEqual(card.create(),vi[i].create());
}

for(const cards of [vi,en]){
  let tables=0;
  for(const {kind,name,create} of cards){
    const data=create(),copy=structuredClone(data);
    if(kind==='docx'){
      assert.deepEqual(sanitize(data),data);
      assert.ok(textOf(data).startsWith(name) && textOf(data).length>80,name);
      assert.equal(forWord(data).unsupported,0);
      for(const table of data.blocks.filter(b=>b.tag==='table')){
        const rows=table.kids[0].kids;
        assert.ok(rows.length>1 && rows[0].kids.length>=2);
        assert.ok(rows.every(row=>row.tag==='tr' && row.kids.length===rows[0].kids.length));
        tables++;
      }
      data.blocks[0].kids[0]='changed';
    }else if(kind==='xlsx'){
      const {rows}=data,cols=rows[0].length;
      assert.ok(rows.length>1 && rows.length<=limits.rows && cols>=2 && cols<=limits.cols);
      assert.ok(rows[0].every(s=>s.trim()));
      assert.ok(rows.every(row=>row.length===cols &&
        row.every(s=>typeof s==='string' && s.length<=limits.cell)));
      rows[0][0]='changed';
    }else{
      assert.equal(kind,'pptx');
      assert.ok(data.slides.length>1 && data.slides.length<=limits.slides);
      for(const {title,body} of data.slides){
        assert.ok(title.trim() && title.length<=limits.title);
        assert.ok(body.trim() && body.length<=limits.body);
      }
      data.slides[0].title='changed';
    }
    assert.deepEqual(create(),copy,'Shared edits in '+name);
  }
  assert.ok(tables>=4);
}
console.log('Office templates: 18 VI + 18 EN, valid editable structures and independent copies.');
