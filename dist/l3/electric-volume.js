import {K, superpose3d} from '../physics.js?v=17';
import {practice as tv} from './electric-tv.js?v=139';
import {validValues} from './practice-session.js?v=139';
import {charge, SOURCE_KEYS, sourceKeys} from './electric-map.js?v=139';
import {mount} from './electric-projector-controls.js?v=140';

// Model units are metres. x and y span the glass, z is height. Only the
// Three.js adapter permutes these axes for its y-up coordinate system.
const columns = [
  ...tv.columns,
  {key: 'ezNPerC', label: ['Thành phần E_z', 'E_z component'], unit: 'N/C'},
  {key: 'probeZM', label: ['Độ cao z của P', 'Height of P'], unit: 'm'},
];
const extra = SOURCE_KEYS.slice(2);
const supported = new Set([...SOURCE_KEYS, 'probe', 'tv', 'volume', 'read', 'aSign', 'bSign', 'aNC', 'bNC']);
const record = o => o !== null && typeof o === 'object' && Object.getPrototypeOf(o) === Object.prototype;
const signed = n => n === 1 || n === -1;
const strength = n => Number.isInteger(n) && n >= 1 && n <= 5;
const validCharge = n => Number.isInteger(n) && strength(Math.abs(n));
const millimetre = n => Number.isFinite(n) && Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-9;
const at = (xM, yM, zM = .15) => ({xM, yM, zM});

function validPosition(p, hasQ = false) {
  return record(p) && Object.keys(p).length === (hasQ ? 4 : 3) && (!hasQ || validCharge(p.q)) &&
    millimetre(p.xM) && Math.abs(p.xM) <= .34 &&
    millimetre(p.yM) && Math.abs(p.yM) <= .18 &&
    millimetre(p.zM) && p.zM >= .01 && p.zM <= .30;
}

function initial() {
  return {
    tv: true, volume: true, read: false, aSign: 1, bSign: -1,
    sourceA: at(-.126, -.032, .12), sourceB: at(.126, .032, .18), probe: at(0, 0, .10),
  };
}

function preset(name) {
  const s = {...initial(), probe: at(0, 0)};
  if (name === 'empty') return {...s, sourceA: null, sourceB: null};
  if (name === 'single' || name === 'negative')
    return {...s, sourceA: at(0, 0), aSign: name === 'single' ? 1 : -1, sourceB: null, probe: at(.05, 0)};
  if (name === 'dipole' || name === 'like')
    return {...s, sourceA: at(-.05, 0), sourceB: at(.05, 0), bSign: name === 'like' ? 1 : -1};
  return null;
}

function separated(state) {
  const sources = sourceKeys(state);
  return sources.every((key, i) => {
    const a = state[key];
    for (let j = 0; j < i; j++) {
      const b = state[sources[j]];
      if (Math.hypot(a.xM - b.xM, a.yM - b.yM, a.zM - b.zM) < .02 - 1e-12) return false;
    }
    return true;
  });
}

function validSetup(s) {
  return record(s) && s.volume === true && s.tv === true && typeof s.read === 'boolean' &&
    Object.keys(s).every(k => supported.has(k)) && signed(s.aSign) && signed(s.bSign) &&
    ['aNC', 'bNC'].every(k => !Object.hasOwn(s, k) || strength(s[k])) &&
    ['sourceA', 'sourceB', 'probe'].every(k => s[k] === null || validPosition(s[k])) &&
    extra.every(k => !Object.hasOwn(s, k) || validPosition(s[k], true)) && separated(s);
}

// Compute displacement in integer millimetres first. Subtracting two decimal
// coordinates in metres directly can put the exact 12 mm limit just below it.
const delta = (a, b) => Math.round((a - b) * 1000) / 1000;

function field(s) {
  const p = s.probe, keys = sourceKeys(s);
  if (!p || !keys.length) return null;
  const sources = keys.map(k => ({
    x: delta(s[k].xM, p.xM), y: delta(s[k].yM, p.yM), z: delta(s[k].zM, p.zM),
    q: charge(s, k) * 1e-9,
  }));
  const sum = superpose3d(sources, 0, 0, 0);
  if (!sum) return null;
  return {
    ex: sum.x, ey: sum.y, ez: sum.z, E: sum.magnitude,
    V: sum.parts.reduce((total, part, i) => total + K * sources[i].q / part.r, 0),
    nearestDistanceM: Math.min(...sum.parts.map(part => part.r)),
    parts: sum.parts.map(({x, y, z}, i) => ({piece: keys[i], ex: x, ey: y, ez: z})),
  };
}

export function sample(state) {
  return validSetup(state) ? field(state) : null;
}

// Signed scalar: positive for repulsion. Vector: force on A due to B in nN.
// The force on B due to A is the negative. Other sources do not enter this pair.
export function pairForce3D(state) {
  if (!validSetup(state) || !state.sourceA || !state.sourceB) return null;
  const {sourceA: a, sourceB: b} = state;
  const dx = delta(a.xM, b.xM), dy = delta(a.yM, b.yM), dz = delta(a.zM, b.zM);
  const r = Math.hypot(dx, dy, dz);
  const nN = K * 1e-9 * charge(state, 'sourceA') * charge(state, 'sourceB') / (r * r);
  return {nN, x: nN * dx / r || 0, y: nN * dy / r || 0, z: nN * dz / r || 0};
}

function validate(state) {
  // Snapshots in historical rows still use the old 2D state definition.
  if (!record(state)) return false;
  if (!Object.hasOwn(state, 'volume')) return tv.validate(state);
  return validSetup(state) && (!state.read || field(state) !== null);
}

function measure(state) {
  const f = sample(state);
  if (!f) return null;
  return {
    nearestDistanceM: Number(f.nearestDistanceM.toFixed(3)),
    fieldNPerC: Math.round(f.E), exNPerC: Math.round(f.ex) || 0,
    eyNPerC: Math.round(f.ey) || 0, ezNPerC: Math.round(f.ez) || 0,
    probeXM: state.probe.xM, probeYM: state.probe.yM, probeZM: state.probe.zM,
    sourceCount: f.parts.length, qA: charge(state, 'sourceA'), qB: charge(state, 'sourceB'),
    potential: Math.round(f.V * 10) / 10 || 0,
  };
}

const invalid = ['Thao tác chưa hợp lệ.', 'Invalid action.'];
const outside = ['Chọn x từ −34 đến 34 cm, y từ −18 đến 18 cm và độ cao z từ 1 đến 30 cm, bước 0,1 cm.',
  'Use x within ±34 cm, y within ±18 cm and height z from 1 to 30 cm in 0.1 cm steps.'];
const crowded = ['Đặt các điện tích cách nhau ít nhất 2 cm.', 'Keep charges at least 2 cm apart.'];
const near = ['Đặt P cách mỗi điện tích ít nhất 1,2 cm.', 'Keep P at least 1.2 cm from each charge.'];

function setCharge(state, piece, q) {
  if (piece === 'sourceA') return {...state, aSign: Math.sign(q), aNC: Math.abs(q)};
  if (piece === 'sourceB') return {...state, bSign: Math.sign(q), bNC: Math.abs(q)};
  return {...state, [piece]: {...state[piece], q}};
}

function apply(state, action) {
  if (!state?.volume || !validate(state) || !action) return {message: invalid};
  const {type, value, piece, point, q, sign} = action;
  if (type === 'preset') {
    const next = preset(value);
    return next ? {state: next} : {message: invalid};
  }
  if (type === 'read-field') {
    if (!state.probe || !sourceKeys(state).length)
      return {message: ['Thêm điện tích và đặt điểm P.', 'Add a charge and place P.']};
    return field(state) ? {state: {...state, read: true}} : {message: near};
  }
  if (piece !== 'probe' && !SOURCE_KEYS.includes(piece)) return {message: invalid};
  const next = {...state, read: false};
  if (type === 'return-piece') {
    if (!state[piece]) return {state};
    if (extra.includes(piece)) delete next[piece];
    else next[piece] = null;
    return {state: next};
  }
  if (type === 'set-strength' || type === 'set-polarity') {
    if (piece === 'probe' || !state[piece]) return {message: invalid};
    const old = charge(state, piece);
    if (type === 'set-strength' ? !strength(value) : !signed(sign)) return {message: invalid};
    const n = type === 'set-strength' ? Math.sign(old) * value : sign * Math.abs(old);
    return {state: n === old ? state : setCharge(next, piece, n)};
  }
  if (type === 'add-charge') {
    if (piece === 'probe' || state[piece] || !validCharge(q)) return {message: invalid};
  } else if (type !== 'place-piece' || (extra.includes(piece) && !state[piece])) {
    return {message: invalid};
  }
  if (!validPosition(point)) return {message: outside};
  if (state[piece] && ['xM', 'yM', 'zM'].every(key => state[piece][key] === point[key])) return {state};
  next[piece] = {...point};
  if (!separated(next)) return {message: crowded};
  if (type === 'add-charge') return {state: setCharge(next, piece, q)};
  if (extra.includes(piece)) next[piece].q = state[piece].q;
  return {state: next};
}

// Lift the editable apparatus as a rigid plane. Preserve historical samples
// in the original z=0 reference plane, including their original rounding.
function upgradeSession(session) {
  if (session?.labId !== tv.id || !Array.isArray(session.runs)) return;
  tv.upgradeSession(session);
  for (const run of session.runs) {
    if (!record(run) || !Array.isArray(run.readings)) continue;
    if (tv.validate(run.state)) {
      const state = {...run.state, volume: true, tv: true};
      for (const piece of [...sourceKeys(state), 'probe']) {
        if (state[piece]) state[piece] = {...state[piece], zM: .15};
      }
      run.state = state;
    }
    if (validSetup(run.state) && run.state.probe === null && !run.state.read) {
      // Thirteen sites 5 cm apart: at most twelve can be blocked by sources.
      const keys = sourceKeys(run.state);
      const probe = Array.from({length: 13}, (_, i) => at((i % 2 ? -1 : 1) * Math.ceil(i / 2) / 20, 0))
        .find(p => keys.every(k => {
          const s = run.state[k];
          return Math.hypot(p.xM - s.xM, p.yM - s.yM, p.zM - s.zM) >= .02;
        }));
      run.state = {...run.state, probe};
    }
    for (const row of run.readings) {
      if (!row?.state?.volume && tv.validate(row?.state) && validValues(tv, row?.values)) {
        row.values = {...row.values, ezNPerC: 0, probeZM: 0};
      }
    }
  }
}

function validateReading(state, values) {
  if (!validValues(practice, values)) return false;
  if (!state?.volume) {
    const {ezNPerC, probeZM, ...oldValues} = values;
    return ezNPerC === 0 && probeZM === 0 && tv.validateReading(state, oldValues);
  }
  const expected = measure(state);
  return Boolean(expected && columns.every(({key}) => values[key] === expected[key]));
}

function csvColumns(session) {
  const rows = session.runs.flatMap(run => run.readings);
  return SOURCE_KEYS.filter(piece => rows.some(row => row.state[piece])).flatMap(piece => {
    const letter = piece.slice(-1);
    const setup = ['x', 'y', 'z'].map(axis => ({
      key: axis + letter, unit: 'm',
      value: s => s[piece] ? (s[piece][axis + 'M'] ?? 0) : '',
    }));
    if (extra.includes(piece))
      setup.unshift({key: 'q' + letter, unit: 'nC', value: s => charge(s, piece) || ''});
    return setup;
  });
}

export const practice = {
  ...tv, initial, apply, validate, measure, validateReading, upgradeSession, csvColumns, columns, mount,
  prompt: [
    'Kéo điện tích hoặc điểm P để đổi vị trí. Điều chỉnh độ cao rồi quan sát đường sức và số đo tại P.',
    'Drag a charge or point P to reposition it. Change the height and observe the field lines and readings at P.',
  ],
  task: [
    'Chọn một điện tích dương. Giữ x, y của P trùng với nguồn, đặt P cao hơn nguồn 3 cm rồi 6 cm. Ghi và so sánh E, E_z và điện thế. Với hai điện tích cùng dấu bằng nhau, giải thích số đo ở trung điểm AB. Đổi dấu B rồi thử lại.',
    'Use one positive charge. Align P with the source in x and y, first 3 cm above it and then 6 cm above it. Record and compare E, E_z and potential. For two equal positive charges, explain the readings at the midpoint of AB. Reverse B and repeat.',
  ],
  limitations: [
    'Tối đa 12 điện tích điểm trong chân không, cách nhau ít nhất 2 cm. Trục z hướng lên. Bước đặt 1 mm, độ cao 1–30 cm. Đặt P cách mỗi nguồn ít nhất 1,2 cm. Độ chia 1 N/C và 0,1 V. Điện thế bằng 0 ở vô cực. Số đường sức và tỉ lệ mũi tên được điều chỉnh để dễ nhìn. Các số đo 2D cũ dùng mặt phẳng z = 0.',
    'Up to 12 point charges in vacuum, at least 2 cm apart. The z axis points up. Placement step 1 mm, height 1–30 cm. Keep P at least 1.2 cm from each source. Resolution 1 N/C and 0.1 V. Potential is zero at infinity. Line density and arrow scale adapt for visibility. Earlier 2D readings use z = 0.',
  ],
};
