import {
  createPracticeSession,
  parsePracticeSession,
  serializePracticeSession,
} from "../dist/l3/practice-session.js";
import assert from "node:assert/strict";
import { practice, jet } from "../dist/l3/jet-lab-practice.js";
let s = practice.initial();
assert.ok(practice.validate(s));
for (const part of ["tap", "cup", "ruler"])
  s = practice.apply(s, { type: "fit", part }).state;
s = practice.apply(s, { type: "water" }).state;
s = practice.apply(s, { type: "open" }).state;
assert.equal(jet(s).velocityMPS.toFixed(3), "2.426");
s = practice.apply(s, { type: "start" }).state;
s = practice.apply(s, { type: "finish" }).state;
s = practice.apply(s, { type: "read" }).state;
assert.ok(practice.measure(s).volumeMl > 0);
assert.equal(practice.validate({ ...s, hCm: 4 }), false);
assert.equal(practice.validate({ ...s, tap: false, phase: "running" }), false);
const se = createPracticeSession(practice);
se.runs[0].state = s;
se.runs[0].readings = [
  {
    recordedAt: "2026-12-20T00:00:00.000Z",
    state: s,
    values: practice.measure(s),
  },
];
assert.deepEqual(
  parsePracticeSession(serializePracticeSession(se), practice),
  se,
);
assert.equal(practice.apply(s, { type: "reset" }).state.volumeMl, 0);
console.log("PASS Torricelli v195 physics and run");
