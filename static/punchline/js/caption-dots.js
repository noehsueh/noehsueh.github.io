// Both pinned plots use the same caption IDs and dimensions.
(() => {
  const { data, $ } = window.Story;
  const { phrase, neighbors, dotData, lift_freezer, groups_776 } = data;
  const { phraseBins, references, matches, originality, groups, favorites } = dotData;
  const phraseCanvas = $('#phrase-grid');
  const canvas = $('#grid');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const css = getComputedStyle(canvas);
  const blue = css.getPropertyValue('--blue').trim();
  const orange = css.getPropertyValue('--orange').trim();
  const ink = css.getPropertyValue('--ink').trim();
  const paper = css.getPropertyValue('--paper').trim();
  const muted = '#858783';
  const colors = [blue, blue, orange];
  const labels = ['Opening line', 'Lift joke', 'Freezer joke'];
  const examples = [references[0], ...dotData.examples];
  const matchScores = [neighbors.closest, ...lift_freezer.map(row => row.neighbors)];
  const seen = new Set(favorites);
  const ids = Array.from({length: phrase.total}, (_, i) => i);
  const phraseOrder = [...ids].sort((a,b) => (Number(phraseBins[a]) || 3) - (Number(phraseBins[b]) || 3));
  const scoredIds = ids.filter(i => originality[i] !== null);
  const sorted = [...scoredIds].sort((a,b) => originality[a] - originality[b]);
  const columns = groups_776.size.map((_, n) => sorted.filter(i => +groups[i] === n));
  const mean = row => 1 - originality[references[row]];
  const fmt = value => value.toFixed(3);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = x => Math.min(1, Math.max(0, x));
  function ease(value) {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  }

  const stages = [
    ['decision', 'Exact phrases', '1 dot = 1 caption'],
    ['what-did-the-count-miss', 'Exact phrases', '1 dot = 1 caption'],
    ['caption-space', 'Caption space', '3D illustration',
      'Fifteen examples grouped by hand. Select a dot or use the arrows to read its caption.'],
    ['compare-directions', 'How SVD vectors compare', 'Angle to A',
      'A smaller angle gives a higher similarity score.'],
    ['caption-similarity', 'Caption similarity', '7,540 other scored captions',
      'The <b>ten closest matches</b> to our opening line sit on the right.'],
    ['a2-examples', 'Ten closest matches', 'Similarity',
      'Each row has ten matches. The black tick marks their average.'],
    ['originality-score', 'Originality', '7,541 scored captions',
      'Originality = 1 − average similarity to the ten closest matches.'],
    ['a2-bet', 'Originality groups', '754 or 755 per group',
      'Compare the <b>most familiar</b> and <em>most original</em> tenths.']
  ];
  const passages = stages.map(([id]) => document.getElementById(id));
  const variants = [...document.querySelectorAll('.variants button')];
  const choices = [...document.querySelectorAll('[data-embedding-example]')];
  const betButtons = [...document.querySelectorAll('[data-bet]')];
  let stage = 4;
  let position = 4;
  let phraseStage = -1;
  let phraseFrame;
  let selection = 1;
  let selectedAngle = Math.acos(neighbors.similarities[examples[1]]);
  let angle = selectedAngle;
  let reveal = 0;
  let bet = '';
  let manualPhrase;
  let layout;
  let animation;
  let lastTime;
  let displayed = -1;
  let wave = -1;
  let rippling;

  function updateLabels(index) {
    const [, title, unit, note] = stages[index];
    $('#plot-mode').textContent = title;
    $('#plot-unit').textContent = unit;
    $('#plot-note').hidden = index === 2;
    controls.hidden = index !== 2;
    $('#paper').classList.toggle('exploring',index === 2);
    $('#plot-note').innerHTML = index === 7 && bet
      ? '<b>80 familiar</b> and <em>67 original</em> captions reached the top tenth.'
      : note;
    canvas.setAttribute('aria-label', title + '. ' + $('#plot-note').textContent);
    displayed = index;
  }

  function measure() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    if (!w || !h) return;
    const density = Math.min(2, Math.max(1, devicePixelRatio));
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    const left = 14, right = w - 15;
    const baseline = h - 39;
    const similarityX = score => lerp(left, right, (score + .2) / 1.2);
    const originalX = score => lerp(left, right, score / .8);
    const origin = {x: w * .14, y: h - 33};
    const length = Math.min(w * .60, h - 65);
    const end = radians => ({
      x: origin.x + length * Math.cos(radians), y: origin.y - length * Math.sin(radians)
    });
    const count = Math.ceil(Math.sqrt(phrase.total * w / h));
    const dx = w / count, dy = h / Math.ceil(phrase.total / count);
    const groupWidth = w / 10;
    const across = Math.max(8, Math.round(Math.sqrt(758 * groupWidth * .81 / (h - 70))));
    const stepX = groupWidth * .82 / across;
    const stepY = (h - 68) / Math.ceil(758 / across);
    const dotRadius = Math.min(stepX, stepY) * .42;
    const grid = [], cloud = [], distribution = [], stacks = [], results = [];
    const rowY = row => (row + .64) * baseline / 3;
    const focus = [];
    const closest = new Set(matches[0]);

    phraseOrder.forEach((i, rank) => {
      grid[i] = {x: (rank % count + .5) * dx, y: (Math.floor(rank / count) + .5) * dy,
        r: Math.min(dx, dy) * .36, color: ['#c6c7c1',blue,'#748da5'][+phraseBins[i]], opacity: 1};
    });
    ids.forEach(i => {
      const jitter = (i * 137 % 617) / 617;
      const y = 15 + jitter * (baseline - 28);
      if (originality[i] === null) return;
      cloud[i] = {x: similarityX(neighbors.similarities[i] ?? 1), y,
        r: closest.has(i) ? 3.6 : 1.35, color: closest.has(i) ? blue : muted,
        opacity: i === references[0] ? 0 : closest.has(i) ? 1 : .24};
      distribution[i] = {x: originalX(originality[i]), y: 43 + jitter * (baseline - 51),
        r: 1.4, color: muted, opacity: .23};
    });
    // Separate the nearest points vertically while keeping the exact x coordinate.
    matches[0].forEach((i,k) => { cloud[i].y = (k + 1) * baseline / 11; });
    matches.forEach((row,j) => row.forEach((i,k) => {
      focus[i] = {x: similarityX(matchScores[j][k].similarity),
        y: rowY(j) + ((k % 3) - 1) * Math.min(8,h / 29),
        color: colors[j], r: w < 420 ? 3.1 : 4, opacity: .88};
    }));
    columns.forEach((column,j) => {
      const edge = j === 0 || j === 9;
      const color = j === 0 ? blue : orange;
      function stack(i,rank,show) {
        const marked = edge && show && seen.has(i);
        return {x: (j + .09) * groupWidth + (rank % across + .5) * stepX,
          y: h - 37 - (Math.floor(rank / across) + .5) * stepY,
          r: marked ? dotRadius * 1.14 : dotRadius, color: marked ? color : edge ? '#888b8c' : '#d1d1cc',
          opacity: marked ? 1 : show ? .63 : 1};
      }
      column.forEach((i,k) => { stacks[i] = stack(i,k,false); });
      const ordered = edge ? [...column].sort((a,b) => Number(seen.has(b)) - Number(seen.has(a))) : column;
      ordered.forEach((i,k) => { results[i] = stack(i,k,true); });
    });
    layout = {w,h,left,right,baseline,similarityX,originalX,origin,length,end,rowY,
      grid,cloud,distribution,stacks,results,focus};
    phraseCanvas.width = canvas.width;
    phraseCanvas.height = canvas.height;
    phraseCanvas.getContext('2d').setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    paintPhrase();
    paint();
  }

  function text(value, x, y, color = ink, align = 'left', font = '12px DM, sans-serif') {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value,x,y);
  }
  function line(x1,y1,x2,y2,color = muted,width = 1) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.stroke();
  }
  function circle(x,y,r,color) {
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.arc(x,y,r,0,Math.PI * 2);
    ctx.fill();
  }
  function badge(x, y, letter, color) {
    circle(x,y,12,color);
    text(letter,x,y+1,'white','center','700 13px DM, sans-serif');
  }
  function layer(alpha, render) {
    if (alpha <= .005) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    render();
    ctx.restore();
  }

  // Hand-placed examples. Only the next, two-vector view uses measured angles.
  const themes = [
    { name: 'Working from home', color: blue, center: [-.81,.63,.32], ids: [0,1,3,4] },
    { name: 'A new level', color: '#376a55', center: [.17,1.01,-.54], ids: [0,1,2,3] },
    { name: 'Freezer matches', color: orange, center: [.86,.23,.53], ids: [0,4,5,6] }
  ];
  const offsets = [[0,0,0],[-.17,.09,.12],[.12,.17,-.14],[.19,-.08,.06],[-.08,-.18,-.12]];
  const spaceDots = themes.flatMap((theme,row) => {
    const captions = [row ? lift_freezer[row-1].caption : neighbors.anchor,
      ...theme.ids.map(k => matchScores[row][k].caption)];
    const indices = [references[row], ...theme.ids.map(k => matches[row][k])];
    return offsets.map((offset,j) => ({
      id: indices[j], caption: captions[j], theme,
      xyz: theme.center.map((v,k) => v + offset[k])
    }));
  });
  let yaw = 0;
  let pitch = .34;
  let activeDot = 0;
  let vectorPosition = spaceDots[0].xyz;
  let projected = [];
  let pointer;
  const illustratedIds = new Set(spaceDots.map(dot => dot.id));
  const controls = $('#space-controls');

  function showCaption(index) {
    activeDot = (index + spaceDots.length) % spaceDots.length;
    const dot = spaceDots[activeDot];
    $('#vector-quote').textContent = '“' + dot.caption + '”';
    $('#vector-quote').style.color = dot.theme.color;
    if (reduced.matches || !layout) vectorPosition = dot.xyz;
    if (layout) changeStage(2);
  }
  controls.querySelectorAll('button').forEach((button,i) => {
    button.addEventListener('click', () => showCaption(activeDot + (i ? 1 : -1)));
  });
  canvas.addEventListener('pointerdown',event => {
    if (stage !== 2 || !event.isPrimary) return;
    pointer = {x:event.clientX, y:event.clientY, yaw, pitch, moved:false};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event => {
    if (!pointer || !event.isPrimary) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.moved && Math.hypot(dx,dy) < 4) return;
    pointer.moved = true;
    yaw = pointer.yaw + dx * .009;
    pitch = Math.max(.12,Math.min(.75,pointer.pitch + dy * .005));
    paint();
  });
  canvas.addEventListener('pointerup',event => {
    if (!pointer || !event.isPrimary) return;
    if (!pointer.moved && stage === 2) {
      const rect = canvas.getBoundingClientRect();
      let best = 19, index = -1;
      projected.forEach(({x,y},i) => {
        const distance = Math.hypot(event.clientX-rect.left-x,event.clientY-rect.top-y);
        if (distance < best) { best = distance; index = i; }
      });
      if (index >= 0) showCaption(index);
    }
    pointer = null;
  });
  canvas.addEventListener('pointercancel', () => { pointer = null; });

  function drawSpace(enter, fold) {
    const {w,h,grid,origin,end} = layout;
    const turn = yaw - .85 * (1-enter) + .32 * fold;
    const scale = Math.min(w * .34,(h - 30) * .50);
    function project([x,y,z]) {
      const side = x*Math.cos(turn) - z*Math.sin(turn);
      const depth = x*Math.sin(turn) + z*Math.cos(turn);
      const perspective = 4.8 / (4.8 - depth*Math.cos(pitch) - y*Math.sin(pitch));
      return {x:w*.5 + scale*side*perspective,
        y:h*.74 + scale*(depth*Math.sin(pitch)-y*Math.cos(pitch))*perspective,
        depth:perspective};
    }
    const zero = project([0,0,0]);
    const fade = 1-fold;
    const start = {x:lerp(zero.x,origin.x,fold),y:lerp(zero.y,origin.y,fold)};
    function gridLine(a,b,color) {
      const u=project(a), v=project(b);
      line(u.x,u.y,v.x,v.y,color);
    }
    layer(enter * fade, () => {
      for(let i=-5;i<=5;i++) {
        const d=i*.2;
        const color=i === 0 ? '#959691' : '#d9d9d2';
        gridLine([d,0,-1],[d,0,1],color);
        gridLine([-1,0,d],[1,0,d],color);
      }
      gridLine([0,0,0],[0,1.3,0],'#aeafa6');
    });
    projected = spaceDots.map((dot,i) => {
      const dest = project(dot.xyz);
      const source = grid[dot.id];
      const point = {x:lerp(source.x,dest.x,enter),y:lerp(source.y,dest.y,enter),depth:dest.depth,i};
      const fixed = dot.id === examples[0];
      if (fixed || dot.id === examples[selection]) {
        const target = end(fixed ? 0 : angle);
        point.x = lerp(point.x,target.x,fold);
        point.y = lerp(point.y,target.y,fold);
      }
      return point;
    });
    const active = spaceDots[activeDot];
    const selected = vectorPosition === active.xyz ? projected[activeDot] : project(vectorPosition);
    layer(enter * fade, () => {
      const [x,,z] = vectorPosition;
      const foot = project([x,0,z]);
      ctx.setLineDash([3,4]);
      line(foot.x,foot.y,selected.x,selected.y,active.theme.color);
      ctx.setLineDash([]);
      circle(foot.x,foot.y,2.2,active.theme.color);
      line(start.x,start.y,selected.x,selected.y,active.theme.color,2.4);
      arrowhead(selected.x,selected.y,Math.atan2(selected.y-start.y,selected.x-start.x),active.theme.color);
      circle(start.x,start.y,4,ink);
    });
    for (const point of [...projected].sort((a,b) => a.depth-b.depth)) {
      const {i,x,y,depth} = point;
      const {theme,id} = spaceDots[i];
      const r = lerp(grid[id].r,Math.min(6,h*.022)*depth,enter);
      layer(fade, () => {
        circle(x,y,r+enter*1.1,paper);
        circle(x,y,r,theme.color);
        if (i === activeDot) {
          ctx.strokeStyle = theme.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x,y,r+3.5*enter,0,Math.PI*2);
          ctx.stroke();
        }
      });
    }
    layer(ease((enter-.45)/.55)*fade, () => {
      const font = '650 ' + (w<410?11:14) + 'px DM, sans-serif';
      ctx.font=font;
      const placed = [];
      themes.forEach((theme,j) => {
        const points=projected.slice(j*5,j*5+5);
        const half=ctx.measureText(theme.name).width/2 + 4;
        const x=Math.min(w-half, Math.max(half,points[0].x));
        let y=Math.max(10,Math.min(...points.map(p=>p.y))-17);
        while(placed.some(p=>Math.abs(x-p.x)<half+p.half && Math.abs(y-p.y)<18)) y+=19;
        placed.push({x,y,half});
        ctx.fillStyle=paper;
        ctx.fillRect(x-half,y-9,half*2,18);
        text(theme.name,x,y,theme.color,'center',font);
      });
    });
  }

  function arrowhead(x,y,radians,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(radians);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-11,0);
    ctx.lineTo(-20,4);
    ctx.lineTo(-20,-4);
    ctx.fill();
    ctx.restore();
  }

  function drawDirections(fold, exit) {
    const {origin, length, end, w, similarityX, baseline} = layout;
    const a = end(0), tip = end(angle);
    const b = selection === 1 ? blue : orange;
    const cosine = Math.cos(angle);
    const x = lerp(tip.x, similarityX(cosine), exit);
    const y = lerp(tip.y,layout.cloud[examples[selection]].y,exit);
    const startX = lerp(origin.x, similarityX(0), exit);
    const axisY = lerp(origin.y,baseline,exit);
    layer(fold * (1 - exit), () => {
      ctx.strokeStyle = '#c0c1bb';
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, length, -Math.PI/2, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(origin.x,origin.y);
      ctx.arc(origin.x,origin.y,length * .32,-angle,0);
      ctx.closePath();
      ctx.fillStyle = selection === 1 ? '#dce1e1' : '#eedccf';
      ctx.fill();
      ctx.strokeStyle = b;
      ctx.stroke();
      line(origin.x,origin.y,x,y,b,2);
      line(origin.x,origin.y,a.x,a.y,ink,2);
      arrowhead(a.x,a.y,0,ink);
      arrowhead(x,y,Math.atan2(y-origin.y,x-origin.x),b);
      badge(a.x,a.y,'A',ink);
      text('0',origin.x,origin.y + 19,muted,'center');
      text('1',a.x,a.y + 19,muted,'center');
      const labelX = w - 6;
      text('SIMILARITY',labelX,15,ink,'right','600 10px monospace');
      text(fmt(cosine),labelX,43,b,'right','550 32px "Bodoni Moda", serif');
      text(Math.round(angle * 180 / Math.PI) + '° apart',labelX,66,ink,'right','500 13px DM, sans-serif');
    });
    layer(fold * (1 - exit), () => {
      ctx.setLineDash([3,4]);
      line(x,y,x,axisY,b,1.3);
      ctx.setLineDash([]);
      line(startX,axisY,x,axisY,b,4);
      circle(x,axisY,4,b);
    });
    layer(fold * (1 - exit), () => badge(x,y,'ABC'[selection],b));
  }

  function axis(scale, ticks, first, last) {
    const {w,h,left,right,baseline} = layout;
    line(left,baseline,right,baseline);
    ticks.forEach(n => {
      const x = scale(n);
      line(x,baseline,x,baseline+4);
      text(String(n),x,baseline+12,ink,'center','11px monospace');
    });
    text(first,left,h-6);
    text(last,w-12,h-6,ink,'right');
  }

  function drawAverages() {
    const {rowY,similarityX,baseline,left,right,w} = layout;
    references.forEach((_,j) => {
      const y = rowY(j);
      const x = similarityX(mean(j));
      line(left,y,right,y,'#cccac2');
      const tick = Math.min(14,baseline * .09);
      line(x,y-tick,x,y+tick,ink,2);
      const labelY = y - Math.min(24,baseline / 7);
      text(labels[j],left,labelY,colors[j],'left','600 13px DM, sans-serif');
      text(fmt(mean(j)),baseline < 160 && j < 2 ? left + 148 : w-15,labelY,ink,'right','bold 13px monospace');
    });
  }

  function drawOriginality(t) {
    const {originalX,similarityX,rowY,baseline,w} = layout;
    references.forEach((i,j) => {
      const x = lerp(similarityX(mean(j)),originalX(originality[i]),t);
      const y = lerp(rowY(j),baseline * [.5,.23,.77][j],t);
      const right = x > w / 2;
      const label = labels[j] + '  ' + fmt(originality[i]);
      const font = '600 13px DM, sans-serif';
      ctx.font = font;
      const span = ctx.measureText(label).width + 10;
      if (t > .35) {
        layer(ease((t-.35)/.65), () => {
          ctx.fillStyle = paper;
          ctx.fillRect(right ? x - span - 8 : x + 8,y-11,span,22);
          text(label,x + (right ? -13 : 13),y,colors[j],right ? 'right' : 'left',font);
        });
      }
      circle(x,y,6,paper);
      circle(x,y,4.6,colors[j]);
    });
  }

  function drawStacks() {
    const {w,h} = layout;
    const size = w / 10;
    for (let j=0; j<10; j++) {
      const color = j === 0 ? blue : j === 9 ? orange : muted;
      const label = bet ? (j === 0 || j === 9 ? groups_776.hits[j] : '') : j + 1;
      text(String(label),(j+.5)*size,14,color,'center','bold 13px monospace');
    }
    text('Most familiar',2,h-12,blue,'left','600 13px DM, sans-serif');
    text('Most original',w-2,h-12,orange,'right','600 13px DM, sans-serif');
  }

  // The ten matches for each line converge on their mean before it changes scale.
  function particles(from, to, progress, move) {
    const {similarityX,rowY} = layout;
    let lastColor;
    let lastAlpha;
    for (let i = 0; i < phrase.total; i++) {
      if (move === 'gather' && illustratedIds.has(i)) continue;
      const start = from[i], finish = to[i];
      if (!start && !finish) continue;
      const a = start || finish, b = finish || start;
      const t = move === 'project' && i === examples[selection]
        ? ease(progress)
        : ease((progress - (i * 17 % 97) / 97 * .14) / .86);
      const opacity = lerp(start ? a.opacity : 0,finish ? b.opacity : 0,t);
      if (opacity < .01) continue;
      let x = lerp(a.x,b.x,t);
      let y = lerp(a.y,b.y,t);
      if (move === 'gather' && !finish) {
        x = lerp(a.x,layout.w * .5,t * .29);
        y = lerp(a.y,layout.h * .5,t * .29);
      }
      if (move === 'project') {
        const index = examples.indexOf(i);
        if (index === selection) {
          const tip = layout.end(angle);
          x = lerp(tip.x,b.x,t);
          y = lerp(tip.y,b.y,t);
        } else {
          y = lerp(layout.baseline,b.y,t);
        }
      }
      if (move === 'collapse' && start) {
        const row = matchRows[i];
        const gather = ease(t * 2.5);
        const spread = ease((t - .4) / .6);
        x = lerp(lerp(a.x,similarityX(mean(row)),gather),b.x,spread);
        y = lerp(lerp(a.y,rowY(row),gather),b.y,spread);
      }
      if (move === 'sort') {
        const wave = 4 * t * (1 - t);
        y = lerp(y,layout.h * .5 + (i % 13 - 6) * 1.2,wave * .68);
      }
      if (opacity !== lastAlpha) {
        ctx.globalAlpha = opacity;
        lastAlpha = opacity;
      }
      const color = t < .5 ? a.color : b.color;
      if (color !== lastColor) {
        ctx.fillStyle = color;
        lastColor = color;
      }
      const r = lerp(a.r,b.r,t);
      if (r < 1.6) {
        ctx.fillRect(x-r*.85,y-r*.85,1.7*r,1.7*r);
      } else {
        ctx.beginPath();
        ctx.arc(x,y,r,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  const matchRows = new Int8Array(phrase.total);
  matches.forEach((row,j) => row.forEach(i => { matchRows[i] = j; }));
  let phraseProgress = 0;
  function paintPhrase() {
    if (!layout) return;
    const ctx = phraseCanvas.getContext('2d');
    const {grid, w, h} = layout;
    ctx.clearRect(0,0,w,h);
    // Three contiguous batches keep the phrase toggle inexpensive on mobile.
    const firstEnd = phrase.working;
    const secondEnd = firstEnd + phrase.works;
    function drawBatch(start, end, color) {
      ctx.beginPath();
      ctx.fillStyle = color;
      for (let k = start; k < end; k++) {
        const dot = grid[phraseOrder[k]];
        let r = dot.r;
        if (wave >= 0 && start === 0) {
          const home = grid[references[0]];
          const gap = Math.hypot(dot.x - home.x,dot.y - home.y) - wave * (w + 60);
          r *= 1 + 1.1 * Math.exp(-gap * gap / 700);
        }
        ctx.moveTo(dot.x + r, dot.y);
        ctx.arc(dot.x,dot.y,r,0,Math.PI * 2);
      }
      ctx.fill();
    }
    drawBatch(0,firstEnd,blue);
    drawBatch(firstEnd,phrase.total,'#c6c7c1');
    ctx.globalAlpha = ease(phraseProgress);
    drawBatch(firstEnd,secondEnd,'#748da5');
    ctx.globalAlpha = 1;
    dispatchEvent(new Event('plotpaint'));
  }
  function setPhrase(index, instant = false) {
    if (index === phraseStage && !instant) return;
    phraseStage = index;
    $('#count').textContent = (phrase.working + index * phrase.works).toLocaleString('en-US');
    $('#extra').hidden = !index;
    variants.forEach((button,i) => button.setAttribute('aria-pressed', i === index));
    phraseCanvas.setAttribute('aria-label', $('#count').textContent + ' matching entries out of 7,580.');
    cancelAnimationFrame(phraseFrame);
    const start = performance.now(), from = phraseProgress;
    function advance(now) {
      const t = instant || reduced.matches ? 1 : clamp((now - start) / 450);
      phraseProgress = lerp(from,index,t);
      paintPhrase();
      if (t < 1) phraseFrame = requestAnimationFrame(advance);
    }
    advance(start);
  }

  function paint() {
    if (!layout) return;
    const {w,h,grid,cloud,focus,distribution,stacks,results,similarityX,originalX} = layout;
    ctx.clearRect(0,0,w,h);
    const p = position;
    const labelIndex = Math.round(p);
    if (displayed !== labelIndex) updateLabels(labelIndex);
    if (p < 3) drawSpace(ease(p-1),ease(p-2));
    if (p > 2 && p < 4) drawDirections(ease(p-2),ease(p-3));
    if (p <= 3) return;

    const similarityAlpha = ease(p-3) * (1-ease((p-5)*2));
    layer(similarityAlpha, () => axis(similarityX,[0,.25,.5,.75,1],'Less similar','More similar'));
    layer(ease(p-4) * (1-ease((p-5)*2.5)),drawAverages);
    layer(ease((p-5.4)/.6) * (1-ease(p-6)), () => axis(originalX,[0,.2,.4,.6,.8],'Familiar','Original'));
    if (p < 4) particles([],cloud,p-3,'project');
    else if (p < 5) particles(cloud,focus,p-4);
    else if (p < 6) particles(focus,distribution,p-5,'collapse');
    else if (p < 7) particles(distribution,stacks,p-6,'sort');
    else particles(stacks,results,reveal);
    if (p > 5 && p < 7) {
      layer(ease((p-5)*3) * (1-ease((p-6)*2)), () => drawOriginality(ease((p-5.35)/.65)));
    }
    if (p > 6) layer(ease(p-6), drawStacks);
  }

  // Advance along a single reversible timeline, including when scrolling changes
  // direction halfway through a move. Stop requesting frames once it settles.
  function tick(now) {
    animation = 0;
    const seconds = Math.min(.05,Math.max(0,now-lastTime)/1000);
    lastTime = now;
    const distance = stage - position;
    const speed = (position < 3 && position >= 1 ? .94 : 1.12) + Math.max(0, Math.abs(distance) - 1) * 5;
    position += Math.sign(distance) * Math.min(Math.abs(distance),seconds * speed);
    const turn = 1 - Math.exp(-seconds * 14);
    const goal = spaceDots[activeDot].xyz;
    if (vectorPosition !== goal) {
      vectorPosition = goal.map((v,k) => lerp(vectorPosition[k],v,turn));
      if (goal.every((v,k) => Math.abs(vectorPosition[k]-v) < .002)) vectorPosition = goal;
    }
    angle = lerp(angle,selectedAngle,turn);
    if (Math.abs(angle-selectedAngle) < .001) angle = selectedAngle;
    if (bet) reveal = Math.min(1,reveal + seconds * 1.4);
    paint();
    if (position !== stage || vectorPosition !== goal || angle !== selectedAngle || (bet && reveal < 1)) {
      animation = requestAnimationFrame(tick);
    }
  }

  function changeStage(next, instant = false) {
    stage = next;
    if (reduced.matches || instant) {
      cancelAnimationFrame(animation);
      animation = 0;
      position = stage;
      angle = selectedAngle;
      vectorPosition = spaceDots[activeDot].xyz;
      reveal = bet ? 1 : 0;
      paint();
    } else if (!animation) {
      lastTime = performance.now();
      animation = requestAnimationFrame(tick);
    }
  }

  let scrollFrame;
  function followScroll(instant = false) {
    scrollFrame = 0;
    const mobile = getComputedStyle($('.opening')).display === 'block';
    const trigger = mobile ? Math.max(innerHeight * .65, $('#paper').offsetHeight + 100)
                           : innerHeight * .58;
    const variant = passages[1].getBoundingClientRect().top <= trigger ? 1 : 0;
    if (!variant) manualPhrase = undefined;
    setPhrase(manualPhrase ?? variant, instant);
    let next = $('#vectors').open ? 2 : 4;
    for (let i=next+1; i<passages.length; i++) {
      if (passages[i].getBoundingClientRect().top <= trigger) next = i;
    }
    if (next !== stage || instant) changeStage(next,instant);
  }
  $('#vectors').addEventListener('toggle', () => followScroll(true));
  function scheduleScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(() => followScroll());
  }
  variants.forEach((button,i) => button.addEventListener('click', () => {
    manualPhrase = i;
    setPhrase(i);
  }));
  choices.forEach((button,index) => button.addEventListener('click', () => {
    selection = index+1;
    selectedAngle = Math.acos(neighbors.similarities[examples[selection]]);
    choices.forEach(el => el.setAttribute('aria-pressed',el === button));
    $('#embedding-note').textContent = selection === 1
      ? 'A and B have almost the same direction (0.998 similarity). Both use working from home.'
      : 'A and C have a wider angle (0.002 similarity). Their SVD vectors point in different directions.';
    changeStage(3);
  }));
  betButtons.forEach(button => button.addEventListener('click', () => {
    bet = button.dataset.bet;
    betButtons.forEach(el => el.setAttribute('aria-pressed', el === button));
    $('.bet-result').textContent = (bet === 'familiar' ? 'You got it. ' : '') +
      'The most familiar group had 80 favorites out of 754 entries (10.6%). The most original had 67 out of 755 (8.9%). That’s a small difference in this cartoon. What happens when we include the groups in between?';
    displayed = -1;
    changeStage(7);
  }));

  for (const match of neighbors.closest) {
    const row = document.createElement('li');
    row.textContent = '“' + match.caption + '” · ' + fmt(match.similarity);
    $('#ten-matches ol').append(row);
  }
  for (const example of lift_freezer) {
    const article = document.createElement('article');
    article.innerHTML = '<b></b><p></p><details><summary>Closest and tenth-closest matches</summary></details>';
    article.querySelector('b').textContent = example.joke;
    article.querySelector('p').textContent = '“' + example.caption + '”';
    [0,9].forEach(k => {
      const match = document.createElement('div');
      match.textContent = (k === 0 ? 'Closest' : 'Tenth') + ' · “' + example.neighbors[k].caption + '”';
      article.querySelector('details').append(match);
    });
    $('#sample-matches').append(article);
  }

  // Where the opening line's dot sits on screen, so the nut from the cover can land on it.
  window.Story.plot = {
    position: () => phraseProgress,
    dot() {
      if (!layout) return null;
      const {x,y,r} = layout.grid[references[0]];
      const box = phraseCanvas.getBoundingClientRect();
      return {x: box.left + x, y: box.top + y, r, top: box.top, right: box.right};
    },
    // A wave runs out from the landing dot through every other caption with the same phrase.
    ripple() {
      const start = performance.now();
      cancelAnimationFrame(rippling);
      (function run(now) {
        wave = (now - start) / 1500;
        if (wave >= 1 || phraseStage > 0) wave = -1;
        else rippling = requestAnimationFrame(run);
        paintPhrase();
      })(start);
    }
  };

  showCaption(0);
  measure();
  followScroll(true);
  new ResizeObserver(measure).observe(canvas);
  const observer = new ResizeObserver(scheduleScroll);
  document.querySelectorAll('.passages').forEach(el => observer.observe(el));
  addEventListener('scroll',scheduleScroll,{passive:true});
  addEventListener('resize',scheduleScroll);
  addEventListener('load',() => followScroll(true));
  reduced.addEventListener('change',() => changeStage(stage,true));
})();
