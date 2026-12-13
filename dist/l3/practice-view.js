const gas = () => import('./gas-practice-three.js?v=122');
const mechanics = () => import('./mechanical-events-three.js?v=122');
const fluid = () => import('./fluid-instruments-three.js?v=122');
const electrical = () => import('./electrical-instruments-three.js?v=122');
const optics = () => import('./refraction-rail-three.js?v=122');
const cart = () => import('./cart-track-three.js?v=122');
const waveOptics = () => import('./wave-optics-three.js?v=122');
const hydro = () => import('./hydrostatics-three.js?v=122');
const circuits = () => import('./electrical-circuits-three.js?v=122');
const fields = () => import('./field-benches-three.js?v=122');
const audio = () => import('./acoustic-benches-three.js?v=122');
const movement = () => import('./motion-benches-three.js?v=122');
const rays = () => import('./ray-optics-three.js?v=122');
const sources = () => import('./source-wave-three.js?v=122');
const gasLaws = () => import('./thermal-gas-three.js?v=122');
const heat = () => import('./thermal-benches-three.js?v=122');
const jet = () => import('./torricelli-three.js?v=122');
const resistorBoard = {selector:'[data-resistor-board]',load:circuits,
  keep:['.resistor-cartridge','[data-resistor-switch]','.resistor-terminals','.resistor-meter']};
const galvanometerBoard = {selector:'.galv-board',load:circuits,
  keep:['.galv-setting','[data-galv-action="power"]','.galv-posts','[data-galv-needle]']};
const bridgeBoard = {selector:'.bridge-board',load:circuits,
  keep:['.bridge-arm','.bridge-supply label','[data-bridge-action="power"]','[data-bridge-node]',
    '.bridge-probes','.bridge-meter label','[data-bridge-screen]']};
const models = {
  lorentz:{selector:'[data-station-stage]',load:()=>import('./particle-path-three.js?v=122'),exportName:'mountLorentz3D',keep:['[data-station-controls]']},
  velocity_selector:{selector:'[data-station-stage]',load:()=>import('./particle-path-three.js?v=122'),exportName:'mountVelocitySelector3D',keep:['[data-station-controls]']},
  mass_spectrometer:{selector:'[data-station-stage]',load:()=>import('./particle-path-three.js?v=122'),exportName:'mountMassSpectrometer3D',keep:['[data-station-controls]']},
  cyclotron:{selector:'[data-station-stage]',load:()=>import('./particle-path-three.js?v=122'),exportName:'mountCyclotron3D',keep:['[data-station-controls]']},
  magnetic_helix:{selector:'[data-station-stage]',load:()=>import('./particle-path-three.js?v=122'),exportName:'mountMagneticHelix3D',keep:['[data-station-controls]']},

  skin_depth:{selector:'[data-station-stage]',load:()=>import('./transport-station-three.js?v=122'),exportName:'mountSkinDepth3D',keep:['[data-station-controls]']},
  seebeck:{selector:'[data-station-stage]',load:()=>import('./transport-station-three.js?v=122'),exportName:'mountSeebeck3D',keep:['[data-station-controls]']},
  brayton_cycle:{selector:'[data-station-stage]',load:()=>import('./transport-station-three.js?v=122'),exportName:'mountBraytonCycle3D',keep:['[data-station-controls]']},

  decay:{selector:'[data-station-stage]',load:()=>import('./nuclear-station-three.js?v=122'),exportName:'mountDecay3D',keep:['[data-station-controls]']},
  binding_energy:{selector:'[data-station-stage]',load:()=>import('./nuclear-station-three.js?v=122'),exportName:'mountBindingEnergy3D',keep:['[data-station-controls]']},
  decay_chain:{selector:'[data-station-stage]',load:()=>import('./nuclear-station-three.js?v=122'),exportName:'mountDecayChain3D',keep:['[data-station-controls]']},
  alpha_recoil:{selector:'[data-station-stage]',load:()=>import('./nuclear-station-three.js?v=122'),exportName:'mountAlphaRecoil3D',keep:['[data-station-controls]']},
  reaction_threshold:{selector:'[data-station-stage]',load:()=>import('./nuclear-station-three.js?v=122'),exportName:'mountReactionThreshold3D',keep:['[data-station-controls]']},
  gamma_attenuation:{selector:'[data-station-stage]',load:()=>import('./nuclear-station-three.js?v=122'),exportName:'mountGammaAttenuation3D',keep:['[data-station-controls]']},
  poisson_counting:{selector:'[data-station-stage]',load:()=>import('./nuclear-station-three.js?v=122'),exportName:'mountPoissonCounting3D',keep:['[data-station-controls]']},

  coupled_pendulums:{selector:'[data-mechanics-rig-stage]',load:()=>import('./vibration-bench-three.js?v=122'),exportName:'mountCoupledPendulums3D'},
  u_tube_oscillation:{selector:'[data-mechanics-rig-stage]',load:()=>import('./vibration-bench-three.js?v=122'),exportName:'mountUTubeOscillation3D'},
  vibration_absorber:{selector:'[data-mechanics-rig-stage]',load:()=>import('./vibration-bench-three.js?v=122'),exportName:'mountVibrationAbsorber3D'},
  base_isolation:{selector:'[data-mechanics-rig-stage]',load:()=>import('./vibration-bench-three.js?v=122'),exportName:'mountBaseIsolation3D'},
  parametric_oscillation:{selector:'[data-mechanics-rig-stage]',load:()=>import('./vibration-bench-three.js?v=122'),exportName:'mountParametricOscillation3D'},
  duffing:{selector:'[data-mechanics-rig-stage]',load:()=>import('./vibration-bench-three.js?v=122'),exportName:'mountDuffing3D'},
  van_der_pol:{selector:'[data-mechanics-rig-stage]',load:()=>import('./vibration-bench-three.js?v=122'),exportName:'mountVanDerPol3D'},

  magnetic:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountMagnetic3D',keep:['[data-station-controls]']},
  induction:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountInduction3D',keep:['[data-station-controls]']},
  wire_pair:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountWirePair3D',keep:['[data-station-controls]']},
  ampere_loop:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountAmpereLoop3D',keep:['[data-station-controls]']},
  hall_voltage:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountHallVoltage3D',keep:['[data-station-controls]']},
  sliding_rod:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountSlidingRod3D',keep:['[data-station-controls]']},
  magnetic_braking:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountMagneticBraking3D',keep:['[data-station-controls]']},
  coil_entering_field:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountCoilEnteringField3D',keep:['[data-station-controls]']},
  mutual_induction:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountMutualInduction3D',keep:['[data-station-controls]']},
  faraday_disk:{selector:'[data-station-stage]',load:()=>import('./magnetic-station-three.js?v=122'),exportName:'mountFaradayDisk3D',keep:['[data-station-controls]']},

  ac:{selector:'[data-ac-instruments-stage]',load:()=>import('./ac-instruments-three.js?v=122'),exportName:'mountAc3D'},
  rlc_resonance:{selector:'[data-ac-instruments-stage]',load:()=>import('./ac-instruments-three.js?v=122'),exportName:'mountRlcResonance3D'},
  rlc_bandwidth:{selector:'[data-ac-instruments-stage]',load:()=>import('./ac-instruments-three.js?v=122'),exportName:'mountRlcBandwidth3D'},
  ac_capacitance_bridge:{selector:'[data-ac-instruments-stage]',load:()=>import('./ac-instruments-three.js?v=122'),exportName:'mountAcCapacitanceBridge3D'},
  transformer:{selector:'[data-ac-instruments-stage]',load:()=>import('./ac-instruments-three.js?v=122'),exportName:'mountTransformer3D'},
  meter_loading:{selector:'[data-ac-instruments-stage]',load:()=>import('./ac-instruments-three.js?v=122'),exportName:'mountMeterLoading3D'},

  photoelectric:{selector:'[data-quantum-stage]',load:()=>import('./quantum-bench-three.js?v=122'),exportName:'mountBench3D',keep:['[data-quantum-controls]']},
  debroglie:{selector:'[data-quantum-stage]',load:()=>import('./quantum-bench-three.js?v=122'),exportName:'mountBench3D',keep:['[data-quantum-controls]']},
  hydrogen_lines:{selector:'[data-quantum-stage]',load:()=>import('./quantum-bench-three.js?v=122'),exportName:'mountBench3D',keep:['[data-quantum-controls]']},
  franck_hertz:{selector:'[data-quantum-stage]',load:()=>import('./quantum-bench-three.js?v=122'),exportName:'mountBench3D',keep:['[data-quantum-controls]']},
  compton_scattering:{selector:'[data-quantum-stage]',load:()=>import('./quantum-bench-three.js?v=122'),exportName:'mountBench3D',keep:['[data-quantum-controls]']},
  electron_bragg:{selector:'[data-quantum-stage]',load:()=>import('./quantum-bench-three.js?v=122'),exportName:'mountBench3D',keep:['[data-quantum-controls]']},
  quantum_box:{selector:'[data-quantum-stage]',load:()=>import('./quantum-bench-three.js?v=122'),exportName:'mountBench3D',keep:['[data-quantum-controls]']},
  radiation_pressure:{selector:'[data-quantum-stage]',load:()=>import('./quantum-bench-three.js?v=122'),exportName:'mountBench3D',keep:['[data-quantum-controls]']},

  connected_spheres:{selector:'[data-station-stage]',load:()=>import('./charge-station-three.js?v=122'),exportName:'mountConnectedSpheres3D',keep:['[data-station-controls]']},
  conducting_shell:{selector:'[data-station-stage]',load:()=>import('./charge-station-three.js?v=122'),exportName:'mountConductingShell3D',keep:['[data-station-controls]']},
  coaxial_capacitor:{selector:'[data-station-stage]',load:()=>import('./charge-station-three.js?v=122'),exportName:'mountCoaxialCapacitor3D',keep:['[data-station-controls]']},
  spherical_capacitor:{selector:'[data-station-stage]',load:()=>import('./charge-station-three.js?v=122'),exportName:'mountSphericalCapacitor3D',keep:['[data-station-controls]']},
  uniform_field:{selector:'[data-station-stage]',load:()=>import('./charge-station-three.js?v=122'),exportName:'mountUniformField3D',keep:['[data-station-controls]']},
  dipole_torque:{selector:'[data-station-stage]',load:()=>import('./charge-station-three.js?v=122'),exportName:'mountDipoleTorque3D',keep:['[data-station-controls]']},
  electric_turning:{selector:'[data-station-stage]',load:()=>import('./charge-station-three.js?v=122'),exportName:'mountElectricTurning3D',keep:['[data-station-controls]']},
  charge_quantization:{selector:'[data-station-stage]',load:()=>import('./charge-station-three.js?v=122'),exportName:'mountChargeQuantization3D',keep:['[data-station-controls]']},
  drift:{selector:'[data-station-stage]',load:()=>import('./charge-station-three.js?v=122'),exportName:'mountDrift3D',keep:['[data-station-controls]']},

  double_incline:{selector:'[data-mechanics-rig-stage]',load:()=>import('./mechanics-rig-three.js?v=122'),exportName:'mountDoubleIncline3D'},
  free_wedge:{selector:'[data-mechanics-rig-stage]',load:()=>import('./mechanics-rig-three.js?v=122'),exportName:'mountFreeWedge3D'},
  ladder_balance:{selector:'[data-mechanics-rig-stage]',load:()=>import('./mechanics-rig-three.js?v=122'),exportName:'mountLadderBalance3D'},
  beam_supports:{selector:'[data-mechanics-rig-stage]',load:()=>import('./mechanics-rig-three.js?v=122'),exportName:'mountBeamSupports3D'},
  three_strings:{selector:'[data-mechanics-rig-stage]',load:()=>import('./mechanics-rig-three.js?v=122'),exportName:'mountThreeStrings3D'},
  slide_tip:{selector:'[data-mechanics-rig-stage]',load:()=>import('./mechanics-rig-three.js?v=122'),exportName:'mountSlideTip3D'},
  accelerating_pendulum:{selector:'[data-mechanics-rig-stage]',load:()=>import('./mechanics-rig-three.js?v=122'),exportName:'mountAcceleratingPendulum3D'},
  atwood_inertia:{selector:'[data-mechanics-rig-stage]',load:()=>import('./mechanics-rig-three.js?v=122'),exportName:'mountAtwoodInertia3D'},

  ohm: {selector: '.ohm-bench', load: () => import('./ohm-practice-three.js?v=122')},
  lens: {selector: '.lens-stage', load: () => import('./lens-practice-three.js?v=104')},
  oscillation: {selector: '.osc-visual', load: () => import('./oscillation-practice-three.js?v=122')},
  lever: {selector: '.lever-visual', load: () => import('./lever-practice-three.js?v=122')},
  boyle: {selector: '.gas-mechanism', load: gas},
  gas: {selector: '.ideal-cylinder-tube', load: gas, exportName: 'mountIdealGas3D'},
  energy:{selector:'[data-mech-board]',load:mechanics,exportName:'mountEnergy3D'},
  collision:{selector:'[data-mech-board]',load:mechanics,exportName:'mountCollision3D'},
  ballistic_pendulum:{selector:'[data-catch-board]',load:mechanics,exportName:'mountPendulumCatcher3D'},
  venturi:{selector:'[data-pipe-stage]',load:fluid,exportName:'mountVenturi3D'},
  poiseuille:{selector:'[data-pipe-stage]',load:fluid,exportName:'mountPoiseuille3D'},
  capillary_rise:{selector:'[data-rise-stage]',load:fluid,exportName:'mountCapillary3D'},
  voltage_divider:{selector:'[data-divider-panel]',load:electrical,exportName:'mountDivider3D',keep:['.divider-posts']},
  potentiometer:{selector:'[data-divider-panel]',load:electrical,exportName:'mountPotentiometer3D',keep:['.divider-posts']},
  internalresistance:{selector:'.real-source-stage',load:electrical,exportName:'mountRealSource3D',
    keep:['.real-source-terminals','.real-source-meterview']},
  joule:{selector:'.joule-stage',load:electrical,exportName:'mountJoule3D',keep:['.joule-meter']},
  ray_slab:{selector:'.refraction-rail-stage',load:optics,exportName:'mountSlab3D'},
  apparent_depth:{selector:'.refraction-rail-stage',load:optics,exportName:'mountDepth3D'},
  brewster:{selector:'.brewster-figure',load:optics,exportName:'mountBrewster3D'},
  uniform:{selector:'[data-cart-board]',load:cart,exportName:'mountUniform3D'},
  acceleration:{selector:'[data-cart-board]',load:cart,exportName:'mountAcceleration3D'},
  newton:{selector:'[data-cart-board]',load:cart,exportName:'mountNewton3D'},
  incline:{selector:'[data-cart-board]',load:cart,exportName:'mountIncline3D'},
  young:{selector:'.slit-rail',load:waveOptics,exportName:'mountYoung3D'},
  diffraction:{selector:'.slit-rail',load:waveOptics,exportName:'mountDiffraction3D'},
  polarization:{selector:'.oi-stage',load:waveOptics,exportName:'mountPolarization3D'},
  mirror_rotation:{selector:'.oi-stage',load:waveOptics,exportName:'mountMirrorRotation3D'},
  pressure:{selector:'[data-pressure-stage]',load:hydro,exportName:'mountPressure3D'},
  buoyancy:{selector:'.buoyancy-stage',load:hydro,exportName:'mountBuoyancy3D'},
  hydraulic_press:{selector:'[data-press-stage]',load:hydro,exportName:'mountHydraulicPress3D'},
  communicating:{selector:'[data-vessels-stage]',load:hydro,exportName:'mountCommunicating3D'},
  series:{...resistorBoard,exportName:'mountSeries3D'},
  parallel:{...resistorBoard,exportName:'mountParallel3D'},
  voltmeter_design:{...galvanometerBoard,exportName:'mountVoltmeter3D'},
  ammeter_shunt:{...galvanometerBoard,exportName:'mountAmmeter3D'},
  bridge:{...bridgeBoard,exportName:'mountWheatstone3D'},
  unbalanced_bridge:{...bridgeBoard,exportName:'mountLoadedBridge3D'},
  electric:{selector:'.electric-plane-wrap',load:fields,exportName:'mountElectricField3D'},
  wire_field:{selector:'[data-magnetic-board]',load:fields,exportName:'mountWireField3D',keep:['.magnetic-probe-rail']},
  solenoid:{selector:'[data-magnetic-board]',load:fields,exportName:'mountSolenoid3D',keep:['.magnetic-probe-rail']},
  capacitor:{selector:'.rc-board',load:fields,exportName:'mountCapacitor3D',keep:['.rc-switch','[data-rc-terminal]','[data-rc-voltage]','.rc-leads']},
  flux_angle:{selector:'[data-flux-stage]',load:fields,exportName:'mountFlux3D',keep:['[data-flux-tool]']},
  doppler_source:{selector:'.doppler-stage',load:audio,exportName:'mountDopplerSource3D',keep:['[data-doppler-mic]']},
  doppler_observer:{selector:'.doppler-stage',load:audio,exportName:'mountDopplerObserver3D',keep:['[data-doppler-mic]']},
  sound_level:{selector:'.meter-stage',load:audio,exportName:'mountSoundLevel3D',keep:['[data-spl-mic]']},
  freefall:{selector:'[data-freefall-tower]',load:movement,exportName:'mountFreefall3D'},
  pendulum:{selector:'.pendulum-stage',load:movement,exportName:'mountPendulum3D'},
  hooke:{selector:'[data-hooke-rig]',load:movement,exportName:'mountHooke3D'},
  friction:{selector:'[data-friction-rig]',load:movement,exportName:'mountFriction3D'},
  horizontal:{selector:'[data-ball-board]',load:movement,exportName:'mountHorizontal3D'},
  projectile:{selector:'[data-ball-board]',load:movement,exportName:'mountProjectile3D'},
  reflection:{selector:'.reflection-stage',load:rays,exportName:'mountReflection3D'},
  refraction:{selector:'.snell-stage',load:rays,exportName:'mountRefraction3D'},
  tir:{selector:'.snell-stage',load:rays,exportName:'mountTir3D'},
  mirror:{selector:'.image-stage',load:rays,exportName:'mountSphericalMirror3D'},
  prism:{selector:'.image-stage',load:rays,exportName:'mountPrism3D'},
  inverse_square_light:{selector:'.point-source-stage',load:sources,exportName:'mountLight3D'},
  intensity_distance:{selector:'.point-source-stage',load:sources,exportName:'mountSound3D'},
  wave:{selector:'[data-wave-rail]',load:sources,exportName:'mountWave3D'},
  isochoric:{selector:'.iso-stage',load:gasLaws,exportName:'mountIsochoric3D',keep:['[data-iso-valve]']},
  isobaric:{selector:'.isobaric-machine',load:gasLaws,exportName:'mountIsobaric3D',keep:['[data-isobaric-drop]']},
  firstlaw:{selector:'.first-law-stage',load:gasLaws,exportName:'mountFirstLaw3D'},
  calorimetry:{selector:'.calorimetry-stage',load:heat,exportName:'mountCalorimetry3D',
    keep:['[data-calorimetry-probe]','[data-calorimetry-action="pour"]','.calorimetry-instrument']},
  thermalexpansion:{selector:'.tb-stage',load:heat,exportName:'mountThermalExpansion3D'},
  heattransfer:{selector:'.tb-stage',load:heat,exportName:'mountHeatTransfer3D'},
  phasechange:{selector:'.tp-stage',load:heat,exportName:'mountPhaseChange3D',keep:['[data-tp-action="start"]']},
  newton_cooling:{selector:'.tp-stage',load:heat,exportName:'mountCooling3D',keep:['[data-tp-action="start"]']},
  torricelli:{selector:'[data-jet-stage]',load:jet,exportName:'mountTorricelli3D',keep:['[data-jet-handle]']},
  atwood:{selector:'[data-atwood-figure]',load:()=>import('./atwood-practice.js?v=122'),exportName:'mountAtwood3D'},
  pulley:{selector:'[data-pulley-figure]',load:()=>import('./pulley-practice.js?v=122'),exportName:'mountPulley3D'},
  grating_resolution:{selector:'.grating-resolution-stage',load:rays,exportName:'mountGratingResolution3D'},
  circular:{selector:'[data-circular-stage]',load:()=>import('./circular-practice-three.js?v=122'),exportName:'mountCircular3D'},
  vector_sum:{selector:'[data-force-stage]',load:()=>import('./force-table-three.js?v=122'),exportName:'mountVectorSum3D'},
  vector_components:{selector:'[data-force-stage]',load:()=>import('./force-table-three.js?v=122'),exportName:'mountVectorComponents3D'},
  grating:{selector:'.grating-stage',load:()=>import('./grating-three.js?v=122'),exportName:'mountGrating3D'},
  carnot:{selector:'[data-carnot-stage]',load:()=>import('./carnot-three.js?v=122'),exportName:'mountCarnot3D'},
  elevator:{selector:'[data-elevator-stage]',load:()=>import('./elevator-practice-three.js?v=122'),exportName:'mountElevator3D'},
  torque_angle:{selector:'[data-torque-stage]',load:()=>import('./torque-angle-practice.js?v=122'),exportName:'mountTorqueAngle3D'},
  braking:{selector:'[data-braking-stage]',load:()=>import('./braking-practice-three.js?v=122'),exportName:'mountBraking3D'},
  wave_plate:{selector:'.wave-plate-stage',load:()=>import('./wave-plate-three.js?v=122'),exportName:'mountWavePlate3D'},
  adiabatic:{selector:'[data-adiabatic-stage]',load:()=>import('./adiabatic-three.js?v=122'),exportName:'mountAdiabatic3D'},
  spring_series:{selector:'[data-spring-pair-figure]',load:()=>import('./paired-springs-practice.js?v=122'),exportName:'mountSpringSeries3D'},
  spring_parallel:{selector:'[data-spring-pair-figure]',load:()=>import('./paired-springs-practice.js?v=122'),exportName:'mountSpringParallel3D'},
  gravitational_force:{selector:'[data-gravity-stage]',load:()=>import('./gravity-balance-three.js?v=122'),exportName:'mountGravityBalance3D'},
  spring_energy:{selector:'[data-spring-energy-stage]',load:()=>import('./spring-energy-practice.js?v=122'),exportName:'mountSpringEnergy3D'},
  lens_power:{selector:'.focal-rail-stage',load:()=>import('./focal-rail-three.js?v=122'),exportName:'mountLensPower3D'},
  lenses_contact:{selector:'.focal-rail-stage',load:()=>import('./focal-rail-three.js?v=122'),exportName:'mountContactLenses3D'},
  refrigerator:{selector:'[data-refrigerator-stage]',load:()=>import('./refrigerator-three.js?v=122'),exportName:'mountRefrigerator3D'},
  vertical_circle:{selector:'[data-vertical-circle-stage]',load:()=>import('./vertical-circle-three.js?v=122'),exportName:'mountVerticalCircle3D'},
  open_pipe:{selector:'[data-acoustic-resonance-stage]',load:()=>import('./acoustic-resonance-three.js?v=122'),exportName:'mountOpenPipe3D'},
  closed_pipe:{selector:'[data-acoustic-resonance-stage]',load:()=>import('./acoustic-resonance-three.js?v=122'),exportName:'mountClosedPipe3D'},
  helmholtz:{selector:'[data-acoustic-resonance-stage]',load:()=>import('./acoustic-resonance-three.js?v=122'),exportName:'mountHelmholtz3D'},
  rotational_inertia:{selector:'[data-rotor-stage]',load:()=>import('./rotor-family-three.js?v=122'),exportName:'mountRotorInertia3D'},
  angular_accel:{selector:'[data-rotor-stage]',load:()=>import('./rotor-family-three.js?v=122'),exportName:'mountAngularAcceleration3D'},
  rolling:{selector:'[data-rotor-stage]',load:()=>import('./rotor-family-three.js?v=122'),exportName:'mountRolling3D'},
  otto_cycle:{selector:'[data-engine-cycle-stage]',load:()=>import('./engine-cycle-three.js?v=122'),exportName:'mountOtto3D'},
  diesel_cycle:{selector:'[data-engine-cycle-stage]',load:()=>import('./engine-cycle-three.js?v=122'),exportName:'mountDiesel3D'},
  stirling_regenerator:{selector:'[data-engine-cycle-stage]',load:()=>import('./engine-cycle-three.js?v=122'),exportName:'mountStirling3D'},
  separated_lenses:{selector:'.imaging-rail-stage',load:()=>import('./imaging-rail-three.js?v=122'),exportName:'mountSeparatedLenses3D'},
  magnifier:{selector:'.imaging-rail-stage',load:()=>import('./imaging-rail-three.js?v=122'),exportName:'mountMagnifier3D'},
  telescope:{selector:'.imaging-rail-stage',load:()=>import('./imaging-rail-three.js?v=122'),exportName:'mountTelescope3D'},
  microscope:{selector:'.imaging-rail-stage',load:()=>import('./imaging-rail-three.js?v=122'),exportName:'mountMicroscope3D'},
  pinhole:{selector:'.imaging-rail-stage',load:()=>import('./imaging-rail-three.js?v=122'),exportName:'mountPinhole3D'},
  string_speed:{selector:'[data-string-stage]',load:()=>import('./string-laboratory-three.js?v=122'),exportName:'mountStringSpeed3D'},
  string_resonance:{selector:'[data-string-stage]',load:()=>import('./string-laboratory-three.js?v=122'),exportName:'mountStringResonance3D'},
  string_boundary:{selector:'[data-string-stage]',load:()=>import('./string-laboratory-three.js?v=122'),exportName:'mountStringBoundary3D'},
  bead_scattering:{selector:'[data-string-stage]',load:()=>import('./string-laboratory-three.js?v=122'),exportName:'mountBeadScattering3D'},
  string_power:{selector:'[data-string-stage]',load:()=>import('./string-laboratory-three.js?v=122'),exportName:'mountStringPower3D'},
  rolling_race:{selector:'[data-rotation-demo-stage]',load:()=>import('./rotation-demos-three.js?v=122'),exportName:'mountRollingRace3D'},
  yoyo_drop:{selector:'[data-rotation-demo-stage]',load:()=>import('./rotation-demos-three.js?v=122'),exportName:'mountYoyoDrop3D'},
  angular_momentum:{selector:'[data-rotation-demo-stage]',load:()=>import('./rotation-demos-three.js?v=122'),exportName:'mountAngularMomentum3D'},
  layered_wall:{selector:'[data-heat-transport-stage]',load:()=>import('./heat-transport-three.js?v=122'),exportName:'mountLayeredWall3D'},
  transient_heat_bar:{selector:'[data-heat-transport-stage]',load:()=>import('./heat-transport-three.js?v=122'),exportName:'mountTransientBar3D'},
  convection_radiation:{selector:'[data-heat-transport-stage]',load:()=>import('./heat-transport-three.js?v=122'),exportName:'mountConvectionRadiation3D'},
  radiative_balance:{selector:'[data-heat-transport-stage]',load:()=>import('./heat-transport-three.js?v=122'),exportName:'mountRadiativeBalance3D'},
  sound:{selector:'[data-signal-stage]',load:()=>import('./signal-bench-three.js?v=122'),exportName:'mountSoundPitch3D'},
  beat:{selector:'[data-signal-stage]',load:()=>import('./signal-bench-three.js?v=122'),exportName:'mountBeats3D'},
  harmonic_timbre:{selector:'[data-signal-stage]',load:()=>import('./signal-bench-three.js?v=122'),exportName:'mountHarmonicTimbre3D'},
  camera_defocus:{selector:'.focus-optics-stage',load:()=>import('./focus-optics-three.js?v=122'),exportName:'mountCameraDefocus3D'},
  eye_correction:{selector:'.focus-optics-stage',load:()=>import('./focus-optics-three.js?v=122'),exportName:'mountEyeCorrection3D'},
  spherical_aberration:{selector:'.focus-optics-stage',load:()=>import('./focus-optics-three.js?v=122'),exportName:'mountSphericalAberration3D'},
  chromatic_lens:{selector:'.focus-optics-stage',load:()=>import('./focus-optics-three.js?v=122'),exportName:'mountChromaticLens3D'},
  sound_tdoa:{selector:'[data-acoustic-flight-stage]',load:()=>import('./acoustic-flight-three.js?v=122'),exportName:'mountSoundTdoa3D'},
  room_reverberation:{selector:'[data-acoustic-flight-stage]',load:()=>import('./acoustic-flight-three.js?v=122'),exportName:'mountReverberation3D'},
  vapor_pressure:{selector:'[data-pressure-cell-stage]',load:()=>import('./pressure-cell-three.js?v=122'),exportName:'mountVaporPressure3D'},
  van_der_waals:{selector:'[data-pressure-cell-stage]',load:()=>import('./pressure-cell-three.js?v=122'),exportName:'mountVanDerWaals3D'},
  gyroscope:{selector:'[data-orbit-mechanics-stage]',load:()=>import('./orbit-mechanics-three.js?v=122'),exportName:'mountGyroscope3D'},
  rotating_planet:{selector:'[data-orbit-mechanics-stage]',load:()=>import('./orbit-mechanics-three.js?v=122'),exportName:'mountRotatingPlanet3D'},
  banked_turn:{selector:'[data-orbit-mechanics-stage]',load:()=>import('./orbit-mechanics-three.js?v=122'),exportName:'mountBankedTurn3D'},
  thin_film:{selector:'.interference-ring-stage',load:()=>import('./interference-ring-three.js?v=122'),exportName:'mountThinFilm3D'},
  newton_rings:{selector:'.interference-ring-stage',load:()=>import('./interference-ring-three.js?v=122'),exportName:'mountNewtonRings3D'},
  airy_pattern:{selector:'.interference-ring-stage',load:()=>import('./interference-ring-three.js?v=122'),exportName:'mountAiryPattern3D'},
  capacitor_series:{selector:'[data-cap-board-stage]',load:()=>import('./capacitor-board-three.js?v=122'),exportName:'mountCapacitorSeries3D'},
  capacitor_parallel:{selector:'[data-cap-board-stage]',load:()=>import('./capacitor-board-three.js?v=122'),exportName:'mountCapacitorParallel3D'},
  charge_sharing:{selector:'[data-cap-board-stage]',load:()=>import('./capacitor-board-three.js?v=122'),exportName:'mountChargeSharing3D'},
  capacitor_plate:{selector:'[data-plate-stage]',load:()=>import('./plate-cell-three.js?v=122'),exportName:'mountCapacitorPlate3D'},
  capacitor_force:{selector:'[data-plate-stage]',load:()=>import('./plate-cell-three.js?v=122'),exportName:'mountCapacitorForce3D'},
  dielectric:{selector:'[data-plate-stage]',load:()=>import('./plate-cell-three.js?v=122'),exportName:'mountDielectric3D'},
  isolated_dielectric:{selector:'[data-plate-stage]',load:()=>import('./plate-cell-three.js?v=122'),exportName:'mountIsolatedDielectric3D'},
  layered_dielectric:{selector:'[data-plate-stage]',load:()=>import('./plate-cell-three.js?v=122'),exportName:'mountLayeredDielectric3D'},
  michelson:{selector:'.interferometer-lab-stage',load:()=>import('./interferometer-lab-three.js?v=122'),exportName:'mountMichelson3D'},
  fabry_perot:{selector:'.interferometer-lab-stage',load:()=>import('./interferometer-lab-three.js?v=122'),exportName:'mountFabryPerot3D'},
  fringe_visibility:{selector:'.interferometer-lab-stage',load:()=>import('./interferometer-lab-three.js?v=122'),exportName:'mountFringeVisibility3D'},
  orbit:{selector:'[data-kepler-flight-stage]',load:()=>import('./kepler-flight-three.js?v=122'),exportName:'mountCircularOrbit3D'},
  kepler:{selector:'[data-kepler-flight-stage]',load:()=>import('./kepler-flight-three.js?v=122'),exportName:'mountKeplerPeriod3D'},
  escape_speed:{selector:'[data-kepler-flight-stage]',load:()=>import('./kepler-flight-three.js?v=122'),exportName:'mountEscapeFlight3D'},
  siphon:{selector:'[data-fluid-vessels-stage]',load:()=>import('./fluid-vessels-three.js?v=122'),exportName:'mountSiphon3D'},
  stokes_settling:{selector:'[data-fluid-vessels-stage]',load:()=>import('./fluid-vessels-three.js?v=122'),exportName:'mountStokesSettling3D'},
  metacentric:{selector:'[data-fluid-vessels-stage]',load:()=>import('./fluid-vessels-three.js?v=122'),exportName:'mountMetacentric3D'},
  rc_lowpass:{selector:'[data-rc-scope-stage]',load:()=>import('./rc-scope-three.js?v=122'),exportName:'mountRcLowpass3D'},
  rc_highpass:{selector:'[data-rc-scope-stage]',load:()=>import('./rc-scope-three.js?v=122'),exportName:'mountRcHighpass3D'},
  rc_square:{selector:'[data-rc-scope-stage]',load:()=>import('./rc-scope-three.js?v=122'),exportName:'mountRcSquare3D'},
  two_stage_rc:{selector:'[data-rc-scope-stage]',load:()=>import('./rc-scope-three.js?v=122'),exportName:'mountTwoStageRc3D'},
  rc_meter_loading:{selector:'[data-rc-scope-stage]',load:()=>import('./rc-scope-three.js?v=122'),exportName:'mountRcMeterLoading3D'},
  relative_motion:{selector:'[data-motion-observatory-stage]',load:()=>import('./motion-observatory-three.js?v=122'),exportName:'mountRelativeMotion3D'},
  average_speed:{selector:'[data-motion-observatory-stage]',load:()=>import('./motion-observatory-three.js?v=122'),exportName:'mountAverageSpeed3D'},
  drag_fall:{selector:'[data-motion-observatory-stage]',load:()=>import('./motion-observatory-three.js?v=122'),exportName:'mountDragFall3D'},
  collision_2d:{selector:'[data-impact-stage]',load:()=>import('./impact-lab-three.js?v=122'),exportName:'mountObliqueImpact3D'},
  newton_cradle:{selector:'[data-impact-stage]',load:()=>import('./impact-lab-three.js?v=122'),exportName:'mountNewtonCradle3D'},
  moving_wall:{selector:'[data-impact-stage]',load:()=>import('./impact-lab-three.js?v=122'),exportName:'mountMovingWall3D'},
  collision_spring:{selector:'[data-impact-stage]',load:()=>import('./impact-lab-three.js?v=122'),exportName:'mountCollisionSpring3D'},
  battery_series:{selector:'[data-power-board-stage]',load:()=>import('./power-board-three.js?v=122'),exportName:'mountBatterySeries3D'},
  battery_parallel:{selector:'[data-power-board-stage]',load:()=>import('./power-board-three.js?v=122'),exportName:'mountBatteryParallel3D'},
  max_power:{selector:'[data-power-board-stage]',load:()=>import('./power-board-three.js?v=122'),exportName:'mountMaximumPower3D'},
  kirchhoff_loop:{selector:'[data-inline-network-stage]',load:()=>import('./inline-network-three.js?v=122'),exportName:'mountKirchhoffLoop3D'},
  two_meshes:{selector:'[data-inline-network-stage]',load:()=>import('./inline-network-three.js?v=122'),exportName:'mountTwoMeshes3D'},
  thevenin_norton:{selector:'[data-inline-network-stage]',load:()=>import('./inline-network-three.js?v=122'),exportName:'mountTheveninNorton3D'},
  resistor_ladder:{selector:'[data-inline-network-stage]',load:()=>import('./inline-network-three.js?v=122'),exportName:'mountResistorLadder3D'},
  finite_double_slit:{selector:'.aperture-lab-stage',load:()=>import('./aperture-lab-three.js?v=122'),exportName:'mountFiniteDoubleSlit3D'},
  resolving_power:{selector:'.aperture-lab-stage',load:()=>import('./aperture-lab-three.js?v=122'),exportName:'mountResolvingPower3D'},
  fiber_acceptance:{selector:'.aperture-lab-stage',load:()=>import('./aperture-lab-three.js?v=122'),exportName:'mountFiberAcceptance3D'},
  water_refraction:{selector:'.wave-field-stage',load:()=>import('./wave-field-three.js?v=122'),exportName:'mountWaterRefraction3D'},
  interference:{selector:'.wave-field-stage',load:()=>import('./wave-field-three.js?v=122'),exportName:'mountInterferenceTank3D'},
  standing:{selector:'.wave-field-stage',load:()=>import('./wave-field-three.js?v=122'),exportName:'mountFixedStanding3D'},
  loop_axis:{selector:'[data-field-geometry-stage]',load:()=>import('./field-geometry-three.js?v=122'),exportName:'mountLoopAxis3D',keep:['[data-field-geometry-controls]']},
  helmholtz_coils:{selector:'[data-field-geometry-stage]',load:()=>import('./field-geometry-three.js?v=122'),exportName:'mountHelmholtzCoils3D',keep:['[data-field-geometry-controls]']},
  finite_solenoid:{selector:'[data-field-geometry-stage]',load:()=>import('./field-geometry-three.js?v=122'),exportName:'mountFiniteSolenoid3D',keep:['[data-field-geometry-controls]']},
  toroid:{selector:'[data-field-geometry-stage]',load:()=>import('./field-geometry-three.js?v=122'),exportName:'mountToroid3D',keep:['[data-field-geometry-controls]']},
  compass_coil:{selector:'[data-field-geometry-stage]',load:()=>import('./field-geometry-three.js?v=122'),exportName:'mountCompassCoil3D',keep:['[data-field-geometry-controls]']},
  charged_ring:{selector:'[data-field-scan-stage]',load:()=>import('./electric-field-scan-three.js?v=122'),exportName:'mountChargedRing3D',keep:['[data-field-scan-controls]']},
  charged_rod:{selector:'[data-field-scan-stage]',load:()=>import('./electric-field-scan-three.js?v=122'),exportName:'mountChargedRod3D',keep:['[data-field-scan-controls]']},
  charged_disk:{selector:'[data-field-scan-stage]',load:()=>import('./electric-field-scan-three.js?v=122'),exportName:'mountChargedDisk3D',keep:['[data-field-scan-controls]']},
  charged_solid_sphere:{selector:'[data-field-scan-stage]',load:()=>import('./electric-field-scan-three.js?v=122'),exportName:'mountChargedSolidSphere3D',keep:['[data-field-scan-controls]']},
  charged_plane:{selector:'[data-field-scan-stage]',load:()=>import('./electric-field-scan-three.js?v=122'),exportName:'mountChargedPlane3D',keep:['[data-field-scan-controls]']},
  large_pendulum:{selector:'[data-pendulum-bench-stage]',load:()=>import('./pendulum-bench-three.js?v=122'),exportName:'mountLargePendulum3D'},
  physical_pendulum:{selector:'[data-pendulum-bench-stage]',load:()=>import('./pendulum-bench-three.js?v=122'),exportName:'mountPhysicalPendulum3D'},
  torsion_pendulum:{selector:'[data-pendulum-bench-stage]',load:()=>import('./pendulum-bench-three.js?v=122'),exportName:'mountTorsionPendulum3D'},
  photoelasticity:{selector:'.field-optical-stage',load:()=>import('./field-optical-measurements-three.js?v=122'),exportName:'mountPhotoelasticity3D'},
  em_plane_wave:{selector:'.field-optical-stage',load:()=>import('./field-optical-measurements-three.js?v=122'),exportName:'mountEMPlaneWave3D'},
  poynting_energy:{selector:'.field-optical-stage',load:()=>import('./field-optical-measurements-three.js?v=122'),exportName:'mountPoyntingEnergy3D'},
  emf_compensation:{selector:'[data-precision-circuit-stage]',load:()=>import('./precision-circuit-three.js?v=122'),exportName:'mountEmfCompensation3D'},
  kelvin_four_wire:{selector:'[data-precision-circuit-stage]',load:()=>import('./precision-circuit-three.js?v=122'),exportName:'mountKelvinFourWire3D'},
  star_delta:{selector:'[data-precision-circuit-stage]',load:()=>import('./precision-circuit-three.js?v=122'),exportName:'mountStarDelta3D'},
  damped:{selector:'[data-oscillator-station-stage]',load:()=>import('./oscillator-station-three.js?v=122'),exportName:'mountDampedCart3D',keep:['[data-oscillator-station-controls]']},
  resonance:{selector:'[data-oscillator-station-stage]',load:()=>import('./oscillator-station-three.js?v=122'),exportName:'mountForcedResonance3D',keep:['[data-oscillator-station-controls]']},
  spring_period:{selector:'[data-oscillator-station-stage]',load:()=>import('./oscillator-station-three.js?v=122'),exportName:'mountSpringPeriod3D',keep:['[data-oscillator-station-controls]']},
  oscillator_energy:{selector:'[data-oscillator-station-stage]',load:()=>import('./oscillator-station-three.js?v=122'),exportName:'mountOscillationEnergy3D',keep:['[data-oscillator-station-controls]']},
  phase_difference:{selector:'[data-oscillator-station-stage]',load:()=>import('./oscillator-station-three.js?v=122'),exportName:'mountPhaseDifference3D',keep:['[data-oscillator-station-controls]']},
  resonance_power:{selector:'[data-oscillator-station-stage]',load:()=>import('./oscillator-station-three.js?v=122'),exportName:'mountResonancePower3D',keep:['[data-oscillator-station-controls]']},
  rl_response:{selector:'[data-coil-response-stage]',load:()=>import('./coil-response-three.js?v=122'),exportName:'mountRlResponse3D'},
  lc_oscillator:{selector:'[data-coil-response-stage]',load:()=>import('./coil-response-three.js?v=122'),exportName:'mountLcOscillator3D'},
  rlc_free:{selector:'[data-coil-response-stage]',load:()=>import('./coil-response-three.js?v=122'),exportName:'mountRlcFree3D'},
  inductor_energy:{selector:'[data-coil-response-stage]',load:()=>import('./coil-response-three.js?v=122'),exportName:'mountInductorEnergy3D'},
  potential_point:{selector:'[data-potential-bench-stage]',load:()=>import('./potential-bench-three.js?v=122'),exportName:'mountPointPotential3D',keep:['[data-potential-bench-controls]']},
  potential_pair:{selector:'[data-potential-bench-stage]',load:()=>import('./potential-bench-three.js?v=122'),exportName:'mountDipolePotential3D',keep:['[data-potential-bench-controls]']},
  equipotential_map:{selector:'[data-potential-bench-stage]',load:()=>import('./potential-bench-three.js?v=122'),exportName:'mountEquipotentialMap3D',keep:['[data-potential-bench-controls]']},
  three_charge_energy:{selector:'[data-potential-bench-stage]',load:()=>import('./potential-bench-three.js?v=122'),exportName:'mountChargeAssembly3D',keep:['[data-potential-bench-controls]']},
  electric_work_paths:{selector:'[data-potential-bench-stage]',load:()=>import('./potential-bench-three.js?v=122'),exportName:'mountElectricWorkPaths3D',keep:['[data-potential-bench-controls]']},
  elliptic_orbit:{selector:'[data-orbital-survey-stage]',load:()=>import('./orbital-survey-three.js?v=122'),exportName:'mountEllipticOrbit3D'},
  binary_orbit:{selector:'[data-orbital-survey-stage]',load:()=>import('./orbital-survey-three.js?v=122'),exportName:'mountBinaryOrbit3D'},
  hohmann:{selector:'[data-orbital-survey-stage]',load:()=>import('./orbital-survey-three.js?v=122'),exportName:'mountHohmann3D'},
  tidal_gradient:{selector:'[data-orbital-survey-stage]',load:()=>import('./orbital-survey-three.js?v=122'),exportName:'mountTidalGradient3D'},
  reflection_wave:{selector:'.propagation-stage',load:()=>import('./propagation-three.js?v=122'),exportName:'mountFixedReflection3D'},
  dispersive_packet:{selector:'.propagation-stage',load:()=>import('./propagation-three.js?v=122'),exportName:'mountDispersivePacket3D'},
  transmission_reflection:{selector:'.propagation-stage',load:()=>import('./propagation-three.js?v=122'),exportName:'mountTransmissionReflection3D'},
  elastic_modulus:{selector:'[data-wire-specimen-stage]',load:()=>import('./wire-specimen-three.js?v=122'),exportName:'mountWireExtension3D',keep:['[data-wire-specimen-controls]']},
  resistivity:{selector:'[data-wire-specimen-stage]',load:()=>import('./wire-specimen-three.js?v=122'),exportName:'mountWireResistivity3D',keep:['[data-wire-specimen-controls]']},
  wire_stretch:{selector:'[data-wire-specimen-stage]',load:()=>import('./wire-specimen-three.js?v=122'),exportName:'mountWireDrawing3D',keep:['[data-wire-specimen-controls]']},
  half_rectifier:{selector:'[data-diode-bench-stage]',load:()=>import('./diode-bench-three.js?v=122'),exportName:'mountHalfRectifier3D'},
  bridge_rectifier:{selector:'[data-diode-bench-stage]',load:()=>import('./diode-bench-three.js?v=122'),exportName:'mountBridgeRectifier3D'},
  rectifier_filter:{selector:'[data-diode-bench-stage]',load:()=>import('./diode-bench-three.js?v=122'),exportName:'mountRectifierFilter3D'},
  zener_regulator:{selector:'[data-diode-bench-stage]',load:()=>import('./diode-bench-three.js?v=122'),exportName:'mountZenerRegulator3D'},
  work:{selector:'[data-force-rail-stage]',load:()=>import('./force-rail-three.js?v=122'),exportName:'mountWorkRail3D'},
  impulse:{selector:'[data-force-rail-stage]',load:()=>import('./force-rail-three.js?v=122'),exportName:'mountImpulseRail3D'},
  table_hanging:{selector:'[data-force-rail-stage]',load:()=>import('./force-rail-three.js?v=122'),exportName:'mountTableHanging3D'},
  contact_carts:{selector:'[data-force-rail-stage]',load:()=>import('./force-rail-three.js?v=122'),exportName:'mountContactCarts3D'},
  standing_phase:{selector:'.wave-phenomena-stage',load:()=>import('./wave-phenomena-three.js?v=122'),exportName:'mountStandingPhase3D'},
  wave_packet:{selector:'.wave-phenomena-stage',load:()=>import('./wave-phenomena-three.js?v=122'),exportName:'mountWavePacket3D'},
  mach_cone:{selector:'.wave-phenomena-stage',load:()=>import('./wave-phenomena-three.js?v=122'),exportName:'mountMachCone3D'},
  kinetic:{selector:'[data-molecular-cell-stage]',load:()=>import('./molecular-cell-three.js?v=122'),exportName:'mountMolecularKinetic3D',keep:['[data-molecular-cell-controls]']},
  maxwell_distribution:{selector:'[data-molecular-cell-stage]',load:()=>import('./molecular-cell-three.js?v=122'),exportName:'mountMaxwellDistribution3D',keep:['[data-molecular-cell-controls]']},
  two_level_boltzmann:{selector:'[data-molecular-cell-stage]',load:()=>import('./molecular-cell-three.js?v=122'),exportName:'mountBoltzmannLevels3D',keep:['[data-molecular-cell-controls]']},
  brownian_motion:{selector:'[data-molecular-cell-stage]',load:()=>import('./molecular-cell-three.js?v=122'),exportName:'mountBrownianTracker3D',keep:['[data-molecular-cell-controls]']},
  flyback_diode:{selector:'[data-electric-measurement-stage]',load:()=>import('./electric-measurement-three.js?v=122'),exportName:'mountFlybackDiode3D'},
  diode_model:{selector:'[data-electric-measurement-stage]',load:()=>import('./electric-measurement-three.js?v=122'),exportName:'mountDiodeModel3D'},
  diode_clipper:{selector:'[data-electric-measurement-stage]',load:()=>import('./electric-measurement-three.js?v=122'),exportName:'mountDiodeClipper3D'},
  power_factor:{selector:'[data-electric-measurement-stage]',load:()=>import('./electric-measurement-three.js?v=122'),exportName:'mountPowerFactor3D'}
};

export function mountPracticeView(host, id, controls) {
  const {t, storage} = controls;
  const model = models[id];
  const diagram = model && host.querySelector(model.selector);
  if (!diagram) return null;
  const key = 'quanh-practice-view-' + id + '-v2';
  let preferred = '3d';
  try { if (storage?.getItem(key) === '2d') preferred = '2d'; }
  catch { /* The view works without stored preferences. */ }
  let quality='auto';
  const preference='quanh-3d-quality-v1';
  try {
    const stored=storage?.getItem(preference);
    if (['eco','hd','fhd','qhd','4k'].includes(stored))quality=stored;
  } catch { /* Private browsing can disable preference storage. */ }
  const shell = document.createElement('section');
  shell.className = 'practice-view';
  shell.setAttribute('aria-label', t(['Góc nhìn dụng cụ', 'Equipment view']));
  shell.innerHTML = `
    <div class="practice-view-toolbar">
      <div role="group" aria-label="${t(['Chọn cách hiển thị', 'Choose a view'])}">
        <button type="button" data-practice-view="3d">3D</button>
        <button type="button" data-practice-view="2d">2D</button>
        <button type="button" data-practice-inspect aria-pressed="false" hidden>${t(['Xem gần','Inspect'])}</button>
      </div>
      <div class="practice-camera-tools" role="group" aria-label="${t(['Điều khiển camera', 'Camera controls'])}" hidden>
        <button type="button" data-practice-orbit aria-pressed="false">${t(['Xoay góc nhìn', 'Orbit view'])}</button>
        <button type="button" data-practice-fit>${t(['Vừa bàn', 'Frame bench'])}</button>
        <button type="button" data-practice-zoom="out" aria-label="${t(['Thu nhỏ', 'Zoom out'])}">−</button>
        <button type="button" data-practice-zoom="in" aria-label="${t(['Phóng to', 'Zoom in'])}">+</button>
      </div>
    </div>
    <p class="practice-view-status" role="status" hidden></p>
    <div class="practice-three-stage" hidden></div>
    <div class="practice-render-tools" hidden>
      ${id==='ohm'? `<div class="practice-closeups">
        <button type="button" data-closeup="V">${t(['Vôn kế','Voltmeter'])}</button>
        <button type="button" data-closeup="A">${t(['Ampe kế','Ammeter'])}</button>
        <button type="button" data-closeup="board">${t(['Bảng điện','Circuit board'])}</button>
      </div>`:''}
      <label class="practice-quality">${t(['Độ nét','Quality'])}
        <select data-practice-quality>
          <option value="auto">${t(['Tự động','Auto'])}</option>
          <option value="eco">${t(['Tiết kiệm','Economy'])}</option>
          <option value="hd">HD</option><option value="fhd">Full HD</option>
          <option value="qhd">QHD</option><option value="4k">Ultra 4K</option>
        </select>
      </label>
      <button type="button" data-capture>${t(['Tải ảnh 4K','Save 4K PNG'])}</button>
      <button type="button" data-expand aria-pressed="false">${t(['Toàn màn hình','Full screen'])}</button>
    </div>`;
  diagram.before(shell);
  const accessibility = document.createElement('div');
  accessibility.className = 'practice-spatial-controls';
  accessibility.hidden = true;
  diagram.after(accessibility);
  const kept = model.keep ? [...diagram.querySelectorAll(model.keep.join(','))] : [];
  const lifted = kept.map(element => {
    const marker = document.createComment('original apparatus control');
    element.before(marker);
    return {element, marker};
  });
  const stage = shell.querySelector('.practice-three-stage'), status = shell.querySelector('.practice-view-status');
  const cameraTools = shell.querySelector('.practice-camera-tools'), orbit = shell.querySelector('[data-practice-orbit]');
  const toolbar=shell.querySelector('.practice-render-tools');
  const inspect=shell.querySelector('[data-practice-inspect]');
  function stopInspect(){
    if(inspect.getAttribute('aria-pressed')!=='true')return;
    inspect.setAttribute('aria-pressed','false');
    view?.inspect(false);
    notice();
  }
  const qualityMenu=shell.querySelector('[data-practice-quality]');
  qualityMenu.value=quality;
  qualityMenu.addEventListener('change',()=>{
    quality=qualityMenu.value;
    view?.setQuality(quality);
    try {storage?.setItem(preference,quality);} catch { /* Local selection only. */ }
  });
  const expand=shell.querySelector('[data-expand]');
  const resizeMode=()=>{
    const active=document.fullscreenElement===shell || shell.classList.contains('practice-expanded');
    expand.setAttribute('aria-pressed',String(active));
    expand.textContent=active ? t(['Thu gọn','Exit full screen']) : t(['Toàn màn hình','Full screen']);
  };
  const escape=event=>{
    if(event.key==='Escape'){stopInspect();shell.classList.remove('practice-expanded');resizeMode();}
  };
  document.addEventListener('fullscreenchange',resizeMode);
  document.addEventListener('keydown',escape);
  expand.onclick=async()=>{
    if(document.fullscreenElement===shell)await document.exitFullscreen();
    else if(shell.classList.contains('practice-expanded'))shell.classList.remove('practice-expanded');
    else {
      try {await shell.requestFullscreen();}
      catch {if(alive)shell.classList.add('practice-expanded');}
    }
    resizeMode();
  };
  shell.querySelector('[data-capture]').onclick=async event=>{
    if(!view)return;
    const btn=event.currentTarget;
    btn.disabled=true;
    try {
      const image=await view.capture();
      if(!alive)return;
      const anchor=document.createElement('a');
      anchor.href=URL.createObjectURL(image);
      anchor.download='Quanh-Lab-'+id+'-3840x2160.png';
      anchor.click();
      setTimeout(()=>URL.revokeObjectURL(anchor.href),5000);
      notice();
    } catch {
      notice(['Thiết bị chưa thể xuất ảnh 4K. Hãy thử lại khi có đủ bộ nhớ.','Unable to render a 4K image. Try again when more memory is available.']);
    } finally {btn.disabled=false;}
  };
  let view, alive = true, generation = 0, current = null, cameraState = controls.cameraState ?? null;
  function mark(mode) {
    current = mode;
    host.dataset.practiceShown = mode;
    for (const button of shell.querySelectorAll('[data-practice-view]')) {
      button.setAttribute('aria-pressed', String(button.dataset.practiceView === mode));
    }
  }
  function notice(copy) {
    status.hidden = !copy;
    status.textContent = copy ? t(copy) : '';
  }
  function disposeView() {
    if (view) {
      cameraState = view.snapshot();
      view.destroy();
      view = undefined;
    }
  }
  function spatial(enabled) {
    controls.apparatus?.setSpatialMode?.(enabled);
    for (const {element, marker} of lifted) {
      if (enabled) accessibility.append(element);
      else marker.after(element);
    }
    accessibility.hidden = !enabled || !lifted.length;
  }
  function show2D(copy) {
    const active = host.ownerDocument.activeElement;
    const returnFocus = stage.contains(active) || cameraTools.contains(active) || accessibility.contains(active);
    generation++;
    disposeView();
    mark('2d');
    inspect.hidden=true;
    stopInspect();
    spatial(false);
    diagram.hidden = false;
    stage.hidden = true;
    toolbar.hidden=true;
    if(document.fullscreenElement===shell)document.exitFullscreen().catch(()=>{});
    shell.classList.remove('practice-expanded');
    resizeMode();
    cameraTools.hidden = true;
    notice(copy);
    if (returnFocus) shell.querySelector(copy ? '[data-practice-view="3d"]' : '[data-practice-view="2d"]').focus();
  }
  const unavailable = [
    'Không mở được WebGL. Bài và số đo vẫn dùng được ở 2D. Chọn 3D để thử lại.',
    'WebGL is unavailable. The practice and its readings are available in 2D. Select 3D to retry.'
  ];
  async function show3D() {
    const attempt = ++generation;
    mark('3d');
    cameraTools.hidden = true;
    diagram.hidden = true;
    stage.hidden = false;
    notice(['Đang mở bàn 3D…', 'Opening the 3D bench…']);
    try {
      const [core, lab] = await Promise.all([import('./practice-three.js?v=122'), model.load(),
        document.fonts && Promise.all([400,600,700].map(weight=>
          document.fonts.load(weight+' 18px "Be Vietnam Pro"','Định luật Ohm').catch(()=>[])))]);
      if (!alive || generation !== attempt) return;
      view = core.createPracticeThree(stage, lab[model.exportName ?? 'mountBench3D'], {
        ...controls, cameraState, quality, onInspect:stopInspect,
        onUnavailable: () => queueMicrotask(() => {
          if (alive && generation === attempt) show2D(unavailable);
        })
      });
      spatial(true);
      cameraTools.hidden = false;
      inspect.hidden=false;
      toolbar.hidden=false;
      orbit.setAttribute('aria-pressed', 'false');
      notice();
    } catch (error) {
      if (alive && generation === attempt) {
        console.warn('Could not open the experiment in 3D',id,error);
        show2D(unavailable);
      }
    }
  }
  function select(mode) {
    if (mode === current) return;
    try { storage?.setItem(key, mode); }
    catch { /* Keep this selection on the open page. */ }
    if (mode === '3d') show3D();
    else show2D();
  }
  shell.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if(button===inspect && view){
      if(inspect.getAttribute('aria-pressed')==='true'){ stopInspect();return; }
      orbit.setAttribute('aria-pressed','false');
      view.setOrbit(false);
      inspect.setAttribute('aria-pressed','true');
      notice(['Chạm vào dụng cụ để phóng to. Dùng phím ← → để chọn, Enter để xem.','Tap a tool to zoom in, or use ← → to select and Enter to inspect.']);
      view.inspect(true);
      return;
    }
    stopInspect();
    if(button.dataset.closeup)view?.focus(button.dataset.closeup);
    else if (button.dataset.practiceView) select(button.dataset.practiceView);
    else if (button === orbit && view) {
      const on = orbit.getAttribute('aria-pressed') !== 'true';
      orbit.setAttribute('aria-pressed', String(on));
      notice(on?['Kéo để xoay, chạm hai lần vào dụng cụ để xem gần. Tắt xoay để thao tác.','Drag to orbit. Double tap an instrument for a close-up. Exit orbit to use the tools.']:null);
      view.setOrbit(on);
    } else if (button.hasAttribute('data-practice-fit')) view?.fit();
    else if (button.dataset.practiceZoom) view?.zoom(button.dataset.practiceZoom === 'in' ? .82 : 1.22);
  });
  if (preferred === '3d') show3D();
  else show2D();
  return {
    paint(state) { view?.paint(state); },
    snapshot() { return view ? view.snapshot() : cameraState; },
    destroy() {
      alive = false;
      document.removeEventListener('fullscreenchange',resizeMode);
      document.removeEventListener('keydown',escape);
      generation++;
      disposeView();
      spatial(false);
      delete host.dataset.practiceShown;
      diagram.hidden = false;
      accessibility.remove();
      lifted.forEach(({marker})=>marker.remove());
      shell.remove();
    }
  };
}
