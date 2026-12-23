// The circuit: a closed Catmull-Rom loop around a lantern-lit harbor.
// The centerline is sampled once; physics, AI, ranking and the minimap
// all read from the same samples.
(function () {
  // Control points wind clockwise: start straight along the south quay,
  // a hairpin by the lighthouse, an S-bend past the fish market, then a
  // fast sweep home under the festival lanterns.
  const CONTROL = [
    [620, 1420], [1150, 1460], [1680, 1420], [2080, 1280],
    [2260, 980], [2140, 660], [2260, 380], [1960, 220],
    [1520, 330], [1180, 210], [820, 330], [520, 240],
    [330, 520], [470, 830], [330, 1120], [430, 1360],
  ];
  const SAMPLES_PER_SEGMENT = 26;

  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return {
      x: 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      y: 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
    };
  }

  const points = [];
  for (let i = 0; i < CONTROL.length; i++) {
    const p0 = CONTROL[(i - 1 + CONTROL.length) % CONTROL.length];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % CONTROL.length];
    const p3 = CONTROL[(i + 2) % CONTROL.length];
    for (let j = 0; j < SAMPLES_PER_SEGMENT; j++) {
      points.push(catmullRom(p0, p1, p2, p3, j / SAMPLES_PER_SEGMENT));
    }
  }
  // Tangents, normals and cumulative arc length for every sample.
  let length = 0;
  for (let i = 0; i < points.length; i++) {
    const prev = points[(i - 1 + points.length) % points.length];
    const next = points[(i + 1) % points.length];
    const dx = next.x - prev.x, dy = next.y - prev.y;
    const mag = Math.hypot(dx, dy) || 1;
    points[i].tx = dx / mag; points[i].ty = dy / mag;
    points[i].nx = -points[i].ty; points[i].ny = points[i].tx;
    points[i].angle = Math.atan2(dy, dx);
    if (i > 0) length += Math.hypot(points[i].x - prev.x, points[i].y - prev.y);
    points[i].dist = length;
  }
  const totalLength = length +
    Math.hypot(points[0].x - points[points.length - 1].x,
               points[0].y - points[points.length - 1].y);

  // The start/finish line sits on the south straight, sample 10.
  const START_INDEX = 10;

  function pointAt(index, lateral) {
    const n = points.length;
    const i = ((Math.round(index) % n) + n) % n;
    const p = points[i];
    return {
      x: p.x + p.nx * (lateral || 0),
      y: p.y + p.ny * (lateral || 0),
      angle: p.angle, index: i,
    };
  }

  // Nearest centerline sample to a world position. Searches a window
  // around the kart's last known index first (karts move continuously),
  // falling back to a coarse full scan when the window looks wrong.
  function nearest(x, y, hint) {
    const n = points.length;
    let best = -1, bestD = Infinity;
    const scan = (from, to) => {
      for (let k = from; k <= to; k++) {
        const i = ((k % n) + n) % n;
        const d = (points[i].x - x) ** 2 + (points[i].y - y) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      }
    };
    if (hint != null) scan(hint - 40, hint + 40);
    if (bestD > 320 * 320) { bestD = Infinity; scan(0, n - 1); }
    const p = points[best];
    const lateral = (x - p.x) * p.nx + (y - p.y) * p.ny;
    return { index: best, lateral, distance: Math.sqrt(bestD), point: p };
  }

  // Signed sample distance from the start line, in (-n/2, n/2].
  function progressFromStart(index) {
    const n = points.length;
    let d = (index - START_INDEX) % n;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    return d;
  }

  // Item crates: rows of four across the road at six spots per lap.
  function buildItemCrates() {
    const crates = [];
    const rows = [22, 84, 146, 208, 270, 332, 388];
    for (const idx of rows) {
      for (const lateral of [-72, -24, 24, 72]) {
        const p = pointAt(idx, lateral);
        crates.push({ x: p.x, y: p.y, index: idx, lateral, taken: 0, bob: (idx + lateral) % 7 });
      }
    }
    return crates;
  }

  // Scenery anchors, kept clear of the asphalt by checking lateral
  // distance from the centerline at scatter time.
  function buildScenery() {
    const rand = HL.seededRandom(20261223);
    const trees = [], lanterns = [], tents = [], boats = [];
    let guard = 0;
    while (trees.length < 150 && guard++ < 4000) {
      const x = 80 + rand() * (HL.WORLD.width - 160);
      const y = 80 + rand() * 1380; // keep trees out of the harbor water
      const near = nearest(x, y, null);
      if (near.distance < HL.RACE.roadHalfWidth + 46) continue;
      trees.push({ x, y, r: 20 + rand() * 22, tone: rand() });
    }
    for (let i = 0; i < points.length; i += 13) {
      const side = (i / 13) % 2 === 0 ? 1 : -1;
      const p = pointAt(i, side * (HL.RACE.roadHalfWidth + 30));
      lanterns.push({ x: p.x, y: p.y, phase: rand() * Math.PI * 2 });
    }
    const tentSpots = [[980, 1080], [1080, 1010], [1560, 760], [1660, 830], [760, 700], [1880, 1080]];
    for (const [x, y] of tentSpots) tents.push({ x, y, hue: rand() });
    for (let i = 0; i < 9; i++) {
      boats.push({ x: 120 + rand() * 1900, y: 1690 + rand() * 80, angle: rand() * 0.8 - 0.4, tone: rand() });
    }
    return { trees, lanterns, tents, boats };
  }

  HL.track = {
    points, totalLength, START_INDEX,
    pointAt, nearest, progressFromStart, buildItemCrates, buildScenery,
    startPoint: () => pointAt(START_INDEX, 0),
  };
})();
