// Classroom-only benches have their own IDs and notebooks. Keep the original
// simulation inventory unchanged for legacy data, textbooks and old URLs.
import {experiments as original} from './experiments.js?v=59';
import {heatEntries} from './heat-entries.js?v=150';

import {precisionEntries} from './precision-entries.js?v=196';
import {measurementEntries} from './measurement-entries.js?v=196';

const originalIds=new Set(original.map(e=>e.id));
const standalonePrecisionIds=new Set(['photoelectric','planck_led','torricelli','pressure','wire_field']);
const measurements=Object.entries(measurementEntries).filter(([id])=>!originalIds.has(id)).map(([id,e])=>({
  id,grade:e.grade,topic:e.topic,extra:false,static:true,standalone:true,params:[],
  title:e.name[0],shortTitle:e.name[0],description:e.intro[0],formula:e.formula,
  theory:e.theory[0],limit:e.limit[0],tasks:e.steps.map(([vi])=>vi)
}));

const entry=heatEntries.vaporization;
const vaporization={
  id:'vaporization',grade:12,topic:'Vật lí nhiệt',extra:false,static:true,
  title:entry.name[0],shortTitle:entry.name[0],description:entry.intro[0],
  formula:'L = PΔt / (m₀ − m)',params:[],
  limit:'Nước sôi ở 100 °C tại 1 atm. Bỏ qua nhiệt thất thoát.',
  subtitle:'Tính năng lượng cần thiết để hóa hơi 1 kg nước ở nhiệt độ sôi.',
  previewReadings:[
    {label:'Khối lượng nước',value:200,unit:'g'},
    {label:'Nhiệt độ ban đầu',value:80,unit:'°C'},
    {label:'Công suất',value:48,unit:'W'}
  ]
};
export const experiments=original.flatMap(e=>Object.hasOwn(precisionEntries,e.id)
  ? [{...e,description:precisionEntries[e.id].intro[0],formula:precisionEntries[e.id].formula,
      limit:precisionEntries[e.id].limit[0],theory:precisionEntries[e.id].theory[0],
      tasks:precisionEntries[e.id].steps.map(([vi])=>vi),
      ...(standalonePrecisionIds.has(e.id)?{standalone:true,static:true}: {})}]
  : e.id==='phasechange'?[e,vaporization]:
  e.id==='hydraulic_press'?[{...e,description:'Lắp máy ép, nạp dầu và so sánh lực với hành trình của hai pít-tông.',formula:'F₁/S₁ = F₂/S₂'}]:
  e.id==='lever'?[{...e,description:'Treo từng quả cân ở hai bên, đổi vị trí và so sánh moment lực để tìm điểm cân bằng.',formula:'ΣM = 0'}]:
  e.id==='torque_angle'?[{...e,title:'Moment lực theo góc đặt lực',shortTitle:'Moment lực',description:'Trượt vòng, kéo lực kế và đo moment lực theo góc kéo và khoảng cách đến trục.',formula:'M = Fr sin α = Fd'}]:
  e.id==='vector_sum'?[{...e,description:'Lắp hai ròng rọc, chỉnh lực cân bằng và đo hợp lực bằng cảm biến.'}]:
  e.id==='vector_components'?[{...e,description:'Lắp lực kế và hai cảm biến, kéo đổi hướng để đo các thành phần lực theo X và Y.'}]:
  e.id==='circular'?[{...e,description:'Lắp bàn quay, đo chu kì và so sánh hướng vận tốc với lực hướng tâm.'}]:
  e.id==='pulley'?[{...e,title:'Ròng rọc cố định và ròng rọc động',shortTitle:'Ròng rọc cố định và động',
    description:'Lắp hai kiểu ròng rọc, kéo lực kế và so sánh lực, quãng đường kéo dây và công.',
    formula:'F = (m + M)g/n,  s = nh',
    limit:'Kéo đều, dây nhẹ và không dãn. Chỉ tính khối lượng M của ròng rọc đi lên cùng tải.'}]:
  e.id==='incline'?[{...e,description:'Chỉnh góc nghiêng, khảo sát ma sát và đo gia tốc bằng hai cổng quang.',
    formula:'a = g(sin α − μₖ cos α)',
    limit:'Vật xuất phát từ nghỉ ở vạch 12 cm. Vật trượt khi tan α > μₛ. Bỏ qua sức cản không khí.'}]:
  e.id==='spring_period'?[{...e,title:'Con lắc lò xo',shortTitle:'Con lắc lò xo',description:'Lắp bộ nằm ngang hoặc thẳng đứng và đo chu kì bằng cổng quang.'}]:[e]).concat(measurements);
