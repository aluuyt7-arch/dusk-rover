export const LEVELS = [
  {
    id: 1,
    name: 'MESA RUN',
    hint: 'Smooth throttle over the twin ridges to build momentum.',
    spawn: { x: 180, y: 310 },
    goalX: 2550,
    segments: [
      { x: 0, y: 400 },
      { x: 520, y: 400 },
      { x: 760, y: 330 },
      { x: 1020, y: 410 },
      { x: 1380, y: 410 },
      { x: 1620, y: 300 },
      { x: 1820, y: 300 },
      { x: 2060, y: 390 },
      { x: 2800, y: 390 }
    ],
    bridges: [],
    obstacles: [
      { x: 1210, y: 382, w: 48, h: 48, angle: 0, isStatic: false }
    ]
  },
  {
    id: 2,
    name: 'TITANIUM SPAN',
    hint: 'Cross the articulated suspension bridge without slamming the brakes.',
    spawn: { x: 180, y: 290 },
    goalX: 2850,
    segments: [
      { x: 0, y: 380 },
      { x: 640, y: 380 },
      { x: 760, y: 430 },
      { x: 760, y: 820 }
    ],
    secondTerrain: [
      { x: 1520, y: 820 },
      { x: 1520, y: 430 },
      { x: 1640, y: 380 },
      { x: 2080, y: 380 },
      { x: 2300, y: 310 },
      { x: 2520, y: 390 },
      { x: 3100, y: 390 }
    ],
    bridges: [
      { startX: 740, startY: 386, endX: 1540, endY: 386, planks: 12 }
    ],
    obstacles: [
      { x: 1960, y: 350, w: 46, h: 46, angle: 0, isStatic: false },
      { x: 2010, y: 350, w: 46, h: 46, angle: 0, isStatic: false }
    ]
  },
  {
    id: 3,
    name: 'DUSK CANYON',
    hint: 'Use mid-air pitch control (REV/GAS) to land flat on the downslopes.',
    spawn: { x: 180, y: 280 },
    goalX: 3350,
    segments: [
      { x: 0, y: 370 },
      { x: 480, y: 370 },
      { x: 720, y: 270 },
      { x: 960, y: 430 },
      { x: 1240, y: 430 }
    ],
    secondTerrain: [
      { x: 1860, y: 430 },
      { x: 2150, y: 430 },
      { x: 2420, y: 290 },
      { x: 2700, y: 410 },
      { x: 3600, y: 410 }
    ],
    bridges: [
      { startX: 1220, startY: 425, endX: 1880, endY: 425, planks: 10 }
    ],
    obstacles: [
      { x: 2950, y: 380, w: 54, h: 54, angle: 0, isStatic: false }
    ]
  }
];
