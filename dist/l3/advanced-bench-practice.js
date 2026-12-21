import {
  instrument,
  col,
  step,
  start,
  complete,
  running,
  wait,
} from "./measurement-practice.js?v=195";
import { field, port, op, msg, fail } from "./precision-panel.js?v=193";
const c = 299792458,
  e = 1.602176634e-19,
  h = 6.62607015e-34;
const base = (id, defaults, parts, fields, columns, formula, limit, helper) => {
  const missing = (s) => {
    for (const [k, vi, en] of parts)
      if (!s[k]) return [vi + " chưa lắp.", en + " is not fitted."];
    if (Object.hasOwn(s, "red") && (!s.red || !s.black))
      return ["Chưa nối đủ dây.", "Connect both leads."];
    return null;
  };
  const valid = (s) =>
    Object.keys(defaults).every((k) => Object.hasOwn(s, k)) &&
    ["idle", "running", "complete"].includes(s.phase) &&
    (!s.read || complete(s)) &&
    fields.every((f) => step(s[f[0]], f[4], f[5], f[6])) &&
    (!(running(s) || complete(s)) || !missing(s));
  const apply = (s, a) => {
    const clear = (d) => ({
      state: { ...s, ...d, phase: "idle", read: false },
    });
    if (running(s))
      return a.type === "finish"
        ? { state: { ...s, phase: "complete" } }
        : a.type === "stop"
          ? clear({})
          : fail(wait);
    if (a.type === "fit" && parts.some((p) => p[0] === a.part))
      return clear({ [a.part]: !s[a.part] });
    if (
      a.type === "wire" &&
      ["red", "black"].includes(a.lead) &&
      ["A", "B", "P", "N", null].includes(a.post) &&
      (a.post === null || s[a.lead === "red" ? "black" : "red"] !== a.post)
    )
      return clear({ [a.lead]: a.post });
    if (fields.some((f) => f[0] === a.type)) {
      const f = fields.find((f) => f[0] === a.type);
      if (step(a.value, f[4], f[5], f[6])) return clear({ [a.type]: a.value });
    }
    if (a.type === "start") {
      const m = missing(s);
      if (m) return fail(m);
      if (!helper.ready(s)) return fail(helper.block);
      return { state: { ...s, phase: "running" } };
    }
    if (a.type === "read")
      return complete(s) ? { state: { ...s, read: true } } : fail(wait);
    if (a.type === "reset") return clear({});
    return fail();
  };
  const terminals = id === "wire_field" ? ["A", "B"] : ["P", "N"];
  const ports = ["red", "black"].map((leadId, i) =>
    port(
      leadId,
      i ? "Đen" : "Đỏ",
      i ? "Black" : "Red",
      terminals[i],
      (post) => ({ type: "wire", lead: leadId, post }),
      terminals,
    ),
  );
  const practice = instrument(id, {
    defaults,
    parts,
    ports,
    valid,
    apply,
    reading: (s) => (s.read ? helper.measure(s) : null),
    duration: () => 1150,
    columns,
    fields: fields.map((f) => field(...f)),
    ops: [
      start("Bắt đầu đo", "Start measurement"),
      op("read", "Đọc số đo", "Read measurement", undefined, {
        below: true,
        main: true,
      }),
    ],
    views: parts,
    formula,
    limit,
    guide: (s, fmt, str) =>
      missing(s)
        ? str(...missing(s))
        : running(s)
          ? str("Đang đo, chờ ổn định.", "Measuring, wait.")
          : complete(s)
            ? str(
                ...(s.read
                  ? msg.ready
                  : ["Đã ổn định, bấm Đọc.", "Stable, press Read."]),
              )
            : str("Bấm Bắt đầu đo.", "Press Start."),
  });
  return { practice, apply, valid };
};
const photoDefaults = {
  lamp: false,
  cell: false,
  meter: false,
  red: null,
  black: null,
  wavelengthNm: 400,
  workFunction: 2,
  stoppingV: 0,
  phase: "idle",
  read: false,
};
export const photoelectric = (s) => {
  const k = 1239.841984 / s.wavelengthNm - s.workFunction;
  return {
    k,
    thresholdNm: 1239.841984 / s.workFunction,
    emitted: k > 0,
    stoppingV: s.stoppingV,
    stoppingTargetV: Math.max(0, Math.ceil(Math.max(0, k) * 100 - 1e-9) / 100),
  };
};
const photo = base(
  "photoelectric",
  photoDefaults,
  [
    ["lamp", "Đèn", "Lamp"],
    ["cell", "Tế bào", "Cell"],
    ["meter", "Vôn kế", "Meter"],
  ],
  [
    ["wavelengthNm", "Bước sóng", "Wavelength", "nm", 200, 800, 10],
    ["workFunction", "Công thoát", "Work function", "eV", 1, 5, 0.1],
    ["stoppingV", "Thế hãm", "Stopping voltage", "V", 0, 10, 0.01],
  ],
  [
    col("wavelengthNm", "λ", "Wavelength", "nm"),
    col("workFunction", "A", "Work function", "eV"),
    col("kineticEv", "Kmax", "Kmax", "eV"),
    col("stoppingV", "Us", "Stopping voltage", "V"),
    col("thresholdNm", "λ0", "Threshold", "nm"),
  ],
  "Kmax = hc/λ − A = eUs",
  ["Mô hình tế bào lí tưởng.", "Ideal photocell."],
  {
    ready: (s) =>
      photoelectric(s).emitted &&
      s.red === "P" &&
      s.black === "N" &&
      s.stoppingV === photoelectric(s).stoppingTargetV,
    block: [
      "Photon chưa đủ năng lượng, sai cực hoặc thế hãm chưa khớp Kmax.",
      "Below threshold, wrong polarity, or stopping voltage does not match Kmax.",
    ],
    measure: (s) => ({
      wavelengthNm: s.wavelengthNm,
      workFunction: s.workFunction,
      stoppingV: s.stoppingV,
      kineticEv: +photoelectric(s).k.toFixed(4),
      thresholdNm: +photoelectric(s).thresholdNm.toFixed(2),
    }),
  },
);
export const photoelectricPractice = photo.practice;
photo.practice.sessionKey = "quanh-practice-photoelectric-precision-v1";
const planckDefaults = {
  led: false,
  supply: false,
  meter: false,
  red: null,
  black: null,
  wavelengthNm: 590,
  voltageV: 0,
  phase: "idle",
  read: false,
};
export const planckThreshold = (wavelengthNm) => (2.1 * 590) / wavelengthNm;
export const planckTargetV = (wavelengthNm) => Math.ceil(planckThreshold(wavelengthNm) * 100 - 1e-9) / 100;
export const planck = (s) => ({
  h: (e * s.voltageV * s.wavelengthNm * 1e-9) / c,
  energyEv: s.voltageV,
  lit: s.voltageV >= planckTargetV(s.wavelengthNm),
});
const pl = base(
  "planck_led",
  planckDefaults,
  [
    ["led", "Bảng LED", "LED board"],
    ["supply", "Nguồn", "Supply"],
    ["meter", "Vôn kế", "Meter"],
  ],
  [
    ["wavelengthNm", "λ", "Wavelength", "nm", 430, 680, 10],
    ["voltageV", "U", "Voltage", "V", 0, 4, 0.01],
  ],
  [
    col("wavelengthNm", "λ", "Wavelength", "nm"),
    col("voltageV", "U", "Voltage", "V"),
    col("planck", "h", "Planck constant", "10⁻³⁴ J·s"),
    col("energyEv", "E", "Photon energy", "eV"),
  ],
  "h = eUλ/c",
  ["Đo điện áp vừa làm LED sáng.", "Measure voltage at first light."],
  {
    ready: (s) =>
      s.red === "P" &&
      s.black === "N" &&
      s.voltageV >= planckTargetV(s.wavelengthNm),
    block: ["LED chưa vừa ngưỡng sáng.", "LED is below light threshold."],
    measure: (s) => ({
      wavelengthNm: s.wavelengthNm,
      voltageV: s.voltageV,
      planck: +(planck(s).h * 1e34).toFixed(4),
      energyEv: s.voltageV,
    }),
  },
);
export const planck_ledPractice = pl.practice;
const wfDefaults = {
  supply: false,
  wire: false,
  probe: false,
  meter: false,
  red: null,
  black: null,
  currentA: 5,
  distanceCm: 5,
  orientationDeg: 0,
  phase: "idle",
  read: false,
};
export const wireField = (s) => {
  const b =
    ((20 * s.currentA) / s.distanceCm) *
    Math.cos((s.orientationDeg * Math.PI) / 180);
  return { fieldMicroT: b, brMicroTcm: b * s.distanceCm };
};
const wf = base(
  "wire_field",
  wfDefaults,
  [
    ["supply", "Nguồn", "Supply"],
    ["wire", "Dây", "Wire"],
    ["probe", "Đầu dò", "Probe"],
    ["meter", "Từ kế", "Meter"],
  ],
  [
    ["currentA", "I", "Current", "A", -10, 10, 0.5],
    ["distanceCm", "r", "Distance", "cm", 2, 20, 0.5],
    ["orientationDeg", "α", "Angle", "°", 0, 180, 5],
  ],
  [
    col("currentA", "I", "Current", "A"),
    col("distanceCm", "r", "Distance", "cm"),
    col("orientationDeg", "α", "Angle", "°"),
    col("fieldMicroT", "B", "Field", "µT"),
    col("brMicroTcm", "Br", "B·r", "µT·cm"),
  ],
  "B = μ₀I cosα/(2πr)",
  ["Dây thẳng dài, bỏ qua nền.", "Long straight wire."],
  {
    ready: (s) => s.red === "A" && s.black === "B",
    block: ["Sai cọc A/B.", "Wrong A/B posts."],
    measure: (s) => ({ ...wireField(s), currentA: s.currentA, distanceCm:s.distanceCm, orientationDeg:s.orientationDeg }),
  },
);
export const wire_fieldPractice = wf.practice;
wire_fieldPractice.sessionKey = "quanh-practice-wire_field-precision-v1";
