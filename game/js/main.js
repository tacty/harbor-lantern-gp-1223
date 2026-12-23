// Game wiring: input, main loop, sidebar HUD, title/finish overlays,
// and deterministic ?shot= scenes used for the entry screenshots.
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const minimap = document.getElementById('minimap');
  const minimapCtx = minimap.getContext('2d');
  const view = { w: canvas.width, h: canvas.height };
  const shot = new URLSearchParams(location.search).get('shot');

  let race = HL.karts.makeRace();
  const keys = {};
  let lastTime = performance.now();
  let finishShown = false;

  const el = (id) => document.getElementById(id);

  function playerInput() {
    return {
      steer: (keys.ArrowLeft || keys.KeyA ? -1 : 0) + (keys.ArrowRight || keys.KeyD ? 1 : 0),
      throttle: keys.ArrowUp || keys.KeyW ? 1 : 0,
      brake: !!(keys.ArrowDown || keys.KeyS),
    };
  }

  function startRace() {
    HL.audio.unlock();
    HL.audio.click();
    race = HL.karts.makeRace();
    race.phase = 'countdown';
    race.countdown = 3.999;
    finishShown = false;
    el('titleOverlay').classList.add('hidden');
    el('finishOverlay').classList.add('hidden');
  }

  function showFinish() {
    const order = HL.karts.ranked(race);
    const place = order.indexOf(HL.karts.playerOf(race)) + 1;
    el('finishTitle').innerHTML = place === 1
      ? 'YOU WIN<br><span>THE LANTERN CUP!</span>'
      : `FINISHED ${place}${['st', 'nd', 'rd'][place - 1] || 'th'}`;
    el('finishList').innerHTML = order.map((kart, i) => `
      <li class="${kart.def.player ? 'me' : ''}">
        <span class="dot" style="background:${kart.def.color}"></span>
        ${i + 1}. ${kart.def.name}
        ${kart.finished ? `— ${HL.formatTime(kart.finishTime)}` : ''}
      </li>`).join('');
    el('finishOverlay').classList.remove('hidden');
  }

  function updateHud() {
    const player = HL.karts.playerOf(race);
    const order = HL.karts.ranked(race);
    const place = order.indexOf(player) + 1;
    el('lapValue').innerHTML = `${Math.min(player.lap, HL.RACE.laps)}<span>/${HL.RACE.laps}</span>`;
    el('posValue').innerHTML = `${place}<span>/8</span>`;
    el('timeValue').textContent = HL.formatTime(race.time);
    const item = player.item ? HL.ITEMS[player.item] : null;
    el('itemIcon').textContent = item ? item.icon : '🎁';
    el('itemIcon').style.color = item ? item.color : '';
    el('itemName').textContent = item
      ? `${item.label} — ${item.blurb}`
      : 'Drive through a glowing crate';
    const kmh = Math.round(Math.abs(player.speed) * 0.62);
    el('speedValue').textContent = `${kmh} km/h${player.boost > 0 ? ' 🔥' : ''}${player.offRoad ? ' · off-road!' : ''}`;
    el('speedFill').style.width = `${HL.clamp(Math.abs(player.speed) / 392 * 100, 0, 100)}%`;
    const leader = order[0];
    el('orderList').innerHTML = order.map((kart, i) => {
      const gap = i === 0 ? 'leader'
        : kart.finished ? HL.formatTime(kart.finishTime)
        : `+${Math.max(0, (leader.totalProgress - kart.totalProgress) * 0.055).toFixed(1)}s`;
      return `<li class="${kart.def.player ? 'me' : ''}">
        <span class="place">${i + 1}</span>
        <span class="dot" style="background:${kart.def.color}"></span>
        ${kart.def.name}${kart.item ? ' 🎁' : ''}
        <span class="gap">${gap}</span>
      </li>`;
    }).join('');
    HL.render.drawMinimap(minimapCtx, race, minimap.width, minimap.height);
  }

  function frame(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    if (!shot) {
      HL.karts.stepRace(race, playerInput(), dt);
      const player = HL.karts.playerOf(race);
      if (race.phase === 'racing' || race.phase === 'finished') {
        HL.audio.engine(player.speed / 392, player.boost > 0);
      }
      if (race.phase === 'finished' && !finishShown) {
        finishShown = true;
        setTimeout(showFinish, 1400);
      }
    }
    HL.render.drawScene(ctx, race, view, now / 1000);
    updateHud();
    requestAnimationFrame(frame);
  }

  // ---- deterministic screenshot staging -------------------------------
  function place(kart, offsetFromStart, lateral, lap, speed) {
    const index = HL.track.START_INDEX + offsetFromStart;
    const spot = HL.track.pointAt(index, lateral);
    kart.x = spot.x; kart.y = spot.y; kart.angle = spot.angle;
    kart.index = spot.index; kart.lateral = lateral;
    kart.speed = speed || 240;
    kart.lap = lap;
    kart.totalProgress = (lap - 1) * HL.track.points.length +
      HL.track.progressFromStart(spot.index);
    kart.exhaust = [];
    for (let i = 1; i <= 5; i++) {
      kart.exhaust.push({
        x: kart.x - Math.cos(kart.angle) * (24 + i * 9),
        y: kart.y - Math.sin(kart.angle) * (24 + i * 9),
        age: i * 0.09, boost: kart.boost > 0,
      });
    }
  }

  function stageShot(name) {
    const byName = Object.fromEntries(race.karts.map((k) => [k.def.name, k]));
    if (name === 'cover') {
      // Mid-race on lap 2, charging at the finish gantry in 2nd place,
      // pack close behind, item crates glowing ahead on the straight.
      race.phase = 'racing';
      race.time = 74.6;
      el('titleOverlay').classList.add('hidden');
      byName.MIO.boost = 0.8;
      place(byName.MIO, 18, -38, 2, 285);
      byName.YOU.item = 'nitro';
      byName.YOU.boost = 1.2;
      place(byName.YOU, 4, 34, 2, 318);
      byName.KAI.item = 'shield'; byName.KAI.shield = 4;
      place(byName.KAI, -7, -52, 2, 272);
      place(byName.SORA, -12, 58, 2, 264);
      place(byName.YUKI, -20, -18, 2, 255);
      place(byName.REN, -26, 44, 2, 248);
      place(byName.HANA, -33, -58, 2, 240);
      place(byName.TAO, -39, 8, 2, 232);
      race.banners.push({ text: 'LAP 2 / 3 — MIO LEADS, YOU ARE 2nd!', t: 0.6, color: '#ffd166' });
      HL.karts.burst(race, byName.YOU.x + 40, byName.YOU.y - 30, '#ffd166', 16);
    } else if (name === 'grid') {
      race.phase = 'countdown';
      race.countdown = 2.4;
      el('titleOverlay').classList.add('hidden');
    } else if (name === 'win') {
      race.phase = 'finished';
      race.time = 168.4;
      el('titleOverlay').classList.add('hidden');
      const order = ['YOU', 'MIO', 'KAI', 'SORA', 'YUKI', 'REN', 'HANA', 'TAO'];
      order.forEach((name2, i) => {
        const kart = byName[name2];
        place(kart, 26 - i * 10, (i % 2 ? 42 : -42), 4, 210 - i * 9);
        kart.finished = i < 4;
        kart.finishTime = 168.4 + i * 2.3;
        kart.lap = 3;
      });
      byName.YOU.lap = 3;
      for (let i = 0; i < 5; i++) {
        HL.karts.burst(race, byName.YOU.x - 260 + i * 60, byName.YOU.y - 90 + (i % 2) * 110,
          ['#ff5d73', '#ffd166', '#5ec8e6', '#7bc950', '#f15bb5'][i], 22);
      }
      showFinish();
      // Keep the banner visible beside the results card.
      el('finishOverlay').style.background = 'transparent';
      el('finishOverlay').style.justifyContent = 'flex-end';
      el('finishOverlay').style.paddingRight = '26px';
    }
    // title shot: leave the default title state untouched.
  }

  window.addEventListener('keydown', (event) => {
    keys[event.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === 'Space') HL.karts.useItem(race, HL.karts.playerOf(race));
    if (event.code === 'KeyR') startRace();
    if (event.code === 'Enter' && race.phase === 'title') startRace();
  });
  window.addEventListener('keyup', (event) => { keys[event.code] = false; });
  el('startBtn').addEventListener('click', startRace);
  el('againBtn').addEventListener('click', startRace);
  canvas.addEventListener('pointerdown', () => HL.audio.unlock());

  if (shot) stageShot(shot);
  requestAnimationFrame(frame);
})();
