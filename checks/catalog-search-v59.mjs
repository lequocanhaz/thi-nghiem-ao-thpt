import assert from 'node:assert/strict';
import {experiments,initialState} from '../dist/experiments.js';
import {catalogSearchIndex,matchesSearch,searchTerms,searchRank} from '../dist/catalog-search.js';

const snapshot=JSON.stringify(experiments.map(e=>[e.id,e.params,e.formula,initialState(e)]));
const find=q=>experiments.filter(e=>matchesSearch(e,searchTerms(q))).map(e=>e.id);
for(const [query,id] of [['định luật Ohm','ohm'],['dinh luat ohm','ohm'],['ĐỊNH LUẬT OHM','ohm'],['Ohm’s law','ohm'],['ampe ke','ohm'],['voltmeter','ohm'],['cân đòn','lever'],['balance beam','lever'],['phân tử','gas'],['molecules','gas'],['vibrating string','wave'],['piston','boyle']])assert.ok(find(query).includes(id),`${query} → ${id}`);
assert.equal(find('').length,300);
assert.ok(!find('ohm').includes('hohmann'));
assert.ok(find('hohmann').includes('hohmann'));
assert.ok(find('ohmmeter').includes('wire_stretch'));
for(const e of experiments){
 const index=catalogSearchIndex(e);
 assert.ok(index.tools.trim(),e.id+' must have searchable equipment');
 assert.ok(matchesSearch(e,searchTerms(e.title)),e.id+' must match its own full title');
}
assert.equal(find('zzNoSuchExperiment839502').length,0);
assert.ok(!find('molecules').includes('ohm'),'Equipment aliases must not be assigned across unrelated experiments');
for(const [query,ids] of [
 ['tấm hấp thụ',['gamma_attenuation']],
 ['tu bu',['power_factor']],
 ['cau de sauty',['ac_capacitance_bridge']],
 ['lam mau',['brownian_motion']],
 ['field probe',['conducting_shell']],
 ['gas cartridge',['maxwell_distribution']],
 ['kẹp dòng',['power_factor']],
 ['đầu dò Hall',['wire_field','solenoid']],
 ['dau do hall',['wire_field','solenoid']],
 ['single-slit plate',['diffraction']],
 ['cổng quang',['uniform','acceleration','newton']],
 ['dial indicator',['thermalexpansion']],
 ['kinh phan cuc',['polarization']],
 ['dau do ap suat',['pressure']],
 ['dien ke',['voltmeter_design','ammeter_shunt']],
 ['photometer',['inverse_square_light']],
 ['kinh hien vi dich chuyen',['apparent_depth']],
 ['parallel glass slab',['ray_slab']],
 ['ap ke vi sai',['venturi']],
 ['ống mao dẫn',['poiseuille','capillary_rise']],
 ['con chay',['potentiometer']],
 ['resistor load',['voltage_divider']],
 ['day nung',['joule']],
 ['polarized reflection',['brewster']],
 ['điện trở trong',['internalresistance']],
 ['pendulum catcher',['ballistic_pendulum']],
 ['microphone',['doppler_source','doppler_observer']],
 ['cong quang',['collision','braking','atwood']],
 ['cân xoắn',['gravitational_force']],
 ['can xoan',['gravitational_force']],
 ['torsion balance',['gravitational_force']],
 ['thanh ngang',['spring_parallel']],
 ['spring coupling',['spring_series']],
 ['kinh phan tich tron',['wave_plate']],
 ['torque sensor',['torque_angle']],
 ['insulating jacket',['carnot','adiabatic']],
 ['may hien song',['sound','beat','harmonic_timbre']],
 ['dau do ap suat',['closed_pipe','open_pipe']],
 ['pressure cell',['vapor_pressure','van_der_waals']],
 ['flywheel',['angular_accel']],
 ['bộ hồi nhiệt',['stirling_regenerator']],
 ['tấm hấp thụ',['room_reverberation']],
 ['bể sóng',['water_refraction','interference']],
 ['be song',['water_refraction','interference']],
 ['dau do tiep tuyen',['toroid']],
 ['la ban',['compass_coil']],
 ['extensometer',['elastic_modulus']],
 ['khuon keo',['wire_stretch']],
 ['directional coupler',['transmission_reflection']],
 ['dien tich thu',['electric_work_paths']],
 ['bon day Kelvin',['kelvin_four_wire']],
 ['he hai thien the',['binary_orbit']]
]) for(const id of ids) assert.ok(find(query).includes(id),query+' → '+id);
assert.ok(searchRank(experiments.find(e=>e.id==='ohm'),searchTerms('ohm'))>searchRank(experiments.find(e=>e.id==='series'),searchTerms('ammeter')));
assert.ok(searchRank(experiments.find(e=>e.id==='sound_level'),searchTerms('micrô'))>
  searchRank(experiments.find(e=>e.id==='microscope'),searchTerms('micrô')),
  'An exact equipment alias must outrank an incidental partial word in a title');
assert.ok(find('hie').includes('microscope'),'Partial Vietnamese words remain searchable as users type');
for(const e of experiments)assert.equal(catalogSearchIndex(e),catalogSearchIndex(e),'Reuse the cached index');
assert.equal(JSON.stringify(experiments.map(e=>[e.id,e.params,e.formula,initialState(e)])),snapshot,'Search must preserve scientific metadata');
console.log('PASS bilingual/accent-insensitive phenomenon and apparatus search, punctuation, empty state, cached index and scientific metadata preservation.');
