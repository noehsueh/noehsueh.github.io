// Both pinned plots use the same caption IDs and dimensions.
(() => {
  const { data, $ } = window.Story;
  const { phrase, neighbors, dotData, lift_freezer, groups_776 } = data;
  const { phraseBins, references, matches, originality, groups, favorites } = dotData;
  const phraseCanvas = $('#phrase-grid');
  const canvas = $('#grid');
  const scoringContext = canvas.getContext('2d');
  const phraseContext = phraseCanvas.getContext('2d');
  let ctx = scoringContext;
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
  // Keep phrase runs contiguous. Spread the 15 examples within their own
  // runs so the reader can follow individual dots as they leave the grid.
  const phraseOrder = ['1','2','0'].flatMap(bin => {
    const run = ids.filter(id => phraseBins[id] === bin);
    const samples = dotData.spaceTopics.flatMap(topic => topic.captions)
      .filter(dot => phraseBins[dot.id] === bin);
    samples.forEach(({id}, i) => {
      const from = run.indexOf(id);
      const to = Math.floor(run.length * (i + .5) / samples.length);
      [run[from], run[to]] = [run[to], id];
    });
    return run;
  });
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
    ['what-did-the-count-miss', 'A closer look', '1 dot = 1 caption'],
    ['caption-space', 'Caption space', '3D illustration',
      'Fifteen examples grouped by hand. Select a dot or use the arrows to read its caption.'],
    ['compare-directions', 'Two caption vectors', 'Measured angle',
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
  const choices = [...document.querySelectorAll('[data-embedding-example]')];
  const betButtons = [...document.querySelectorAll('[data-bet]')];
  let stage = 0;
  let position = 0;
  let selection = 1;
  const angles = examples.map(id => Math.acos(neighbors.similarities[id]));
  let comparison = 0;
  let reveal = 0;
  let bet = '';
  let layout;
  let animation;
  let lastTime;
  let displayed = -1;
  let phraseDisplayed = -1;
  let wave = -1;
  let rippling;

  function updateLabels(index) {
    const [, title, unit, note] = stages[index];
    $('#plot-mode').textContent = title;
    $('#plot-unit').textContent = unit;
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
    scoringContext.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    const left = 14, right = w - 15;
    const baseline = h - 39;
    const similarityX = score => lerp(left, right, (score + .2) / 1.2);
    const originalX = score => lerp(left, right, score / .8);
    // Choose the closest grid width that leaves room on the same row
    // for the entire second phrase, before placing any caption.
    const ideal = Math.sqrt(phrase.total * w / h);
    let count = phrase.working;
    for (let n = phrase.works; n <= phrase.working; n++) {
      const start = phrase.working % n;
      if (start >= 3 && start + phrase.works + 3 <= n &&
          Math.abs(n - ideal) < Math.abs(count - ideal)) count = n;
    }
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

    phraseOrder.forEach((id, slot) => {
      grid[id] = {x: (slot % count + .5) * dx, y: (Math.floor(slot / count) + .5) * dy,
        r: Math.min(dx, dy) * .36};
    });
    const first = grid[phraseOrder[phrase.working]];
    const last = grid[phraseOrder[phrase.working + phrase.works - 1]];
    const zoom = {x: (first.x + last.x) / 2, scale: w / ((phrase.works + 6) * dx)};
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
    layout = {w,h,left,right,baseline,similarityX,originalX,rowY,
      grid,zoom,cloud,distribution,stacks,results,focus};
    phraseCanvas.width = canvas.width;
    phraseCanvas.height = canvas.height;
    phraseContext.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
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

  // Two orthonormal axes in the scene. A, B and C stay in place as we
  // highlight the two measured angles. Other positions are illustrative.
  const defaultPitch = .34;
  function direction(radians, length = 1) {
    const theta = 2.48 - radians;
    return [Math.cos(theta), Math.sin(theta)*Math.cos(defaultPitch), -Math.sin(theta)*Math.sin(defaultPitch)]
      .map(v => v * length);
  }
  const centers = [direction(0),[.02,1.02,-.55],direction(angles[2])];
  const topicColors = [blue, '#376a55', orange];
  const themes = dotData.spaceTopics.map((topic, i) =>
    ({...topic, color: topicColors[i], center: centers[i]}));
  const offsets = [[0,0,0],[-.17,.09,.12],[.12,.17,-.14],[.19,-.08,.06],[-.08,-.18,-.12]];
  const spaceDots = themes.flatMap(theme => theme.captions.map(({id,text}, j) => ({
    id, caption: text, theme, xyz: id === examples[1] ? direction(angles[1], 1.15) : theme.center.map((v,k) => v + offsets[j][k])
  })));
  let yaw = 0;
  let pitch = defaultPitch;
  let activeDot = 0;
  let vectorPosition = spaceDots[0].xyz;
  let projected = [];
  let pointer;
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
  phraseCanvas.addEventListener('pointerdown',event => {
    if (![2,3].includes(stage) || !event.isPrimary) return;
    pointer = {x:event.clientX, y:event.clientY, yaw, pitch, moved:false};
    phraseCanvas.setPointerCapture(event.pointerId);
  });
  phraseCanvas.addEventListener('pointermove',event => {
    if (!pointer || !event.isPrimary) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.moved && Math.hypot(dx,dy) < 4) return;
    pointer.moved = true;
    yaw = pointer.yaw + dx * .009;
    pitch = Math.max(.12,Math.min(.75,pointer.pitch + dy * .005));
    paint();
  });
  phraseCanvas.addEventListener('pointerup',event => {
    if (!pointer || !event.isPrimary) return;
    if (!pointer.moved && stage === 2) {
      const rect = phraseCanvas.getBoundingClientRect();
      let best = 19, index = -1;
      projected.forEach(({x,y},i) => {
        const distance = Math.hypot(event.clientX-rect.left-x,event.clientY-rect.top-y);
        if (distance < best) { best = distance; index = i; }
      });
      if (index >= 0) showCaption(index);
    }
    pointer = null;
  });
  phraseCanvas.addEventListener('pointercancel', () => { pointer = null; });

  function drawSpace(enter, focus) {
    const {w,h,grid} = layout;
    const turn = yaw - .65 * (1-enter);
    const scale = Math.min(w * .36,(h - 30) * .50) * (1 + .12 * focus);
    function project([x,y,z]) {
      const side = x*Math.cos(turn) - z*Math.sin(turn);
      const depth = x*Math.sin(turn) + z*Math.cos(turn);
      const perspective = 4.8 / (4.8 - depth*Math.cos(pitch) - y*Math.sin(pitch));
      return {x:w*.5 + scale*side*perspective,
        y:h*.74 + scale*(depth*Math.sin(pitch)-y*Math.cos(pitch))*perspective,
        depth:perspective};
    }
    const zero = project([0,0,0]);
    function gridLine(a,b,color) {
      const u=project(a), v=project(b);
      line(u.x,u.y,v.x,v.y,color);
    }
    layer(enter, () => {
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
      return {x:lerp(source.x,dest.x,enter),y:lerp(source.y,dest.y,enter),depth:dest.depth,i};
    });
    function vector(xyz, tip, color) {
      const foot = project([xyz[0],0,xyz[2]]);
      ctx.setLineDash([3,4]);
      line(foot.x,foot.y,tip.x,tip.y,color);
      ctx.setLineDash([]);
      circle(foot.x,foot.y,2.2,color);
      line(zero.x,zero.y,tip.x,tip.y,color,2.3);
      arrowhead(tip.x,tip.y,Math.atan2(tip.y-zero.y,tip.x-zero.x),color);
      circle(zero.x,zero.y,4,ink);
    }
    layer(enter * (1-focus), () => {
      const tip = vectorPosition === spaceDots[activeDot].xyz ? projected[activeDot] : project(vectorPosition);
      vector(vectorPosition,tip,spaceDots[activeDot].theme.color);
    });
    for (const point of [...projected].sort((a,b) => a.depth-b.depth)) {
      const {i,x,y,depth} = point;
      const {theme,id} = spaceDots[i];
      const r = lerp(grid[id].r+2,Math.min(6,h*.022)*depth,enter);
      layer(1 - .72 * focus, () => {
        circle(x,y,r+1.1,paper);
        circle(x,y,r,theme.color);
        if (i === activeDot && focus === 0) {
          ctx.strokeStyle = theme.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x,y,r+3.5*enter,0,Math.PI*2);
          ctx.stroke();
        }
      });
    }
    layer(ease((enter-.45)/.55)*(1-focus), () => {
      const font = '650 ' + (w<410?11:14) + 'px DM, sans-serif';
      ctx.font=font;
      const placed = [];
      themes.forEach((theme,j) => {
        const points=projected.slice(j*5,j*5+5);
        const half=ctx.measureText(theme.name).width/2 + 4;
        const offset = h < 240 ? Math.sign(points[0].x - w/2) * (j === 1 ? 0 : 32) : 0;
        const x=Math.min(w-half, Math.max(half,points[0].x + offset));
        let y=Math.max(10,Math.min(...points.map(p=>p.y))-17);
        while(placed.some(p=>Math.abs(x-p.x)<half+p.half && Math.abs(y-p.y)<18)) y+=19;
        placed.push({x,y,half});
        ctx.fillStyle=paper;
        ctx.fillRect(x-half,y-9,half*2,18);
        text(theme.name,x,y,theme.color,'center',font);
      });
    });

    // Project the sector and both vectors through the same camera as the dots.
    function highlight(index, opacity) {
      layer(focus * opacity, () => {
        const angle = angles[index];
        const color = index === 1 ? blue : orange;
        const radius = index === 1 ? .79 : .43;
        ctx.beginPath();
        ctx.moveTo(zero.x,zero.y);
        for (let i=0; i<=48; i++) {
          const p = project(direction(angle * i/48, radius));
          ctx.lineTo(p.x,p.y);
        }
        ctx.closePath();
        ctx.fillStyle = '#ecb44988';
        ctx.fill();
        ctx.strokeStyle = '#ba7500';
        ctx.lineWidth = 2;
        ctx.stroke();
        const a = project(centers[0]);
        const other = spaceDots.find(d => d.id === examples[index]).xyz;
        const b = project(other);
        vector(centers[0],a,ink);
        vector(other,b,color);
        circle(a.x,a.y,4,ink);
        circle(b.x,b.y,4,color);
        const mark = (point,dy,letter,c) => {
          const x = Math.min(w-13,Math.max(13,point.x));
          const y = Math.min(h-13,Math.max(13,point.y+dy));
          line(point.x,point.y,x,y,c);
          badge(x,y,letter,c);
        };
        mark(a,20,'A',ink);
        mark(b,-20,index === 1 ? 'B' : 'C',color);
        const mid = project(direction(angle/2,radius));
        const x = Math.max(23,Math.min(w-23,mid.x + (index === 1 ? 28 : 0)));
        const y = Math.max(13,mid.y - (index === 1 ? 14 : 17));
        ctx.fillStyle=paper;
        ctx.fillRect(x-21,y-11,42,22);
        text(Math.round(angle*180/Math.PI)+'°',x,y,ink,'center','700 17px DM, sans-serif');
      });
    }
    highlight(1,1-comparison);
    highlight(2,comparison);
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
      const start = from[i], finish = to[i];
      if (!start && !finish) continue;
      const a = start || finish, b = finish || start;
      const t = ease((progress - (i * 17 % 97) / 97 * .14) / .86);
      const opacity = lerp(start ? a.opacity : 0,finish ? b.opacity : 0,t);
      if (opacity < .01) continue;
      let x = lerp(a.x,b.x,t);
      let y = lerp(a.y,b.y,t);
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
  function zoomPoint(dot, progress) {
    const {w,zoom} = layout;
    const scale = lerp(1,zoom.scale,progress);
    return {
      x: dot.x * scale + (w/2 - zoom.x * zoom.scale) * progress,
      y: dot.y * scale,
      r: dot.r * scale
    };
  }

  function paintPhrase() {
    const {grid, w, h} = layout;
    ctx = phraseContext;
    ctx.clearRect(0,0,w,h);
    const frame = Math.min(3, Math.round(position));
    if (frame !== phraseDisplayed) {
      const [, title, unit] = stages[frame];
      $('#phrase-mode').textContent = title;
      $('#phrase-unit').textContent = unit;
      $('#phrase-caption').hidden = frame > 1;
      controls.hidden = frame !== 2;
      $('#angle-caption').hidden = frame !== 3;
      $('#phrase-paper').classList.toggle('exploring', frame >= 2);
      phraseCanvas.setAttribute('aria-label', [
        '970 of 7,580 entries contain working from home.',
        'Zoomed view showing all 72 additional matches for works from home in rust.',
        'Three groups of captions arranged by hand in 3D. Use the arrows below to read the captions.',
        'The angle between two measured caption vectors. Choose a comparison to hear the angle and similarity.'
      ][frame]);
      phraseDisplayed = frame;
    }
    const progress = ease(position / .55) * (1 - ease((position-1)/.32));
    const added = Math.round(phrase.works * clamp((position - .55) / .45));
    const countText = (phrase.working + added).toLocaleString('en-US');
    if ($('#count').textContent !== countText) $('#count').textContent = countText;
    $('#extra').hidden = added < phrase.works;
    const lift = ease((position-1.49)/.51);
    const fade = 1 - ease((position-1.32)/.32);
    const firstEnd = phrase.working, secondEnd = firstEnd + added;
    function drawBatch(start, end, color, opacity) {
      ctx.globalAlpha = fade * opacity;
      ctx.beginPath();
      ctx.fillStyle = color;
      for (let k = start; k < end; k++) {
        const {x,y,r} = zoomPoint(grid[phraseOrder[k]], progress);
        if (x < -r || x > w+r || y < -r || y > h+r) continue;
        const home = grid[references[0]];
        const gap = Math.hypot(x - home.x, y - home.y) - wave * (w + 60);
        const radius = wave >= 0 && start === 0 ? r * (1 + 1.1 * Math.exp(-gap * gap / 700)) : r;
        ctx.moveTo(x + radius, y);
        ctx.arc(x,y,radius,0,Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (fade > 0) {
      drawBatch(0,firstEnd,blue,1-.58*progress);
      drawBatch(secondEnd,phrase.total,'#c6c7c1',lerp(1,.5,progress));
      drawBatch(firstEnd,secondEnd,orange,1);
    }
    if (added && progress) {
      const start = zoomPoint(grid[phraseOrder[firstEnd]],progress);
      const end = zoomPoint(grid[phraseOrder[secondEnd-1]],progress);
      const y = start.y + start.r + 4;
      layer(progress, () => {
        line(start.x,y,start.x,y+6,orange,1.5);
        line(start.x,y+6,end.x,y+6,orange,1.5);
        line(end.x,y,end.x,y+6,orange,1.5);
        const center = Math.max(24,(start.x+end.x)/2);
        ctx.fillStyle = paper;
        ctx.fillRect(center-23,y+7,46,24);
        text('+'+added,center,y+19,orange,'center','700 16px DM, sans-serif');
      });
    }
    // Pause on the full grid and ring the sampled captions before lifting them.
    if (position > 1.32 && position < 1.49) {
      const pulse = ease((position-1.32)/.17);
      for (const {id,theme} of spaceDots) {
        const {x,y,r} = grid[id];
        circle(x,y,r+3*pulse,paper);
        circle(x,y,r+2*pulse,theme.color);
      }
    }
    if (position >= 1.49) drawSpace(lift,ease(position-2));
    dispatchEvent(new Event('plotpaint'));
  }

  function paint() {
    if (!layout) return;
    paintPhrase();
    ctx = scoringContext;
    const {w,h,cloud,focus,distribution,stacks,results,similarityX,originalX} = layout;
    ctx.clearRect(0,0,w,h);
    const p = Math.max(4, position);
    const labelIndex = Math.round(p);
    if (displayed !== labelIndex) updateLabels(labelIndex);

    const similarityAlpha = ease(p-3) * (1-ease((p-5)*2));
    layer(similarityAlpha, () => axis(similarityX,[0,.25,.5,.75,1],'Less similar','More similar'));
    layer(ease(p-4) * (1-ease((p-5)*2.5)),drawAverages);
    layer(ease((p-5.4)/.6) * (1-ease(p-6)), () => axis(originalX,[0,.2,.4,.6,.8],'Familiar','Original'));
    if (p < 5) particles(cloud,focus,p-4);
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
    const speed = (position < 2 ? .55 : position < 3 ? .94 : 1.12) + Math.max(0, Math.abs(distance) - 1) * 5;
    position += Math.sign(distance) * Math.min(Math.abs(distance),seconds * speed);
    const turn = 1 - Math.exp(-seconds * 14);
    const goal = spaceDots[activeDot].xyz;
    if (vectorPosition !== goal) {
      vectorPosition = goal.map((v,k) => lerp(vectorPosition[k],v,turn));
      if (goal.every((v,k) => Math.abs(vectorPosition[k]-v) < .002)) vectorPosition = goal;
    }
    comparison = lerp(comparison,selection-1,turn);
    if (Math.abs(comparison-(selection-1)) < .001) comparison = selection-1;
    if (bet) reveal = Math.min(1,reveal + seconds * 1.4);
    paint();
    if (position !== stage || vectorPosition !== goal || comparison !== selection-1 || (bet && reveal < 1)) {
      animation = requestAnimationFrame(tick);
    }
  }

  function changeStage(next, instant = false) {
    stage = next;
    if (reduced.matches || instant) {
      cancelAnimationFrame(animation);
      animation = 0;
      position = stage;
      comparison = selection-1;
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
    let next = 0;
    for (let i=1; i<passages.length; i++) {
      const figure = i < 4 ? $('#phrase-paper') : $('#paper');
      const stacked = getComputedStyle(figure.parentElement).display === 'block';
      const pinned = stacked && getComputedStyle(figure).position === 'sticky';
      const trigger = pinned ? Math.max(innerHeight * .65, figure.offsetHeight + 100)
                             : innerHeight * .58;
      if (passages[i].getBoundingClientRect().top <= trigger) next = i;
    }
    if (next !== stage || instant) changeStage(next,instant);
  }
  function scheduleScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(() => followScroll());
  }
  function describeAngle() {
    const similarity = neighbors.similarities[examples[selection]];
    const degrees = Math.round(angles[selection] * 180 / Math.PI);
    const other = selection === 1 ? 'B' : 'C';
    $('#angle-caption').textContent = `A + ${other}  ·  ${degrees}° apart  ·  Cosine similarity ${fmt(similarity)}`;
    $('#embedding-note').textContent = `A and ${other} are ${degrees}° apart, with a cosine similarity of ${fmt(similarity)}.`;
  }
  choices.forEach((button,index) => button.addEventListener('click', () => {
    selection = index+1;
    choices.forEach(el => el.setAttribute('aria-pressed',el === button));
    describeAngle();
    changeStage(3);
  }));
  describeAngle();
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
    position: () => position,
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
        if (wave >= 1 || position > 0) wave = -1;
        else rippling = requestAnimationFrame(run);
        paint();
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
