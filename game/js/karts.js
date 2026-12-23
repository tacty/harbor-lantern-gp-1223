// Kart physics, rival AI, items and race ranking.
// Karts drive freely in world space; progress is measured by unwrapping
// the nearest centerline sample so laps and positions stay honest even
// when someone cuts across the grass.
(function () {
  const N = () => HL.track.points.length;

  function makeKart(def, slot) {
    // Two-column starting grid behind the finish line.
    const row = Math.floor(slot / 2);
    const col = slot % 2 === 0 ? -44 : 44;
    const spot = HL.track.pointAt(HL.track.START_INDEX - 14 - row * 11, col);
    return {
      def, slot, x: spot.x, y: spot.y, angle: spot.angle,
      vx: 0, vy: 0, speed: 0, steer: 0,
      index: spot.index, lateral: col,
      totalProgress: HL.track.progressFromStart(spot.index),
      lap: 1, finished: false, finishTime: 0,
      item: null, boost: 0, shield: 0, spin: 0, offRoad: false,
      aiOffset: col, aiPhase: slot * 1.7, drift: 0, exhaust: [],
    };
  }

  function makeRace() {
    return {
      karts: HL.RACERS.map((def, slot) => makeKart(def, slot)),
      crates: HL.track.buildItemCrates(),
      rinds: [], particles: [], banners: [],
      phase: 'title', // title -> countdown -> racing -> finished
      countdown: 3.999, time: 0, shake: 0,
    };
  }

  function playerOf(race) { return race.karts.find((k) => k.def.player); }

  // Ranking: finishers by time, then everyone else by total progress.
  function ranked(race) {
    return [...race.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
  }

  function grantItem(race, kart) {
    // Trailing karts draw stronger items — the classic catch-up rule.
    const order = ranked(race);
    const place = order.indexOf(kart); // 0 = leading
    const pool = place < 2 ? ['melon', 'shield', 'nitro']
      : place < 5 ? ['nitro', 'shield', 'melon', 'magnet']
      : ['nitro', 'nitro', 'magnet', 'shield'];
    kart.item = pool[Math.floor(Math.random() * pool.length)];
    if (kart.def.player) {
      race.banners.push({ text: `${HL.ITEMS[kart.item].label}!  [SPACE]`, t: 0, color: HL.ITEMS[kart.item].color });
    }
  }

  function useItem(race, kart) {
    if (!kart.item || kart.spin > 0) return;
    const item = kart.item;
    kart.item = null;
    if (item === 'nitro') {
      kart.boost = 1.6;
      burst(race, kart.x, kart.y, '#ffb703', 18);
    } else if (item === 'shield') {
      kart.shield = 6;
    } else if (item === 'melon') {
      race.rinds.push({
        x: kart.x - Math.cos(kart.angle) * 34,
        y: kart.y - Math.sin(kart.angle) * 34,
        owner: kart, age: 0,
      });
    } else if (item === 'magnet') {
      const order = ranked(race);
      const ahead = order[order.indexOf(kart) - 1];
      if (ahead) {
        kart.boost = 2.2;
        kart.angle = Math.atan2(ahead.y - kart.y, ahead.x - kart.x);
        burst(race, kart.x, kart.y, '#ef476f', 14);
      } else {
        kart.boost = 1.2;
      }
    }
    if (kart.def.player && HL.audio) HL.audio.item();
  }

  function burst(race, x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * 130;
      race.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.5, age: 0, color, r: 2 + Math.random() * 3.5,
      });
    }
  }

  // Rival steering: aim at a point ahead on the centerline, wander the
  // racing line a little, and ease off for sharp bends.
  function aiInput(race, kart, dt) {
    const lookAhead = 26 + Math.abs(kart.speed) * 0.055;
    kart.aiPhase += dt * 0.35;
    const wander = Math.sin(kart.aiPhase) * 46;
    const target = HL.track.pointAt(kart.index + lookAhead, kart.aiOffset * 0.4 + wander);
    const want = Math.atan2(target.y - kart.y, target.x - kart.x);
    const diff = HL.angleWrap(want - kart.angle);
    const bend = Math.abs(HL.angleWrap(
      HL.track.points[(kart.index + 34) % N()].angle -
      HL.track.points[kart.index].angle));
    const cruise = (252 - bend * 95) * kart.def.skill;
    // Rubber-banding keeps the pack honest but beatable.
    const gap = playerOf(race).totalProgress - kart.totalProgress;
    const catchUp = HL.clamp(gap * 0.012, -14, 18);
    return {
      steer: HL.clamp(diff * 2.4, -1, 1),
      throttle: kart.speed < cruise + catchUp ? 1 : 0.25,
      brake: Math.abs(diff) > 1.15 && kart.speed > 150,
    };
  }

  function stepKart(race, kart, input, dt) {
    const maxSpeed = (kart.boost > 0 ? 392 : 292) * (kart.def.player ? 1 : kart.def.skill + 0.02);
    const grip = kart.offRoad ? 0.55 : 1;
    if (kart.spin > 0) {
      kart.spin -= dt;
      kart.angle += dt * 9;
      kart.speed = HL.lerp(kart.speed, 30, dt * 3);
    } else {
      const steerRate = 2.55 * grip * HL.clamp(Math.abs(kart.speed) / 130, 0, 1);
      kart.steer = HL.lerp(kart.steer, input.steer, dt * 10);
      kart.angle += kart.steer * steerRate * dt * (kart.speed < 0 ? -1 : 1);
      if (input.throttle > 0) kart.speed += 235 * input.throttle * dt * grip;
      if (input.brake) kart.speed -= 300 * dt;
      kart.drift = Math.abs(kart.steer) > 0.72 && Math.abs(kart.speed) > 190 ? 1 : 0;
    }
    const drag = kart.offRoad ? 1.5 : 0.42;
    kart.speed -= kart.speed * drag * dt;
    if (!input.throttle && !input.brake) kart.speed -= kart.speed * 0.5 * dt;
    kart.speed = HL.clamp(kart.speed, -95, kart.offRoad && kart.boost <= 0 ? 168 : maxSpeed);
    kart.boost = Math.max(0, kart.boost - dt);
    kart.shield = Math.max(0, kart.shield - dt);

    kart.x += Math.cos(kart.angle) * kart.speed * dt;
    kart.y += Math.sin(kart.angle) * kart.speed * dt;
    kart.x = HL.clamp(kart.x, 30, HL.WORLD.width - 30);
    kart.y = HL.clamp(kart.y, 30, HL.WORLD.height - 30);

    // Progress unwrap: compare new sample index with the previous one
    // across the start-line seam.
    const near = HL.track.nearest(kart.x, kart.y, kart.index);
    let delta = near.index - kart.index;
    if (delta > N() / 2) delta -= N();
    if (delta < -N() / 2) delta += N();
    kart.totalProgress += delta;
    kart.index = near.index;
    kart.lateral = near.lateral;
    kart.offRoad = Math.abs(near.lateral) > HL.RACE.roadHalfWidth;
    const lapNow = Math.floor(kart.totalProgress / N()) + 1;
    if (lapNow > kart.lap && !kart.finished) {
      kart.lap = lapNow;
      if (kart.lap > HL.RACE.laps) {
        kart.finished = true;
        kart.finishTime = race.time;
        if (kart.def.player) finishRace(race);
        else race.banners.push({ text: `${kart.def.name} FINISHED`, t: 0, color: kart.def.color });
      } else if (kart.def.player) {
        race.banners.push({
          text: kart.lap === HL.RACE.laps ? 'FINAL LAP!' : `LAP ${kart.lap} / ${HL.RACE.laps}`,
          t: 0, color: '#ffd166',
        });
        if (HL.audio) HL.audio.lap();
      }
    }

    // Exhaust puffs, stronger under boost.
    if (Math.abs(kart.speed) > 60 && Math.random() < 0.55) {
      kart.exhaust.push({
        x: kart.x - Math.cos(kart.angle) * 24,
        y: kart.y - Math.sin(kart.angle) * 24,
        age: 0, boost: kart.boost > 0,
      });
    }
    kart.exhaust = kart.exhaust.filter((p) => (p.age += dt) < 0.55);
  }

  function finishRace(race) {
    race.phase = 'finished';
    const place = ranked(race).indexOf(playerOf(race)) + 1;
    race.banners.push({
      text: place === 1 ? '🏆 YOU WIN THE LANTERN CUP!' : `FINISH — ${place}${['st','nd','rd'][place - 1] || 'th'} PLACE`,
      t: 0, color: '#ffd166', big: true,
    });
    if (HL.audio) HL.audio.fanfare(place === 1);
  }

  function collideKarts(race) {
    const ks = race.karts;
    for (let i = 0; i < ks.length; i++) {
      for (let j = i + 1; j < ks.length; j++) {
        const a = ks[i], b = ks[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01 && d < 40) {
          const push = (40 - d) / 2;
          const ux = dx / d, uy = dy / d;
          a.x -= ux * push; a.y -= uy * push;
          b.x += ux * push; b.y += uy * push;
          const swap = (a.speed - b.speed) * 0.22;
          a.speed -= swap; b.speed += swap;
          if ((a.def.player || b.def.player) && Math.abs(swap) > 26) race.shake = 0.25;
        }
      }
    }
  }

  function stepPickups(race, dt) {
    for (const crate of race.crates) {
      if (crate.taken > 0) { crate.taken -= dt; continue; }
      for (const kart of race.karts) {
        if (kart.item || kart.finished) continue;
        if (Math.hypot(kart.x - crate.x, kart.y - crate.y) < 34) {
          crate.taken = 7;
          grantItem(race, kart);
          burst(race, crate.x, crate.y, '#ffd166', 10);
          break;
        }
      }
    }
    race.rinds = race.rinds.filter((rind) => {
      rind.age += dt;
      if (rind.age > 25) return false;
      for (const kart of race.karts) {
        if (kart === rind.owner && rind.age < 1.2) continue;
        if (Math.hypot(kart.x - rind.x, kart.y - rind.y) < 26) {
          if (kart.shield > 0) {
            kart.shield = 0;
            burst(race, kart.x, kart.y, '#5ec8e6', 12);
          } else {
            kart.spin = 1.15;
            burst(race, kart.x, kart.y, '#7bc950', 14);
            if (kart.def.player) {
              race.shake = 0.4;
              race.banners.push({ text: 'SLIPPED ON A MELON RIND!', t: 0, color: '#7bc950' });
            }
          }
          return false;
        }
      }
      return true;
    });
    // Rivals use items on their own schedule.
    for (const kart of race.karts) {
      if (!kart.def.player && kart.item && Math.random() < dt * 0.28) useItem(race, kart);
    }
  }

  function stepRace(race, playerInput, dt) {
    race.banners = race.banners.filter((b) => (b.t += dt) < 2.6);
    race.particles = race.particles.filter((p) => {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.92; p.vy *= 0.92;
      return p.age < p.life;
    });
    race.shake = Math.max(0, race.shake - dt);
    if (race.phase === 'countdown') {
      const before = Math.ceil(race.countdown);
      race.countdown -= dt;
      const after = Math.ceil(race.countdown);
      if (after !== before && HL.audio) HL.audio.count(after);
      if (race.countdown <= 0) {
        race.phase = 'racing';
        race.banners.push({ text: 'GO!', t: 0, color: '#7bc950', big: true });
        if (HL.audio) HL.audio.count(0);
      }
      return;
    }
    if (race.phase !== 'racing' && race.phase !== 'finished') return;
    race.time += dt;
    for (const kart of race.karts) {
      const input = kart.def.player
        ? playerInput
        : (kart.finished ? { steer: 0, throttle: 0.4, brake: false } : aiInput(race, kart, dt));
      stepKart(race, kart, input, dt);
    }
    collideKarts(race);
    stepPickups(race, dt);
  }

  HL.karts = { makeRace, playerOf, ranked, useItem, stepRace, burst };
})();
