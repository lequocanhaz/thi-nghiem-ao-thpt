import assert from 'node:assert/strict';
import {columnStatistics,linearRegression,numberValue} from '../dist/office/sheets-stats.js';

const rows=[
  ['Giá trị','Ghi chú'],
  ['1,5','đầu'],
  ['2.5','giữa'],
  ['-4',''],
  ['','bỏ qua'],
  ['không phải số',''],
  ['1e1','mũ']
];

assert.deepEqual(columnStatistics(rows,0),{
  count:4,sum:10,mean:2.5,min:-4,max:10
});
assert.deepEqual(columnStatistics(rows,1),{count:0,sum:0,mean:null,min:null,max:null});
assert.deepEqual(columnStatistics([[''],['  ']],0),{count:0,sum:0,mean:null,min:null,max:null});
assert.deepEqual(columnStatistics([['1'],['2']],4),{count:0,sum:0,mean:null,min:null,max:null});
assert.equal(columnStatistics([['Infinity'],['NaN']],0).count,0);
assert.equal(numberValue('1.234,56'),1234.56);
assert.equal(numberValue('1,234.56'),1234.56);
assert.deepEqual(linearRegression([{x:0,y:1},{x:1,y:3},{x:2,y:5}]),{
  count:3,slope:2,intercept:1,r2:1,residualRms:0
});
assert.equal(linearRegression([{x:1,y:1},{x:1,y:2}]).slope,null);
console.log('PASS Office Sheets statistics: numeric count, sum, mean, min, max, locale decimal and empty/text handling');
