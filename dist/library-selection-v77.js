// A reversible presentation selection. The scientific catalog, legacy URLs and
// saved sessions remain intact. Selection is not a certification of every model.
export const mainExperimentIds=Object.freeze([
 'banked_turn','drag_fall','vertical_circle','gravitational_force','orbit',
 'energy','uniform','acceleration','horizontal','newton','incline','collision','circular','lever','hooke','friction',
 'oscillation','pendulum','spring_period','damped','resonance','wave','interference','standing','sound',
 'electric','ohm','capacitor','series','parallel','joule','resistivity','internalresistance',
 'reflection','refraction','lens','young','boyle','gas','calorimetry','phasechange','vaporization',
 'magnetic','induction','solenoid','ac','decay',
 'projectile','freefall','work','impulse','vector_sum','vector_components','pulley',
 'collision_2d','collision_spring','newton_cradle',
 'hydraulic_press','communicating','torricelli','pressure','buoyancy',
 'doppler_source','doppler_observer','closed_pipe','bridge','wire_field','loop_axis',
 'prism','mirror','ray_slab','grating','tir','diffraction',
 'firstlaw','photoelectric','isobaric','isochoric'
]);
const mainIds=new Set(mainExperimentIds);
export const isMainExperiment=id=>mainIds.has(id);
export function readCollection(search){
 const selected=new URLSearchParams(search).get('collection');
 return ['all','main','archive'].includes(selected)?selected:'auto';
}
export function resolveCollection(collection,searching){
 return collection==='auto'?(searching?'all':'main'):collection;
}
export function collectionEntries(experiments,collection='main',personal=false){
 // Keep the source catalog intact for bookmarks, saved trials and book links.
 return experiments.filter(e=>{
  const main=isMainExperiment(e.id);
  if(e.extra&&!main)return false;
  return personal||collection==='all'||main===(collection!=='archive');
 });
}
// Related investigations have distinct objectives; they are not literal copies.
const related={oscillator_energy:'oscillation',potential_point:'electric',string_speed:'wave',string_resonance:'standing',standing_phase:'standing'};
export const selectionCopy=Object.freeze([
 ['Thư viện chính','Main library'],['Kho bổ trợ','Supplementary collection'],['Chọn bộ thí nghiệm','Choose a collection'],
 ['Tất cả','All'],['Bài chính','Main experiment'],
 ['Tìm mặc định trong cả hai bộ. Chọn bộ lọc để thu hẹp kết quả.','Search both collections by default. Use the collection buttons to narrow results.'],
 ['Bao gồm thư viện chính và kho bổ trợ.','Includes the main library and the supplementary collection.'],
 ['Bài bổ trợ','Supplementary investigation'],
 ['Thí nghiệm chính · Vật lí lớp 10–12','Main experiments · Physics grades 10–12'],
 ['Các bài có mục tiêu khác nhau để bắt đầu quan sát và đo đạc.','Distinct investigations to start observing and measuring.'],
 ['Bài chuyên đề và thí nghiệm mở rộng. Xem điều kiện đo trong từng bài.','Specialized and extended investigations. Check the measurement conditions in each lab.'],
 ['Bao gồm bài trong cả hai bộ; các bài đã lưu vẫn được giữ.','Includes both collections; previously saved investigations are retained.'],
 ['Tìm trong kho bổ trợ','Search the supplementary collection'],['Về thư viện chính','Back to the main library'],
 ['Bài nhập môn liên quan','Related introductory investigation'],
 ['Bài này nằm ngoài bộ thí nghiệm nhập môn đang được ưu tiên.','This investigation is outside the currently prioritized introductory collection.'],
 ['Bài này khảo sát một quan hệ riêng, bổ sung cho bài nhập môn liên quan.','This investigation explores a distinct relationship that complements the related introductory investigation.'],
]);
export function selectionText(text,locale='vi-VN'){
 return locale==='en-US'?(selectionCopy.find(([vi])=>vi===text)?.[1]||text):text;
}
const reasons={
 related:'Bài này khảo sát một quan hệ riêng, bổ sung cho bài nhập môn liên quan.',
 specialized:'Bài này nằm ngoài bộ thí nghiệm nhập môn đang được ưu tiên.'
};
export function selectionInfo(id){
 if(isMainExperiment(id))return {kind:'main'};
 return {kind:'supplementary',primary:related[id],reason:related[id]?reasons.related:reasons.specialized};
}
