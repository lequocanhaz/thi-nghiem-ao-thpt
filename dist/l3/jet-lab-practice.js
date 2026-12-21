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
const g = 9.81,
  H = 0.3,
  defaults = {
    tap: false,
    cup: false,
    ruler: false,
    water: false,
    open: false,
    areaMm2: 10,
    hCm: 30,
    cupXcm: 60,
    collectTime: 5,
    phase: "idle",
    volumeMl: 0,
    read: false,
  };
export const jet = (s) => {
  const h = s.hCm / 100,
    v = Math.sqrt(2 * g * h),
    range = v * Math.sqrt((2 * H) / g),
    Q = s.areaMm2 * 1e-6 * v;
  return {
    hM: h,
    velocityMPS: v,
    rangeM: range,
    areaM2: s.areaMm2 * 1e-6,
    flowM3S: Q,
    flowMlS: Q * 1e6,
    catchErrorM: s.cupXcm / 100 - range,
    catchRadiusM: 0.05,
  };
};
const valid = (s) =>
  step(s.areaMm2, 5, 20) &&
  step(s.hCm, 5, 60) &&
  step(s.cupXcm, 0, 95) &&
  step(s.collectTime, 1, 10) &&
  (!s.open || s.water) &&
  (!s.phase ||
    s.phase === "idle" ||
    (s.tap && s.cup && s.ruler && s.water && s.open)) &&
  s.volumeMl ===
    (complete(s) ? Number((jet(s).flowMlS * s.collectTime).toFixed(3)) : 0) &&
  (!s.read || complete(s));
const aligned = (s) => Math.abs(jet(s).catchErrorM) <= 0.05;
function apply(s, a) {
  const clear = (d) => ({
    state: { ...s, ...d, phase: "idle", read: false, volumeMl: 0 },
  });
  if (!valid(s) || !a) return fail();
  if (running(s)) {
    if (a.type === "finish")
      return {
        state: {
          ...s,
          phase: "complete",
          volumeMl: Number((jet(s).flowMlS * s.collectTime).toFixed(3)),
        },
      };
    return a.type === "stop" ? clear({}) : fail(wait);
  }
  if (a.type === "fit" && ["tap", "cup", "ruler"].includes(a.part))
    return clear({ [a.part]: !s[a.part], open: false });
  if (a.type === "water" && s.tap)
    return clear({ water: !s.water, open: false });
  if (a.type === "open" && s.tap && s.water)
    return { state: { ...s, open: !s.open, read: false, phase: "idle" } };
  if (a.type === "areaMm2" && step(a.value, 5, 20))
    return clear({ areaMm2: a.value });
  if (a.type === "hCm" && step(a.value, 5, 60)) return clear({ hCm: a.value });
  if (a.type === "cupXcm" && step(a.value, 0, 95))
    return clear({ cupXcm: a.value });
  if (a.type === "collectTime" && step(a.value, 1, 10))
    return clear({ collectTime: a.value });
  if (a.type === "start") {
    if (!s.tap || !s.cup || !s.ruler || !s.water || !s.open)
      return fail([
        "Lắp đủ thiết bị, cấp nước và mở van.",
        "Fit equipment, fill water and open valve.",
      ]);
    if (!aligned(s))
      return fail([
        "Căn cốc vào tia nước trước khi hứng.",
        "Align the cup with the jet before collecting.",
      ]);
    if (jet(s).flowMlS * s.collectTime > 500)
      return fail([
        "Cốc sẽ tràn. Giảm diện tích vòi hoặc thời gian.",
        "The cup would overflow. Reduce nozzle area or time.",
      ]);
    return { state: { ...s, phase: "running", read: false, volumeMl: 0 } };
  }
  if (a.type === "read" && complete(s)) return { state: { ...s, read: true } };
  if (a.type === "reset") return clear({});
  return fail();
}
const guide = (s, fmt, str) =>
  !s.tap
    ? str("Lắp vòi.", "Fit nozzle.")
    : !s.cup
      ? str("Đặt cốc.", "Place cup.")
      : !s.ruler
        ? str("Đặt thước.", "Fit ruler.")
        : !s.water
          ? str("Cấp nước.", "Fill water.")
          : !s.open
            ? str("Mở van.", "Open valve.")
            : !aligned(s)
              ? str("Căn cốc vào tia.", "Align cup with jet.")
              : str(
                  "Hứng nước rồi đọc thể tích.",
                  "Collect water and read volume.",
                );
export const practice = instrument("torricelli", {
  defaults,
  parts: [
    ["tap", "Vòi", "Nozzle"],
    ["cup", "Cốc hứng", "Cup"],
    ["ruler", "Thước", "Ruler"],
  ],
  valid,
  apply,
  reading: (s) => {
    const o = jet(s);
    return {
      hCm: s.hCm,
      areaMm2: s.areaMm2,
      velocityMPS: Number(o.velocityMPS.toFixed(4)),
      rangeM: Number(o.rangeM.toFixed(4)),
      flowMlS: Number(o.flowMlS.toFixed(3)),
      volumeMl: s.volumeMl,
      collectTime: s.collectTime,
    };
  },
  duration: (s) => s.collectTime * 300,
  columns: [
    col("hCm", "Cột áp", "Head", "cm"),
    col("areaMm2", "Diện tích vòi", "Nozzle area", "mm²"),
    col("velocityMPS", "Vận tốc", "Velocity", "m/s"),
    col("rangeM", "Tầm xa", "Range", "m"),
    col("flowMlS", "Lưu lượng Q", "Flow Q", "mL/s"),
    col("volumeMl", "Thể tích", "Volume", "mL"),
    col("collectTime", "Thời gian", "Time", "s"),
  ],
  fields: [
    field("hCm", "Cột áp", "Head", "cm", 5, 60, 1),
    field("areaMm2", "Diện tích vòi", "Nozzle area", "mm²", 5, 20, 1),
    field("cupXcm", "Vị trí cốc", "Cup position", "cm", 0, 95, 1),
    field("collectTime", "Thời gian", "Time", "s", 1, 10, 1),
  ],
  ops: [
    op("water", "Cấp nước", "Fill"),
    op("open", "Mở van", "Open"),
    start("Bắt đầu hứng", "Start"),
    op("read", "Đọc thể tích", "Read volume", undefined, {
      below: true,
      main: true,
    }),
  ],
  guide,
  next: (s) =>
    !s.tap
      ? { type: "fit", part: "tap" }
      : !s.cup
        ? { type: "fit", part: "cup" }
        : !s.ruler
          ? { type: "fit", part: "ruler" }
          : !s.water
            ? { type: "water" }
            : !s.open
              ? { type: "open" }
              : { type: "start" },
  views: [
    ["tap", "Vòi", "Nozzle"],
    ["cup", "Cốc", "Cup"],
    ["ruler", "Thước", "Ruler"],
    ["monitor", "Đồ thị", "Graph"],
  ],
  formula: "v = √(2gh), Q = Sv, R = v√(2H/g)",
  values: (s, fmt, str) => [
    ["h", s.hCm + " cm"],
    ["Q", s.read ? fmt(jet(s).flowMlS, 3) + " mL/s" : "—"],
    ["V", s.read ? fmt(s.volumeMl, 1) + " mL" : "—"],
  ],
});
practice.sessionKey = "quanh-practice-torricelli-precision-v1";
export const torricelliPractice = practice;
