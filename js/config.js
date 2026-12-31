export const PALETTE = {
  skyTop: '#090D16',
  skyMid: '#0F172A',
  skyHorizon: '#7C2D12',
  sunGlow: 'rgba(249, 115, 22, 0.28)',
  sunCore: '#F59E0B',
  mountainFar: '#172033',
  mountainNear: '#1E293B',

  terrainFill: '#1E293B',
  terrainStroke: '#0F172A',
  terrainTop: '#C2410C',
  terrainHighlight: '#F97316',

  bridgePlank: '#475569',
  bridgeEdge: '#94A3B8',
  bridgeJoint: '#06B6D4',

  chassis: '#334155',
  chassisDark: '#1E293B',
  rollCage: '#F97316',
  suspension: '#2DD4BF',
  wheelTire: '#090D16',
  wheelRim: '#38BDF8',
  headlight: 'rgba(253, 224, 71, 0.22)',

  goalBase: '#06B6D4',
  goalGlow: 'rgba(6, 182, 212, 0.35)',
  particleDirt: '#EA580C',
  particleSpark: '#FDE047'
};

export const PHYSICS = {
  gravityY: 1.15,
  fixedDeltaMs: 1000 / 60,
  wheelRadius: 21,
  wheelBase: 76,
  chassisWidth: 106,
  chassisHeight: 28,
  suspensionStiffness: 0.28,
  suspensionDamping: 0.22,
  maxWheelAngularSpeed: 0.56,
  driveTorque: 0.048,
  airPitchTorque: 0.0052,
  flipAngleThreshold: 2.35, // radians (~135 deg)
  flipHoldFrames: 42
};
