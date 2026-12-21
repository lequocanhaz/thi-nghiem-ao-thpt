import assert from 'node:assert/strict';
import {numericPairs} from '../dist/office/sheets-graph.js';

const rows=[['Độ dãn (m)','Lực (N)'],['0,10','2'],['0.20','4,1'],['bỏ qua','8'],['0.40','không phải số'],['0.50','10']];
assert.deepEqual(numericPairs(rows,0,1),[
  {x:0.1,y:2,row:2},{x:0.2,y:4.1,row:3},{x:0.5,y:10,row:6}
]);
assert.deepEqual(numericPairs([['1','2'],['3','4']],0,1,{header:false}),[
  {x:1,y:2,row:1},{x:3,y:4,row:2}
]);
assert.deepEqual(numericPairs(rows,2,1),[]);
console.log('PASS Office Sheets graph data: numeric pairs, locale decimals, invalid rows and header handling');
