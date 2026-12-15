import {vaporizationPractice as vapor} from './vaporization-model.js?v=150';
import {makeModel} from './heat-lab-model.js?v=149';
import {mount} from './heat-lab-controls.js?v=150';
import {heatEntries} from '../heat-entries.js?v=150';

function bench(id){
  return {...makeModel(id),name:heatEntries[id].name,mount};
}
export const calorimetryPractice=bench('calorimetry');
export const phasechangePractice=bench('phasechange');

export const vaporizationPractice={...vapor,mount};
