import {makeModel} from './heat-lab-model.js?v=149';
import {mount} from './heat-lab-controls.js?v=149';
import {heatEntries} from '../heat-entries.js?v=149';

function bench(id){
  return {...makeModel(id),name:heatEntries[id].name,mount};
}
export const calorimetryPractice=bench('calorimetry');
export const phasechangePractice=bench('phasechange');
