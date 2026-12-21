import {
  createPracticeSession,
  parsePracticeSession,
  serializePracticeSession,
} from "../dist/l3/practice-session.js";
import assert from "node:assert/strict";
import { practice, pressure } from "../dist/l3/hydro-lab-practice.js";
let s = practice.initial();
assert.ok(practice.validate(s));
for (const part of ["tank", "probe", "gauge"])
  s = practice.apply(s, { type: "fit", part }).state;
s = practice.apply(s, { type: "fill" }).state;
s = practice.apply(s, { type: "zero" }).state;
s = practice.apply(s, { type: "depthCm", value: 20 }).state;
s = practice.apply(s, { type: "depthCm", value: 0 }).state;
s = practice.apply(s, { type: "zero" }).state;
s = practice.apply(s, { type: "depthCm", value: 20 }).state;
s = practice.apply(s, { type: "start" }).state;
s = practice.apply(s, { type: "finish" }).state;
s = practice.apply(s, { type: "read" }).state;
assert.equal(pressure(s).gaugeKPa.toFixed(3), "1.962");
assert.ok(practice.measure(s).absoluteKPa > 101);
assert.equal(
  practice.validate({ ...s, gauge: false, phase: "running" }),
  false,
);
assert.equal(
  practice.apply(s, { type: "surfaceKPa", value: 100 }).state.zeroed,
  false,
);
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
assert.equal(practice.apply(s, { type: "reset" }).state.read, false);
console.log("PASS Pressure v195 hydrostatics and zero lock");
