import * as basic from './heat-lab-model.js?v=149';
import * as vapor from './vaporization-model.js?v=150';

const model = mode => mode==='vapor' ? vapor : basic;
export const parts = mode => model(mode).parts(mode);
export const labels = basic.labels;
export const hints = (mode,key) => model(mode).hints(mode,key);
export const read = (s,t) => model(s.mode).read(s,t);
