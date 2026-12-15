import {practice as base} from './electric-practice.js?v=139';
import {validValues} from './practice-session.js?v=139';
import {SOURCE_KEYS, charge, fieldAt} from './electric-map.js?v=139';
import {mount} from './electric-controls.js?v=139';

const extra = [
  {key: 'qA', label: ['Điện tích A', 'Charge A'], unit: 'nC'},
  {key: 'qB', label: ['Điện tích B', 'Charge B'], unit: 'nC'},
  {key: 'potential', label: ['Điện thế tại P', 'Potential at P'], unit: 'V'},
];
const columns = [...base.columns, ...extra];

function initial() {
  return base.apply({...base.initial(), tv: true}, {type: 'preset', value: 'dipole'}).state;
}

function apply(state, action) {
  const result = base.apply(state, action);
  // The original tray started entirely empty. On the TV, leave P at the
  // origin so the first new charge produces a live reading immediately.
  if (result.state?.tv && action.type === 'preset' && action.value === 'empty')
    result.state.probe = {xM: 0, yM: 0};
  return result;
}

function measure(state) {
  // A click on the screen fixes P. The notebook samples that point directly,
  // never an uncommitted hover coordinate or a separate read-button state.
  if (!base.validate(state)) return null;
  const reading = base.measure({...state, read: true});
  if (!reading) return null;
  const point = fieldAt(state, state.probe.xM * 100, state.probe.yM * 100);
  if (!point) return null;
  return {
    ...reading,
    qA: charge(state, 'sourceA'), qB: charge(state, 'sourceB'),
    potential: Math.round(point.V * 10) / 10 || 0,
  };
}

function upgradeSession(session) {
  if (session?.labId !== base.id || !Array.isArray(session.runs)) return;
  for (const run of session.runs) {
    if (!base.validate(run?.state) || !Array.isArray(run.readings)) continue;
    const state = run.state;
    if (!state.tv) {
      const unused = !state.sourceA && !state.sourceB && !state.probe &&
        state.aSign === 1 && state.bSign === -1 && !run.readings.length && !run.events?.length;
      run.state = unused ? initial() : {...state, tv: true};
      if (!run.state.probe) {
        // Each source can exclude at most one of these three points.
        run.state.probe = [0, .05, -.05].map(xM => ({xM, yM: 0})).find(p =>
          [state.sourceA, state.sourceB].every(q => !q || Math.hypot(p.xM - q.xM, p.yM - q.yM) >= .012));
      }
    }
    for (const row of run.readings) {
      if (row?.state?.tv || !validValues(base, row?.values)) continue;
      const computed = measure(row.state);
      if (!computed) continue;
      for (const {key} of extra) row.values[key] = computed[key];
    }
  }
}

// Keep v138 exports unchanged for one- and two-source sessions. In a
// multi-charge investigation include every recorded charge's position and
// sign. A missing charge is a blank cell, never an implied zero coordinate.
function csvColumns(session) {
  const rows = session.runs.flatMap(run => run.readings);
  const used = SOURCE_KEYS.filter(piece => rows.some(row => row.state[piece]));
  if (!used.some(piece => piece !== 'sourceA' && piece !== 'sourceB')) return [];
  return used.flatMap(piece => {
    const id = piece.slice(-1);
    const columns = ['x', 'y'].map(axis => ({
      key: axis + id, unit: 'm', value: state => state[piece]?.[axis + 'M'] ?? '',
    }));
    if (id !== 'A' && id !== 'B')
      columns.unshift({key: 'q' + id, unit: 'nC', value: state => charge(state, piece) || ''});
    return columns;
  });
}

export const practice = {
  ...base,
  name: ['Điện tích và điện trường', 'Charges and electric fields'],
  prompt: [
    'Thêm điện tích dương hoặc âm, rồi kéo trên TV để xem đường sức thay đổi. Chạm vào điểm bất kỳ để xem điện trường.',
    'Add positive or negative charges, then drag them on the TV to reshape the field lines. Tap any point to inspect the field.',
  ],
  task: [
    'Với một điện tích, so sánh độ lớn E khi P cách nguồn 3 cm và 6 cm. Sau đó chọn hai điện tích cùng dấu, bằng nhau. Tại trung điểm AB, E và điện thế thay đổi thế nào khi đổi dấu B? Thêm điện tích C rồi kéo qua hai phía của AB để kiểm tra hướng của vectơ tổng tại P.',
    'For one charge, compare the field magnitude at 3 cm and 6 cm. Then use two equal charges of the same sign. How do E and the potential at the midpoint of AB change when you reverse B? Add charge C and drag it across AB to test the direction of the net field at P.',
  ],
  limitations: [
    'Tối đa 12 điện tích điểm trong chân không trên mặt phẳng xy, cách nhau ít nhất 2 cm. Mật độ đường sức trên TV được điều chỉnh để dễ nhìn. Ô lưới 1 cm, bước di chuyển 1 mm. P cách mỗi nguồn ít nhất 1,2 cm. Độ chia 1 N/C và 0,1 V, điện thế bằng 0 ở vô cực. Mũi tên lực minh họa tác dụng lên điện tích thử ±1 nC hoặc lực giữa hai nguồn. Độ dài mũi tên tự đổi tỉ lệ. Hãy so sánh số đo khi đổi vị trí.',
    'Up to 12 point charges in vacuum on the xy plane, at least 2 cm apart. The number of field lines is adjusted for clarity. The grid spacing is 1 cm and positions snap to 1 mm. Keep P at least 1.2 cm from each source. Resolution is 1 N/C and 0.1 V, with zero potential at infinity. Force arrows illustrate the force on a ±1 nC test charge or the interaction between the sources. Arrows rescale automatically. Compare readings when moving charges.',
  ],
  initial, apply, measure, mount, columns, csvColumns, upgradeSession,
  validateReading(state, values) {
    // Keep historical readings as sampled, including their original rounding.
    if (!validValues(practice, values)) return false;
    const expected = measure(state);
    return Boolean(expected && (state.tv ? columns : extra).every(({key}) => values[key] === expected[key]));
  },
};
