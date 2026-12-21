import {
  instrument,
  col,
  step,
  running,
  complete,
  start,
  wait,
} from "./measurement-practice.js?v=195";
import { field, op, fail } from "./precision-panel.js?v=193";
const defaults = {
  tank: false,
  probe: false,
  gauge: false,
  filled: false,
  liquid: 1,
  depthCm: 0,
  density: 1000,
  surfaceKPa: 101.3,
  zeroed: false,
  phase: "idle",
  read: false,
};
const densityOf = { 1: 1000, 2: 789, 3: 850 };
export const pressure = (s) => {
  const density = densityOf[s.liquid] ?? s.density,
    h = s.depthCm / 100,
    gauge = h < 0 ? 0 : (density * 9.81 * h) / 1000;
  return {
    depthM: h,
    gaugeKPa: gauge,
    absoluteKPa: s.surfaceKPa + gauge,
    densityKgM3: density,
    surfaceKPa: s.surfaceKPa,
    aboveSurface: h < 0,
  };
};
const valid = (s) =>
  [1, 2, 3].includes(s.liquid) &&
  step(s.depthCm, -5, 60) &&
  step(s.surfaceKPa, 80, 120, 0.1) &&
  (!s.zeroed || (s.tank && s.probe && s.gauge && s.filled)) &&
  (!s.read || complete(s)) &&
  (!(running(s) || complete(s)) || (s.tank && s.probe && s.gauge && s.filled));
function apply(s, a) {
  const clear = (d) => ({ state: { ...s, ...d, phase: "idle", read: false } });
  if (!valid(s) || !a) return fail();
  if (running(s)) {
    if (a.type === "finish") return { state: { ...s, phase: "complete" } };
    return a.type === "stop" ? clear({}) : fail(wait);
  }
  if (a.type === "fit" && ["tank", "probe", "gauge"].includes(a.part))
    return clear({ [a.part]: !s[a.part], zeroed: false });
  if (a.type === "fill" && s.tank)
    return clear({ filled: !s.filled, zeroed: false });
  if (a.type === "liquid" && [1, 2, 3].includes(a.value))
    return clear({ liquid: a.value, filled: false, zeroed: false });
  if (a.type === "depthCm" && step(a.value, -5, 60))
    return { state: { ...s, depthCm: a.value, phase: "idle", read: false } };
  if (a.type === "surfaceKPa" && step(a.value, 80, 120, 0.1))
    return clear({ surfaceKPa: a.value, zeroed: false });
  if (
    a.type === "zero" &&
    s.tank &&
    s.probe &&
    s.gauge &&
    s.filled &&
    s.depthCm === 0
  )
    return { state: { ...s, zeroed: true, read: false } };
  if (a.type === "start" && s.zeroed && s.depthCm >= 0)
    return { state: { ...s, phase: "running", read: false } };
  if (a.type === "read" && complete(s)) return { state: { ...s, read: true } };
  if (a.type === "reset") return clear({});
  return fail();
}
const guide = (s, fmt, str) =>
  !s.tank
    ? str("Lắp bể.", "Fit tank.")
    : !s.probe
      ? str("Lắp đầu dò.", "Fit probe.")
      : !s.gauge
        ? str("Lắp áp kế.", "Fit gauge.")
        : !s.filled
          ? str("Rót chất lỏng.", "Fill liquid.")
          : s.depthCm < 0
            ? str(
                "Đầu dò trên mặt thoáng, không đọc.",
                "Probe above surface, no reading.",
              )
            : !s.zeroed
              ? str("Đưa về 0 và đặt mốc.", "Zero at surface.")
              : str("Đo và đọc áp suất.", "Measure and read pressure.");
export const practice = instrument("pressure", {
  defaults,
  parts: [
    ["tank", "Bể", "Tank"],
    ["probe", "Đầu dò", "Probe"],
    ["gauge", "Áp kế", "Gauge"],
  ],
  valid,
  apply,
  reading: (s) => {
    const p = pressure(s);
    return {
      depthCm: s.depthCm,
      absoluteKPa: Number(p.absoluteKPa.toFixed(3)),
      gaugeKPa: Number(p.gaugeKPa.toFixed(3)),
      densityKgM3: p.densityKgM3,
      surfaceKPa: s.surfaceKPa,
      liquid: s.liquid,
    };
  },
  duration: () => 1200,
  columns: [
    col("depthCm", "Độ sâu", "Depth", "cm"),
    col("absoluteKPa", "Áp suất tuyệt đối", "Absolute pressure", "kPa"),
    col("gaugeKPa", "Áp suất dư", "Gauge pressure", "kPa"),
    col("densityKgM3", "Khối lượng riêng", "Density", "kg/m³"),
    col("surfaceKPa", "Mặt thoáng", "Surface", "kPa"),
    col("liquid", "Chất lỏng", "Liquid"),
  ],
  fields: [
    field("liquid", "Chất lỏng", "Liquid", "", 1, 3, 1, {
      options: [1, 2, 3],
      describe: (v, t) =>
        t(
          v === 1
            ? ["Nước", "Water"]
            : v === 2
              ? ["Etanol", "Ethanol"]
              : ["Dầu", "Oil"],
        ),
    }),
    field("depthCm", "Độ sâu", "Depth", "cm", -5, 60, 1),
    field("surfaceKPa", "Áp suất mặt thoáng", "Surface", "kPa", 80, 120, 0.1),
  ],
  ops: [
    op("fill", "Rót chất lỏng", "Fill"),
    op("zero", "Đặt 0", "Zero"),
    start("Đo", "Start"),
    op("read", "Đọc áp suất", "Read pressure", undefined, {
      below: true,
      main: true,
    }),
  ],
  guide,
  next: (s) =>
    !s.tank
      ? { type: "fit", part: "tank" }
      : !s.probe
        ? { type: "fit", part: "probe" }
        : !s.gauge
          ? { type: "fit", part: "gauge" }
          : !s.filled
            ? { type: "fill" }
            : s.depthCm !== 0 && !s.zeroed
              ? { type: "depthCm", value: 0 }
              : !s.zeroed
                ? { type: "zero" }
                : { type: "start" },
  views: [
    ["tank", "Bể", "Tank"],
    ["probe", "Đầu dò", "Probe"],
    ["gauge", "Áp kế", "Gauge"],
    ["monitor", "Đồ thị", "Graph"],
  ],
  formula: "p_abs = p_surface + ρgh",
  values: (s, fmt, str) => [
    ["h", s.depthCm + " cm"],
    ["p dư", s.read ? fmt(pressure(s).gaugeKPa, 3) + " kPa" : "—"],
    ["p tuyệt đối", s.read ? fmt(pressure(s).absoluteKPa, 3) + " kPa" : "—"],
  ],
});
practice.sessionKey = "quanh-practice-pressure-precision-v1";
export const hydroPractice = practice;

export const pressurePractice = practice;
