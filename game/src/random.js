// Deterministic random numbers, so a screenshot seed always stages the same
// crowd, the same kickoff scatter and the same celebration confetti.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A fixed crowd: one seeded list of seats, shirt colours and bounce phases,
// shared by every frame so the stands never flicker.
export function buildCrowd(seed, rows, cols) {
  const rand = mulberry32(seed);
  const palette = ['#ff5d5d', '#ffd23e', '#3fa7ff', '#ffffff', '#ff9f1c', '#7ee081', '#ff7ad9', '#222831'];
  const crowd = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rand() < 0.12) continue; // an empty seat keeps the stands human
      crowd.push({
        row: r,
        col: c,
        color: palette[Math.floor(rand() * palette.length)],
        phase: rand() * Math.PI * 2,
        excited: rand() < 0.2,
      });
    }
  }
  return crowd;
}
