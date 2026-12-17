// Classroom-only benches have their own IDs and notebooks. Keep the original
// simulation inventory unchanged for legacy data, textbooks and old URLs.
import {experiments as original} from './experiments.js?v=59';
import {heatEntries} from './heat-entries.js?v=150';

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
export const experiments=original.flatMap(e=>e.id==='phasechange'?[e,vaporization]:
  e.id==='incline'?[{...e,description:'Chỉnh góc nghiêng, khảo sát ma sát và đo gia tốc bằng hai cổng quang.',
    formula:'a = g(sin α − μₖ cos α)',
    limit:'Vật xuất phát từ nghỉ ở vạch 12 cm. Vật trượt khi tan α > μₛ. Bỏ qua sức cản không khí.'}]:
  e.id==='spring_period'?[{...e,title:'Con lắc lò xo',shortTitle:'Con lắc lò xo',description:'Lắp bộ nằm ngang hoặc thẳng đứng và đo chu kì bằng cổng quang.'}]:[e]);
