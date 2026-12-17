/* Brings the two cartoons to life and carries a prop from each one into the next chart.
   Cover: a wheel nut pops loose, then falls with the scroll and becomes one dot in the caption plot.
   Ballpark: each "Reveal place" click is a hit, and the ball lands on that caption's place.
   With reduced motion, or if video can't play, the still drawings and charts work as before. */
(() => {
  const {$} = window.Story;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
  const blue = getComputedStyle(document.documentElement).getPropertyValue('--blue').trim();
  const red = getComputedStyle(document.documentElement).getPropertyValue('--red').trim();
  const icons = {
    pause: '<svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><path d="M1 1h3v12H1zM8 1h3v12H8z"/></svg>',
    play: '<svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><path d="M1 1l10 6-10 6z"/></svg>'
  };

  function makeVideo(img, file, loop) {
    const video = document.createElement('video');
    video.className = 'motion-video';
    video.muted = true;
    video.playsInline = true;
    video.loop = loop;
    video.preload = 'auto';
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;
    video.style.setProperty('--motion-ratio', img.getAttribute('width') && img.getAttribute('height')
      ? img.getAttribute('width') + '/' + img.getAttribute('height') : '2560/1839');
    video.src = 'assets/images/' + file;
    img.after(video);
    return video;
  }

  // Lay a looping video over a drawing. The still image stays underneath as the fallback.
  function animate(img, file) {
    const video = makeVideo(img, file, true);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'motion-toggle';
    img.parentElement.append(button);
    let visible = false, paused = false, held = false;
    function update() {
      const run = visible && !paused && !held && !reduced.matches;
      if (run) video.play().catch(() => {});
      else video.pause();
      button.hidden = reduced.matches;
      button.innerHTML = paused ? icons.play : icons.pause;
      button.setAttribute('aria-label', paused ? 'Play the cartoon' : 'Pause the cartoon');
      if (reduced.matches) { video.classList.remove('on'); img.classList.remove('motion-hidden'); }
    }
    // If a video fails, bring the still drawing back.
    video.addEventListener('error', () => { video.classList.remove('on'); img.classList.remove('motion-hidden'); });
    video.addEventListener('playing', () => {
      if (reduced.matches) return;
      video.classList.add('on');
      img.classList.add('motion-hidden');
    });
    button.addEventListener('click', () => { paused = !paused; update(); });
    new ResizeObserver(() => button.style.setProperty('--motion-bottom', img.offsetHeight + 'px')).observe(img);
    new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; update(); }).observe(img);
    reduced.addEventListener('change', update);
    update();
    return {video, hold(value) { held = value; update(); }, get paused() { return paused; }};
  }

  /* Trails and bursts share one canvas above the page. It only runs while something is moving. */
  const fx = (() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'motion-fx';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    const ctx = canvas.getContext('2d');
    const bursts = [], points = [];
    let running = 0, density = 1;
    function resize() {
      density = Math.min(2, devicePixelRatio || 1);
      canvas.width = innerWidth * density;
      canvas.height = innerHeight * density;
    }
    addEventListener('resize', resize);
    resize();
    function draw(now) {
      running = 0;
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      while (points.length && now - points[0].t > 190) points.shift();
      ctx.lineCap = 'butt';
      ctx.strokeStyle = red;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        if (b.fresh) continue;
        const life = 1 - (now - b.t) / 190;
        ctx.globalAlpha = .5 * life;
        ctx.lineWidth = Math.max(.5, b.r * 1.5 * life);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.lineCap = 'round';
      for (let i = bursts.length - 1; i >= 0; i--) {
        const {x, y, size, born, rays} = bursts[i];
        const t = (now - born) / 480;
        if (t >= 1) { bursts.splice(i, 1); continue; }
        const out = 1 - (1 - Math.max(0, t)) ** 3;
        ctx.globalAlpha = 1 - t;
        ctx.lineWidth = size * .11 * (1 - t) + 1;
        for (let k = 0; k < rays; k++) {
          const angle = k / rays * Math.PI * 2 + .3;
          const near = size * (.65 + out * .9), far = near + size * .6 * (1 - t) * (k % 2 ? .6 : 1);
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(angle) * near, y + Math.sin(angle) * near);
          ctx.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (points.length || bursts.length) run();
    }
    function run() { if (!running) running = requestAnimationFrame(draw); }
    return {
      trail(x, y, r, now) {
        const last = points.at(-1);
        if (last && Math.hypot(x - last.x, y - last.y) < 2) return;
        points.push({x, y, r, t: now, fresh: !last || now - last.t > 80});
        run();
      },
      burst(x, y, size, rays = 10) { bursts.push({x, y, size, rays, born: performance.now()}); run(); },
      cut() { points.length = 0; }
    };
  })();

  function makeFlyer(art, name = '') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'motion-flyer ' + name);
    svg.setAttribute('viewBox', '-30 -30 60 60');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<g>' + art + '</g><circle r="20" fill="' + blue + '"/>';
    svg.style.display = 'none';
    document.body.append(svg);
    const [prop, spot] = svg.children;
    return {
      // radius is in screen pixels. dot fades the drawing into a plain chart dot.
      // squash flattens it against a surface; wall turns that surface upright.
      place(x, y, radius, turn, dot, squash = 0, wall = false) {
        const k = radius / 20, wide = k * (1 + squash * .28), flat = k * (1 - squash * .34);
        const push = squash * .34 * radius;
        svg.style.display = '';
        svg.style.transform = 'translate(' + (x + (wall ? push : 0)).toFixed(1) + 'px,' + (y + (wall ? 0 : push)).toFixed(1) +
          'px) scale(' + (wall ? flat : wide).toFixed(4) + ',' + (wall ? wide : flat).toFixed(4) + ')';
        prop.setAttribute('transform', 'rotate(' + turn.toFixed(1) + ')');
        prop.style.opacity = 1 - dot;
        spot.style.opacity = dot;
      },
      hide() { svg.style.display = 'none'; }
    };
  }
  const nutArt = '<path d="M20 0L10 17.3H-10L-20 0-10-17.3H10Z" fill="' + red + '" stroke="#141414" stroke-width="3.6" stroke-linejoin="round"/>' +
    '<path d="M-13-2L-7-12.5H4" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle r="7.5" fill="#fff" stroke="#141414" stroke-width="3.4"/>';
  const ballArt = '<circle r="19" fill="#fff" stroke="#141414" stroke-width="3"/><path d="M-11-14Q-2 0-11 14M11-14Q2 0 11 14" fill="none" stroke="' + red +
    '" stroke-width="2.6"/><path d="M-12.500-7l5-2M-9.500 0h5M-12.500 7l5 2M12.500-7l-5-2M9.500 0h-5M12.500 7l-5 2" stroke="' + red + '" stroke-width="2" stroke-linecap="round"/>';
  // How hard something is pressed against a surface, where u runs 0 to 1 between two bounces.
  const press = (u, width = .09) => Math.max(0, 1 - Math.min(u, 1 - u) / width);

  /* Cover: the nut */
  const drawing = $('.drawing img');
  const cover = animate(drawing, 'cartoon-776-loop.mp4');
  const SLIP = 1.85;          // when the wrench slips, in seconds of the loop
  const wheel = [.325, .42];  // where the nut comes off, as a share of the drawing
  const floor = [.425, .755]; // where it comes to rest
  const nut = makeFlyer(nutArt);
  const mark = document.createElement('div');
  mark.className = 'motion-mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.hidden = true;
  mark.innerHTML = '<i></i><b></b><span>your joke?</span>';
  document.body.append(mark);
  let popped = 0;      // timestamp of the slip
  let wasRunning = 0;
  let frame = 0;
  let shown = 0;       // eased scroll progress, so a jerky wheel still gives a smooth fall
  let drawnAt = 0;
  let touched = 0;     // the last surface it hit

  // The nut's own bounce across the garage floor, t seconds after the slip.
  function bounce(t) {
    const rise = .07, gravity = 2.6, up = Math.sqrt(2 * gravity * rise);
    const drop = (up + Math.sqrt(up * up + 2 * gravity * (floor[1] - wheel[1]))) / gravity;
    const x = lerp(wheel[0], floor[0], 1 - (1 - clamp(t / 1.9)) ** 2);
    const spin = 560 * (1 - (1 - clamp(t / 1.9)) ** 2);
    if (t < drop) return [x, wheel[1] - up * t + gravity * t * t / 2, spin, 0];
    let u = t - drop, speed = (gravity * drop - up) * .46;
    for (let i = 0; i < 4; i++) {
      const span = 2 * speed / gravity;
      if (u < span) return [x, floor[1] - speed * u + gravity * u * u / 2, spin, press(u / span, .16) * (.8 - i * .2)];
      u -= span;
      speed *= .46;
    }
    // At rest it hops now and then, to catch the eye.
    const beat = u % 2.6 - 1.4, hop = .42;
    if (beat > 0 && beat < hop) {
      const k = beat / hop;
      return [x, floor[1] - .05 * 4 * k * (1 - k), spin + 120 * ease(k), press(k, .15) * .6];
    }
    return [x, floor[1], spin, 0];
  }

  // The way down: off the garage floor, onto the rule under the cover, onto the headline, into the plot.
  function surfaces(from, dot, size, big) {
    const rule = $('#your-turn').getBoundingClientRect().bottom;
    const title = $('#act1 .chapter h2').getBoundingClientRect();
    const start = {x: from.left + floor[0] * from.width, y: from.top + floor[1] * from.height, r: size};
    const onTitle = {x: title.left + title.width * .74, y: title.top + title.height * .08 - big, r: big};
    const onRule = {x: lerp(start.x, onTitle.x, .5), y: rule - big, r: big};
    return [start, onRule, onTitle, {x: dot.x, y: dot.y, r: Math.max(4, dot.r)}];
  }

  function drawNut(now) {
    frame = 0;
    const plot = window.Story.plot;
    if (reduced.matches || !plot) { nut.hide(); placeMark(false); return; }
    const time = cover.video.currentTime;
    if (!popped && !cover.video.paused && wasRunning && wasRunning < SLIP && time >= SLIP) {
      popped = now;
      const box = drawing.getBoundingClientRect();
      if (scrollY < box.height) fx.burst(box.left + wheel[0] * box.width, box.top + wheel[1] * box.height, box.width * .075, 12);
    }
    wasRunning = time;
    const dot = plot.dot();
    if (!dot) return;
    const from = drawing.getBoundingClientRect();
    // Landing completes before the plot pins to the viewport, so the target is still moving naturally.
    const finish = scrollY + dot.top - innerHeight * .42;
    const begin = Math.min(40, finish * .08);
    const goal = clamp((scrollY - begin) / Math.max(1, finish - begin));
    const step = Math.min(.05, (now - drawnAt) / 1000);
    drawnAt = now;
    shown += (goal - shown) * (1 - Math.exp(-step * 11));
    if (Math.abs(goal - shown) < .0015) shown = goal;
    if (plot.position() >= .5) shown = goal;
    const p = shown;
    if (p > 0) popped ||= 1;
    const landed = p >= 1;
    const size = from.width * .025;
    if (!popped) nut.hide();
    else if (landed) {
      nut.hide();
      if (touched !== 3 && plot.position() < .5) { fx.burst(dot.x, dot.y, 26, 12); plot.ripple(); }
      touched = 3;
    } else if (p === 0) {
      const [x, y, turn, squash] = bounce((now - popped) / 1000);
      nut.place(from.left + x * from.width, from.top + y * from.height, size, turn, 0, squash);
      if (now - popped < 900) fx.trail(from.left + x * from.width, from.top + y * from.height, size, now);
      touched = 0;
    } else {
      const big = Math.min(34, innerWidth * .065);
      const stops = surfaces(from, dot, size, big);
      const top = stops[0].y, span = stops[3].y - top;
      const at = stops.map(stop => (stop.y - top) / span);
      const leg = p < at[1] ? 0 : p < at[2] ? 1 : 2;
      const a = stops[leg], b = stops[leg + 1];
      const u = clamp((p - at[leg]) / (at[leg + 1] - at[leg]));
      const height = [.16, .15, .11][leg] * innerHeight;
      const x = lerp(a.x, b.x, u);
      const y = lerp(a.y, b.y, u) - height * 4 * u * (1 - u);
      const radius = leg === 2 ? lerp(a.r, b.r, ease((u - .35) / .65)) : lerp(a.r, b.r, ease(u * 2));
      const squash = leg === 0 ? Math.max(0, 1 - (1 - u) / .07) : leg === 1 ? press(u, .08) : Math.max(0, 1 - u / .08);
      nut.place(x, y, radius, 560 + p * 1080, leg === 2 ? ease((u - .72) / .24) : 0, squash * .8);
      fx.trail(x, y, radius, now);
      if (leg > touched && touched < 3 && goal > p - .01) {
        fx.burst(a.x, a.y + a.r, a.r * 1.1, 9);
        if (leg === 2) $('#act1 .chapter h2').animate([{transform: 'none'}, {transform: 'translateY(7px)'}, {transform: 'translateY(-2px)'}, {transform: 'none'}], {duration: 340, easing: 'ease-out'});
      }
      touched = leg;
    }
    placeMark(landed && plot.position() < .5, dot);
    const onCover = p === 0 && from.bottom > 0 && !cover.paused;
    if (shown !== goal || onCover) schedule();
  }
  function placeMark(show, dot) {
    if (show) {
      mark.style.transform = 'translate(' + dot.x + 'px,' + dot.y + 'px)';
      mark.classList.toggle('flip', dot.x > dot.right - 150);
    }
    if (mark.hidden === show) mark.hidden = !show;
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(drawNut); }
  cover.video.addEventListener('playing', schedule);
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule);
  addEventListener('plotpaint', schedule);
  reduced.addEventListener('change', schedule);
  addEventListener('load', schedule);

  /* Act II: the hits */
  const PITCH = .42, HIT = .92, CONTACT = [.758, .335];
  const ball = makeFlyer(ballArt, 'motion-ball-flyer');
  let park, swing;
  const queue = [];
  let busy = false;
  let first = true;

  function setupPark(img) {
    if (park) return;
    park = animate(img, 'cartoon-625-loop.mp4');
    park.img = img;
    swing = makeVideo(img, 'cartoon-625-hit.mp4', false);
    swing.addEventListener('ended', endSwing);
  }
  function endSwing() {
    swing.classList.remove('on');
    park.video.style.opacity = '';
    if (!park.video.classList.contains('on')) park.img.classList.remove('motion-hidden');
    park.hold(false);
  }
  function contactPoint() {
    const box = park.img.getBoundingClientRect();
    return {x: box.left + CONTACT[0] * box.width, y: box.top + CONTACT[1] * box.height, box, r: Math.max(11, box.width * .028)};
  }

  // Before the swing, scroll just enough to fit the drawing and the line below it on one screen.
  // Where both can't fit, show the drawing first. The page then follows the ball down.
  function showDrawing(target, then) {
    const box = park.img.getBoundingClientRect();
    const most = box.top - $('.mast').offsetHeight - 6;         // any further hides the drawing
    const least = target().y + 46 - innerHeight;                // any less hides the line
    const move = least > most ? most : Math.min(most, Math.max(least, 0));
    if (Math.abs(move) < 4) return then();
    scrollTo({top: scrollY + move, behavior: 'smooth'});
    let still = 0, last = scrollY;
    const started = performance.now();
    (function wait(now) {
      still = Math.abs(scrollY - last) < 1 ? still + 1 : 0;
      last = scrollY;
      if ((still > 8 && now - started > 150) || now - started > 1200) then();
      else requestAnimationFrame(wait);
    })(started);
  }

  // Pitch and swing, then call back at the moment of contact. Never waits more than two seconds.
  function swingBat(contact) {
    let done = false;
    const finish = () => { if (!done) { done = true; contact(); } };
    park.hold(true);
    swing.currentTime = 0;
    // Swap drawings only once the first frame is on screen, so nothing flashes in between.
    const swap = () => {
      if (swing.ended) return;
      swing.classList.add('on');
      park.video.style.opacity = 0;
      park.img.classList.add('motion-hidden');
      park.video.currentTime = 0;
    };
    swing.play().then(() => {
      if (swing.requestVideoFrameCallback) swing.requestVideoFrameCallback(swap);
      else swap();
      (function watch(now) {
        if (done) return;
        const time = swing.currentTime;
        if (time >= PITCH && time < HIT) {
          const to = contactPoint(), u = (time - PITCH) / (HIT - PITCH);
          const x = lerp(to.box.right + 30, to.x, u), y = lerp(to.y - to.box.height * .08, to.y, u * u);
          ball.place(x, y, to.r * .85, -u * 700, 0);
          fx.trail(x, y, to.r * .6, now);
        }
        if (time >= HIT) finish();
        else requestAnimationFrame(watch);
      })(performance.now());
    }).catch(() => { endSwing(); finish(); });
    setTimeout(finish, 2000);
  }

  // Off the club, off the edge of the window, down onto the line, then hopping and rolling to its place.
  function flight(job, done) {
    // The ball sticks to the club for a moment, matching the pause in the swing.
    const start = performance.now() + 70;
    const WALL = 380, LAND = 900, SETTLE = 2000, HOLD = 2250;
    let hitWall = false, hops = 0, wall;
    const strike = contactPoint();
    fx.cut();
    fx.burst(strike.x, strike.y, strike.r * 2.6, 14);
    (function fly(now) {
      const t = Math.max(0, now - start);
      const from = contactPoint(), to = job.target();
      const big = Math.min(30, Math.max(20, from.r * 1.9)), roll = 13;
      // Once the ball is off the edge it belongs to the window, so a scrolling page can't drag it away.
      const edge = {x: document.documentElement.clientWidth - big, y: Math.max($('.mast').offsetHeight + big + 8, from.y - from.box.height * .34)};
      const {x: wallX, y: wallY} = wall || edge;
      const line = to.y - roll, landX = Math.min(to.right, to.x + to.length * .62);
      if (t >= HOLD) { ball.hide(); done(); return; }
      if (t < WALL) {
        const u = t / WALL, v = 1 - (1 - u) ** 1.25;
        const x = lerp(from.x, wallX, v), y = lerp(from.y, wallY, u) - from.box.height * .22 * u * (1 - u);
        const r = lerp(from.r, big, ease(u * 1.6));
        ball.place(x, y, r, u * 620, 0, u < .16 ? 1 - u / .16 : 0, true);
        fx.trail(x, y, r, now);
      } else if (t < LAND) {
        if (!hitWall) {
          hitWall = true;
          wall = edge;
          fx.burst(wallX + big, wallY, big, 9);
          if (to.y > innerHeight - 40) scrollTo({top: scrollY + to.y + 60 - innerHeight, behavior: 'smooth'});
        }
        const u = (t - WALL) / (LAND - WALL);
        // Thrown slightly upward off the wall, then gravity takes over.
        const y = wallY + (line - wallY) * (1.28 * u * u - .28 * u);
        const x = lerp(wallX, landX, u), r = lerp(big, roll, ease((u - .3) / .7));
        ball.place(x, y, r, 620 - u * 760, 0, u < .12 ? 1 - u / .12 : Math.max(0, 1 - (1 - u) / .07) * .9, u < .12);
        fx.trail(x, y, r, now);
      } else {
        const u = clamp((t - LAND) / (SETTLE - LAND)), x = lerp(landX, to.x, 1 - (1 - u) ** 1.9);
        const edges = [0, .34, .57, .71, .79], heights = [58, 24, 9, 3];
        let y = line, squash = 0;
        for (let i = 0; i < 4; i++) if (u >= edges[i] && u < edges[i + 1]) {
          const k = (u - edges[i]) / (edges[i + 1] - edges[i]);
          y = line - heights[i] * 4 * k * (1 - k);
          squash = press(k, .14) * [.9, .6, .3, 0][i];
          if (hops === i) { hops++; if (i < 3) fx.burst(x, to.y, [20, 13, 8][i], 8); }
        }
        // Rolling without slipping: the turn follows the distance covered.
        const turn = -140 - (landX - x) / roll * 57.3;
        const sink = ease((t - SETTLE + 60) / (HOLD - SETTLE - 20));
        ball.place(x, lerp(y, to.y, sink), lerp(roll, to.r, sink), turn, ease((sink - .45) / .5), squash);
        if (u < .5) fx.trail(x, y, roll, now);
      }
      requestAnimationFrame(fly);
    })(start);
  }

  function next() {
    const job = queue.shift();
    if (!job) { busy = false; return; }
    busy = true;
    showDrawing(job.target, () => swingBat(() => {
      flight(job, () => {
        const spot = job.target();
        fx.burst(spot.x, spot.y, 17, 12);
        job.land();
        // Leave time for the line to zoom in after the first hit.
        setTimeout(next, first ? 1900 : 350);
        first = false;
      });
    }));
  }

  /* Act III: the cartoon moves again, and the nut turns up once more, on the card with the warning. */
  const lastNut = makeFlyer(nutArt);
  let ending, card, endStart = 0, endFrame = 0, endSeen = 0, cheered = 0, knocked = false;
  function setupSofa(sofa, last, warning) {
    animate(sofa, 'cartoon-776-loop.mp4');
    const holder = document.createElement('span');
    holder.className = 'motion-frame';
    last.before(holder);
    holder.append(last);
    ending = animate(last, 'cartoon-776-loop.mp4');
    ending.img = last;
    card = warning;
    new IntersectionObserver(entries => {
      endSeen = entries.at(-1).isIntersecting ? endSeen || performance.now() : 0;
      if (endSeen && !endFrame) endFrame = requestAnimationFrame(drawEnd);
    }, {threshold: .35}).observe(warning);
  }
  function drawEnd(now) {
    endFrame = 0;
    const to = card.getBoundingClientRect();
    if (reduced.matches || to.bottom < 0 || to.top > innerHeight) { lastNut.hide(); return; }
    if (!endStart && endSeen) {
      endStart = now;
      const box = ending.img.getBoundingClientRect();
      fx.burst(box.left + wheel[0] * box.width, box.top + wheel[1] * box.height, 30, 12);
    }
    if (endStart) {
      const box = ending.img.getBoundingClientRect(), r = 17, t = (now - endStart) / 1000;
      const sx = box.left + wheel[0] * box.width, sy = box.top + wheel[1] * box.height;
      const ground = to.top - r, restX = to.left + to.width * .84;
      const fall = .75, gone = 1 - (1 - clamp(t / 1.9)) ** 2;
      const x = lerp(sx, restX, gone);
      let y = ground, squash = 0;
      if (t < fall) { const u = t / fall; y = lerp(sy, ground, 1.35 * u * u - .35 * u); }
      else {
        if (!knocked) { knocked = true; fx.burst(x, to.top, r * 1.1, 9); }
        let u = t - fall, height = 70, span = .5;
        while (u > span && height > 2) { u -= span; height *= .32; span *= .57; }
        if (height > 2) { const k = u / span; y = ground - height * 4 * k * (1 - k); squash = press(k, .14) * .7; }
      }
      const leap = (now - cheered) / 720;
      if (cheered && leap < 1) { y = ground - 95 * 4 * leap * (1 - leap); squash = press(leap, .1) * .8; }
      lastNut.place(x, y, r, 700 * gone + (cheered ? 360 * ease(leap) : 0), 0, squash);
      if (t < fall || (cheered && leap < 1)) fx.trail(x, y, r * .8, now);
    }
    endFrame = requestAnimationFrame(drawEnd);
  }

  window.Story.motion = {
    setupPark,
    setupSofa,
    // The nut jumps for a reader who keeps their caption.
    cheer() {
      if (reduced.matches || !endStart) return;
      cheered = performance.now();
      const box = card.getBoundingClientRect();
      fx.burst(box.left + box.width * .84, box.top, 24, 14);
    },
    ballIcon: '<svg class="motion-ball" viewBox="-21 -21 42 42" aria-hidden="true">' + ballArt + '</svg>',
    // land() always runs, with or without the animation.
    hit(target, land) {
      if (reduced.matches || !park) { land(); return; }
      queue.push({target, land});
      if (!busy) next();
    }
  };
})();
