import {mountMechanicalRig} from './mechanics-rig-three.js?v=120';
import * as models from './vibration-bench-practice.js?v=121';

export const mountCoupledPendulums3D=api=>mountMechanicalRig(api,models.coupled_pendulumsPractice);
export const mountUTubeOscillation3D=api=>mountMechanicalRig(api,models.u_tube_oscillationPractice);
export const mountVibrationAbsorber3D=api=>mountMechanicalRig(api,models.vibration_absorberPractice);
export const mountBaseIsolation3D=api=>mountMechanicalRig(api,models.base_isolationPractice);
export const mountParametricOscillation3D=api=>mountMechanicalRig(api,models.parametric_oscillationPractice);
export const mountDuffing3D=api=>mountMechanicalRig(api,models.duffingPractice);
export const mountVanDerPol3D=api=>mountMechanicalRig(api,models.van_der_polPractice);
