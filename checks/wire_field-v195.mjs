import assert from "node:assert/strict";
import { wire_fieldPractice, wireField } from "../dist/l3/advanced-bench-practice.js";
const fit=(p,s,x)=>p.apply(s,{type:"fit",part:x}).state; let s=wire_fieldPractice.initial(); for(const x of ["supply","wire","probe","meter"]) s=fit(wire_fieldPractice,s,x);
s=wire_fieldPractice.apply(s,{type:"wire",lead:"red",post:"A"}).state; s=wire_fieldPractice.apply(s,{type:"wire",lead:"black",post:"B"}).state;
s=wire_fieldPractice.apply(s,{type:"start"}).state; s=wire_fieldPractice.apply(s,{type:"finish"}).state; s=wire_fieldPractice.apply(s,{type:"read"}).state;
assert.equal(wireField(s).fieldMicroT.toFixed(3),"20.000"); const row=wire_fieldPractice.measure(s); assert.equal(wire_fieldPractice.validateReading(s,row),true);
let q=wire_fieldPractice.apply(s,{type:"orientationDeg",value:90}).state; assert.equal(wireField(q).fieldMicroT.toFixed(6),"0.000000"); q=wire_fieldPractice.apply(q,{type:"orientationDeg",value:180}).state; assert.equal(wireField(q).fieldMicroT.toFixed(3),"-20.000");
assert.equal(wire_fieldPractice.apply(s,{type:"distanceCm",value:1}).state,undefined); assert.equal(wire_fieldPractice.apply(s,{type:"currentA",value:11}).state,undefined);
console.log("PASS wire-field v195 signed current, angle, bounds and reading validation");
