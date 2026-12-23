// Canvas rendering: dusk harbor, asphalt loop with curbs, lanterns,
// grandstand, item crates and chunky top-down karts. Everything is
// vector-drawn; there are no image assets.
(function () {
  const P = HL.PALETTE;
  const scenery = HL.track.buildScenery();

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawGround(ctx, cam) {
    // Water fills the south and east edges; grass and sand the rest.
    ctx.fillStyle = P.grass;
    ctx.fillRect(cam.x, cam.y, cam.w, cam.h);
    ctx.fillStyle = P.grassDark;
    const rand = HL.seededRandom(77);
    for (let i = 0; i < 90; i++) {
      const x = rand() * HL.WORLD.width, y = rand() * HL.WORLD.height;
      if (x < cam.x - 140 || x > cam.x + cam.w + 140 || y < cam.y - 140 || y > cam.y + cam.h + 140) continue;
      ctx.beginPath();
      ctx.ellipse(x, y, 60 + rand() * 90, 34 + rand() * 50, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Harbor water along the bottom, with a sandy quay edge.
    const grad = ctx.createLinearGradient(0, 1630, 0, HL.WORLD.height);
    grad.addColorStop(0, P.waterLight);
    grad.addColorStop(1, P.water);
    ctx.fillStyle = grad;
    ctx.fillRect(cam.x, 1662, cam.w, HL.WORLD.height - 1662);
    ctx.fillStyle = P.sand;
    ctx.fillRect(cam.x, 1634, cam.w, 30);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const wx = ((i * 173) % HL.WORLD.width) + Math.sin(performance.now() / 900 + i) * 8;
      const wy = 1690 + (i * 47) % 90;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 18, wy - 5, wx + 38, wy);
      ctx.stroke();
    }
    for (const boat of scenery.boats) drawBoat(ctx, boat);
  }

  function drawBoat(ctx, boat) {
    ctx.save();
    ctx.translate(boat.x, boat.y);
    ctx.rotate(boat.angle);
    ctx.fillStyle = boat.tone > 0.5 ? '#c75146' : '#457b9d';
    ctx.beginPath();
    ctx.moveTo(-34, -11); ctx.lineTo(26, -11); ctx.lineTo(40, 0);
    ctx.lineTo(26, 11); ctx.lineTo(-34, 11); ctx.lineTo(-42, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7f3e9';
    ctx.fillRect(-14, -7, 22, 14);
    ctx.strokeStyle = '#6b4f2a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(2, -30); ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,231,0.92)';
    ctx.beginPath();
    ctx.moveTo(4, -30); ctx.lineTo(4, -4); ctx.lineTo(24, -4);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function traceCenterline(ctx) {
    const pts = HL.track.points;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }

  function drawRoad(ctx) {
    const half = HL.RACE.roadHalfWidth;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // Curb base, then asphalt, then a worn center band.
    traceCenterline(ctx);
    ctx.strokeStyle = P.curbWhite; ctx.lineWidth = half * 2 + 22; ctx.stroke();
    traceCenterline(ctx);
    ctx.strokeStyle = P.asphalt; ctx.lineWidth = half * 2; ctx.stroke();
    traceCenterline(ctx);
    ctx.strokeStyle = P.asphaltLight; ctx.lineWidth = half * 1.35; ctx.stroke();
    // Red/white curb ticks along both edges.
    const pts = HL.track.points;
    for (let i = 0; i < pts.length; i += 4) {
      const p = pts[i];
      ctx.fillStyle = (i / 4) % 2 === 0 ? P.curbRed : P.curbWhite;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(p.x + p.nx * side * (half + 5), p.y + p.ny * side * (half + 5));
        ctx.rotate(p.angle);
        ctx.fillRect(-13, -6, 26, 12);
        ctx.restore();
      }
    }
    // Dashed center line.
    ctx.save();
    traceCenterline(ctx);
    ctx.strokeStyle = 'rgba(255,248,231,0.75)';
    ctx.lineWidth = 5;
    ctx.setLineDash([26, 30]);
    ctx.stroke();
    ctx.restore();
    drawFinishLine(ctx);
    drawGridSlots(ctx);
  }

  function drawFinishLine(ctx) {
    const start = HL.track.startPoint();
    const p = HL.track.points[HL.track.START_INDEX];
    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(p.angle);
    const half = HL.RACE.roadHalfWidth;
    const cell = 17;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < Math.floor((half * 2) / cell); col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#14181c' : '#ffffff';
        ctx.fillRect(-cell + row * cell, -half + col * cell, cell, cell);
      }
    }
    ctx.restore();
    // Gantry banner over the line.
    const a = HL.track.pointAt(HL.track.START_INDEX, -half - 26);
    const b = HL.track.pointAt(HL.track.START_INDEX, half + 26);
    ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(p.angle + Math.PI / 2);
    ctx.fillStyle = 'rgba(23,50,79,0.94)';
    roundRect(ctx, -132, -21, 264, 42, 10); ctx.fill();
    ctx.strokeStyle = P.lantern; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = P.lantern;
    ctx.font = 'bold 23px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🏮 HARBOR LANTERN GP 🏮', 0, 1);
    ctx.restore();
  }

  function drawGridSlots(ctx) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    for (let slot = 0; slot < 8; slot++) {
      const row = Math.floor(slot / 2);
      const col = slot % 2 === 0 ? -44 : 44;
      const spot = HL.track.pointAt(HL.track.START_INDEX - 14 - row * 11, col);
      ctx.save();
      ctx.translate(spot.x, spot.y);
      ctx.rotate(spot.angle);
      ctx.strokeRect(-26, -19, 52, 38);
      ctx.restore();
    }
  }

  function drawScenery(ctx, cam, time) {
    for (const tent of scenery.tents) {
      if (!inView(tent, cam, 120)) continue;
      ctx.save();
      ctx.translate(tent.x, tent.y);
      ctx.fillStyle = tent.hue > 0.5 ? '#e4572e' : '#2a9d8f';
      ctx.beginPath();
      ctx.moveTo(-52, 26); ctx.lineTo(0, -40); ctx.lineTo(52, 26);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,248,231,0.9)';
      ctx.beginPath();
      ctx.moveTo(-20, 26); ctx.lineTo(0, -40); ctx.lineTo(20, 26);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    drawGrandstand(ctx);
    drawLighthouse(ctx, time);
    for (const tree of scenery.trees) {
      if (!inView(tree, cam, 80)) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(tree.x + 7, tree.y + 9, tree.r, tree.r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tree.tone > 0.6 ? '#1f6f4a' : tree.tone > 0.3 ? '#2f8f5f' : '#57a773';
      ctx.beginPath(); ctx.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(tree.x - tree.r * 0.32, tree.y - tree.r * 0.32, tree.r * 0.55, 0, Math.PI * 2); ctx.fill();
      if (tree.tone > 0.82) {
        ctx.fillStyle = '#ffb7c5';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(tree.x + Math.cos(i * 2.4) * tree.r * 0.55, tree.y + Math.sin(i * 2.4) * tree.r * 0.55, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Festival lanterns strung along the circuit.
    for (const lantern of scenery.lanterns) {
      if (!inView(lantern, cam, 70)) continue;
      const glow = 0.72 + Math.sin(time * 2.4 + lantern.phase) * 0.28;
      const g = ctx.createRadialGradient(lantern.x, lantern.y, 2, lantern.x, lantern.y, 42);
      g.addColorStop(0, `rgba(255,209,102,${0.55 * glow})`);
      g.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lantern.x, lantern.y, 42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lantern.x, lantern.y + 16); ctx.lineTo(lantern.x, lantern.y + 4); ctx.stroke();
      ctx.fillStyle = '#ff9f45';
      ctx.beginPath(); ctx.ellipse(lantern.x, lantern.y - 4, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.ellipse(lantern.x, lantern.y - 4, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawGrandstand(ctx) {
    // Bleachers facing the start straight, dotted with spectators.
    const x = 900, y = 1568;
    ctx.fillStyle = '#7a5c3e';
    roundRect(ctx, x, y, 560, 92, 8); ctx.fill();
    const rand = HL.seededRandom(4242);
    const colors = ['#ff5d73', '#ffd166', '#5ec8e6', '#f7f3e9', '#9b5de5', '#7bc950'];
    for (let row = 0; row < 4; row++) {
      ctx.fillStyle = row % 2 ? '#8d6b47' : '#6e5236';
      ctx.fillRect(x + 8, y + 8 + row * 21, 544, 18);
      for (let i = 0; i < 44; i++) {
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        ctx.beginPath();
        ctx.arc(x + 22 + i * 12.3 + rand() * 4, y + 17 + row * 21, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#17324f';
    roundRect(ctx, x + 130, y - 34, 300, 30, 7); ctx.fill();
    ctx.fillStyle = P.lantern;
    ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LANTERN BAY GRANDSTAND', x + 280, y - 13);
  }

  function drawLighthouse(ctx, time) {
    const x = 2420, y = 300;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(x + 12, y + 14, 58, 46, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#e4572e' : '#f7f3e9';
      ctx.beginPath();
      ctx.arc(x, y, 52 - i * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, 52 - i * 4, 0, Math.PI * 2); ctx.clip();
      ctx.fillRect(x - 60, y - 60 + i * 22, 120, 12);
      ctx.restore();
    }
    ctx.fillStyle = '#17324f';
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();
    const beam = 0.5 + Math.sin(time * 0.9) * 0.5;
    ctx.fillStyle = `rgba(255,230,150,${0.16 + beam * 0.14})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, 330, time * 0.45, time * 0.45 + 0.34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  }

  function inView(p, cam, pad) {
    return p.x > cam.x - pad && p.x < cam.x + cam.w + pad &&
           p.y > cam.y - pad && p.y < cam.y + cam.h + pad;
  }

  function drawCrates(ctx, race, time) {
    for (const crate of race.crates) {
      if (crate.taken > 0) continue;
      const bob = Math.sin(time * 3 + crate.bob) * 3;
      const g = ctx.createRadialGradient(crate.x, crate.y, 2, crate.x, crate.y, 34);
      g.addColorStop(0, 'rgba(255,209,102,0.65)');
      g.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(crate.x, crate.y, 34, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(crate.x, crate.y + bob);
      ctx.rotate(Math.sin(time * 2 + crate.bob) * 0.16);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      roundRect(ctx, -15, -11 + 5, 32, 32, 7); ctx.fill();
      const grad = ctx.createLinearGradient(-16, -16, 16, 16);
      grad.addColorStop(0, '#ffe29a'); grad.addColorStop(0.5, '#ffb703'); grad.addColorStop(1, '#fb8500');
      ctx.fillStyle = grad;
      roundRect(ctx, -16, -16, 32, 32, 7); ctx.fill();
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#7a3b00';
      ctx.font = 'bold 23px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 1);
      ctx.restore();
    }
    for (const rind of race.rinds) {
      ctx.save();
      ctx.translate(rind.x, rind.y);
      ctx.fillStyle = '#2f8f5f';
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef476f';
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 6.5, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#17324f';
      for (const [sx, sy] of [[-5, 0], [0, 2], [5, -1]]) {
        ctx.beginPath(); ctx.arc(sx, sy, 1.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawKart(ctx, kart, time) {
    for (const puff of kart.exhaust) {
      ctx.fillStyle = puff.boost
        ? `rgba(255,150,50,${0.75 * (1 - puff.age / 0.55)})`
        : `rgba(240,240,240,${0.4 * (1 - puff.age / 0.55)})`;
      ctx.beginPath();
      ctx.arc(puff.x, puff.y, 4 + puff.age * (puff.boost ? 26 : 15), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(kart.x, kart.y);
    ctx.rotate(kart.angle);
    // Shadow and wheels.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(3, 5, 27, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14181c';
    for (const [wx, wy] of [[15, -17], [15, 17], [-16, -18], [-16, 18]]) {
      roundRect(ctx, wx - 8, wy - 5, 16, 10, 4); ctx.fill();
      ctx.fillStyle = '#8d99ae';
      ctx.beginPath(); ctx.arc(wx, wy, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14181c';
    }
    // Chassis with nose cone and side pods.
    const body = ctx.createLinearGradient(-24, 0, 28, 0);
    body.addColorStop(0, kart.def.dark);
    body.addColorStop(0.55, kart.def.color);
    body.addColorStop(1, kart.def.color);
    ctx.fillStyle = body;
    roundRect(ctx, -24, -15, 48, 30, 11); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, -12); ctx.lineTo(34, 0); ctx.lineTo(18, 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = kart.def.dark;
    roundRect(ctx, -10, -19, 24, 8, 4); ctx.fill();
    roundRect(ctx, -10, 11, 24, 8, 4); ctx.fill();
    // Rear wing and racing stripe.
    ctx.fillStyle = kart.def.dark;
    roundRect(ctx, -30, -20, 9, 40, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-20, -3.5, 42, 7);
    // Seat, driver suit and helmet with visor.
    ctx.fillStyle = '#22262b';
    roundRect(ctx, -13, -10, 18, 20, 6); ctx.fill();
    ctx.fillStyle = kart.def.dark;
    ctx.beginPath(); ctx.ellipse(-3, 0, 9, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = kart.def.helmet;
    ctx.beginPath(); ctx.arc(2, 0, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = kart.def.color;
    ctx.beginPath(); ctx.arc(2, 0, 9.5, -0.9, 0.9); ctx.fill();
    ctx.fillStyle = '#12212e';
    ctx.beginPath(); ctx.ellipse(7.5, 0, 4.5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    // Steering wheel.
    ctx.strokeStyle = '#14181c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(13, 0, 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // Bubble shield and name plate float above the kart.
    if (kart.shield > 0) {
      ctx.strokeStyle = 'rgba(94,200,230,0.9)';
      ctx.fillStyle = 'rgba(94,200,230,0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(kart.x, kart.y, 36 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    const label = kart.def.player ? '▼ YOU' : kart.def.name;
    const w = ctx.measureText(label).width + 14;
    ctx.fillStyle = kart.def.player ? '#ffb703' : 'rgba(18,33,46,0.78)';
    roundRect(ctx, kart.x - w / 2, kart.y - 52, w, 19, 9); ctx.fill();
    ctx.fillStyle = kart.def.player ? '#17324f' : '#fff8e7';
    ctx.fillText(label, kart.x, kart.y - 38);
  }

  function drawParticles(ctx, race) {
    for (const p of race.particles) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Main scene. Camera centers the player (or the grid on the title).
  function drawScene(ctx, race, view, time) {
    const player = HL.karts.playerOf(race);
    const focus = race.phase === 'title'
      ? HL.track.pointAt(HL.track.START_INDEX + 4, 0)
      : player;
    const shakeX = race.shake > 0 ? (Math.random() - 0.5) * 14 * race.shake : 0;
    const shakeY = race.shake > 0 ? (Math.random() - 0.5) * 14 * race.shake : 0;
    const cam = {
      x: HL.clamp(focus.x - view.w / 2, 0, HL.WORLD.width - view.w) + shakeX,
      y: HL.clamp(focus.y - view.h / 2, 0, HL.WORLD.height - view.h) + shakeY,
      w: view.w, h: view.h,
    };
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    drawGround(ctx, cam);
    drawRoad(ctx);
    drawScenery(ctx, cam, time);
    drawCrates(ctx, race, time);
    const sorted = [...race.karts].sort((a, b) => a.y - b.y);
    for (const kart of sorted) drawKart(ctx, kart, time);
    drawParticles(ctx, race);
    ctx.restore();
    // Dusk vignette.
    const v = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
    v.addColorStop(0, 'rgba(10,20,50,0)');
    v.addColorStop(1, 'rgba(10,20,50,0.34)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, view.w, view.h);
    drawBanners(ctx, race, view);
    if (race.phase === 'countdown') drawCountdown(ctx, race, view);
  }

  function drawBanners(ctx, race, view) {
    race.banners.forEach((banner, i) => {
      const scale = banner.big ? 1.5 : 1;
      const alpha = banner.t < 0.15 ? banner.t / 0.15 : banner.t > 2.1 ? (2.6 - banner.t) / 0.5 : 1;
      ctx.save();
      ctx.globalAlpha = HL.clamp(alpha, 0, 1);
      ctx.font = `bold ${Math.round(34 * scale)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      const w = ctx.measureText(banner.text).width + 44;
      const y = 64 + i * 58;
      ctx.fillStyle = 'rgba(18,33,46,0.82)';
      roundRect(ctx, view.w / 2 - w / 2, y - 30 * scale, w, 52 * scale, 14); ctx.fill();
      ctx.strokeStyle = banner.color; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = banner.color;
      ctx.fillText(banner.text, view.w / 2, y + 8 * scale);
      ctx.restore();
    });
  }

  function drawCountdown(ctx, race, view) {
    const n = Math.ceil(race.countdown);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(18,33,46,0.72)';
    ctx.beginPath(); ctx.arc(view.w / 2, 118, 70, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = n === 1 ? '#7bc950' : '#ffd166';
    ctx.fillText(String(Math.max(1, n)), view.w / 2, 150);
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    const label = 'ON THE GRID — 8 KARTS · 3 LAPS';
    const w = ctx.measureText(label).width + 40;
    ctx.fillStyle = 'rgba(18,33,46,0.82)';
    roundRect(ctx, view.w / 2 - w / 2, view.h - 64, w, 42, 12); ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.fillText(label, view.w / 2, view.h - 36);
    ctx.restore();
  }

  // Sidebar minimap: the whole loop with a dot per kart.
  function drawMinimap(ctx, race, w, h) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0d3b54';
    roundRect(ctx, 0, 0, w, h, 12); ctx.fill();
    const sx = (x) => 14 + (x / HL.WORLD.width) * (w - 28);
    const sy = (y) => 10 + (y / HL.WORLD.height) * (h - 20);
    ctx.beginPath();
    HL.track.points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(sx(p.x), sy(p.y));
      else ctx.lineTo(sx(p.x), sy(p.y));
    });
    ctx.closePath();
    ctx.strokeStyle = '#f7f3e9'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = '#33393f'; ctx.lineWidth = 4; ctx.stroke();
    const start = HL.track.startPoint();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx(start.x) - 5, sy(start.y) - 5, 10, 10);
    for (const kart of race.karts) {
      ctx.fillStyle = kart.def.color;
      ctx.strokeStyle = kart.def.player ? '#ffffff' : 'rgba(0,0,0,0.5)';
      ctx.lineWidth = kart.def.player ? 2.5 : 1;
      ctx.beginPath();
      ctx.arc(sx(kart.x), sy(kart.y), kart.def.player ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  HL.render = { drawScene, drawMinimap, roundRect };
})();
