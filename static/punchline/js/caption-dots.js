// Both pinned plots use the same caption IDs.
(() => {
  const { data, $, escape } = window.Story;
  const { phrase, neighbors, dotData, lift_freezer, groups_776 } = data;
  const { phraseBins, references, matches, originality, groups, favorites } = dotData;
  const { topics, assignments, contests, baseline, popularity, comparison: concentrationExample } = data.topicModel;
  const assigned = topics.reduce((total, topic) => total + topic.entries, 0);
  const topicChart = $('#topic-chart');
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
  // Keep phrase runs contiguous. Spread the examples within their own
  // runs so the reader can follow individual dots as they leave the grid.
  const phraseOrder = ['1','2','0'].flatMap(bin => {
    const run = ids.filter(id => phraseBins[id] === bin);
    const samples = dotData.vectorExamples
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
  const percentage = value => (100 * value).toFixed(1) + '%';
  const number = value => value.toLocaleString('en-US');
  $('#scored-count').textContent = number(scoredIds.length);
  $('#anchor-rank').textContent = Math.round(100 - neighbors.percentile) + '%';
  const largestShare = counts => Math.max(...counts) / counts.reduce((sum, count) => sum + count, 0);
  const concentration = counts => {
    const total = counts.reduce((sum, count) => sum + count, 0);
    const shares = counts.filter(count => count > 0).map(count => count / total);
    return clamp(1 + shares.reduce((sum, share) => sum + share * Math.log(share), 0) / Math.log(contests['776'].length));
  };
  const contestCounts = Object.values(contests);
  const contestScores = contestCounts.map(concentration).sort((a, b) => a - b);
  const sortedQuantile = (values, fraction) => {
    const index = fraction * (values.length - 1);
    const low = Math.floor(index);
    return lerp(values[low], values[Math.ceil(index)], index - low);
  };
  const quantile = fraction => sortedQuantile(contestScores, fraction);
  const roomCounts = contests['776'];
  const roomScore = concentration(roomCounts);
  const middleRange = `${quantile(.1).toFixed(3)} to ${quantile(.9).toFixed(3)}`;
  $('#assigned-count').textContent = number(assigned);
  $('#unassigned-count').textContent = `${number(phrase.total - assigned)} entries (${percentage(1 - assigned / phrase.total)})`;
  $('#largest-share').textContent = percentage(largestShare(roomCounts));
  $('#concentration-contest-count').textContent = number(contestScores.length);
  $('#concentration-reading').textContent = `Nearly half the real contests (${baseline.above} of ${contestScores.length}) landed to the right of the dashed line. Just 5 of ${baseline.draws} samples of captions mixed across cartoons clustered that strongly.`;
  const rate = topic => 100 * topic.favorites / topic.entries;
  const pandemic = topics[0];
  const garage = topics.find(t => t.id === 6);
  $('#garage-quote').textContent = '“' + garage.quote + '”';
  $('#favorite-counts').textContent = `The garage theme had ${garage.favorites} favorites, including that one. The pandemic theme had ${pandemic.favorites}, more than any other theme.`;
  $('#odds-example').textContent = `It took ${number(pandemic.entries)} pandemic captions to get those ${pandemic.favorites} favorites. The garage theme got its ${garage.favorites} from just ${number(garage.entries)} entries.`;
  $('#odds-reveal').textContent = `The pandemic theme goes from first to last. Just ${rate(pandemic).toFixed(1)}% of its entries made the cut. For garage jokes it was ${rate(garage).toFixed(1)}%, nearly three times as often.`;
  const eligible = Object.keys(popularity.rates);
  const concentrationCaption = $('#concentration-caption');
  concentrationCaption.textContent = 'Each bar counts contests. The dashed line marks the cutoff for the top 5% of mixed samples.';
  const concentrationMarker = $('#concentration-marker');
  const concentrationDetail = $('#concentration-detail');
  const exampleId = concentrationExample.contest;
  const exampleCounts = contests[exampleId];
  const exampleScore = concentration(exampleCounts);
  $('#piano-largest-share').textContent = percentage(largestShare(exampleCounts));
  $('#room-largest-share').textContent = percentage(largestShare(roomCounts));
  $('#concentration-contest').textContent = '#' + exampleId;
  concentrationMarker.addEventListener('click', () => {
    concentrationMarker.focus({preventScroll: true});
    concentrationDetail.showModal();
  });
  function ease(value) {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  }

  const phraseStages = [
    ['decision', 'Exact phrase matches', '1 dot = 1 caption'],
    ['what-did-the-count-miss', 'With “works from home”', '1 dot = 1 caption'],
    ['caption-space'],
    ['all-captions'],
    ['topic-distribution', 'Living-room themes', 'Number of entries'],
    ['topic-shares', 'Living-room themes', 'Share of assigned entries'],
    ['topic-concentration', 'Idea concentration', `Across ${contestScores.length} contests`],
    ['theme-odds', 'Reader favorites', 'Number in the top 10%'],
    ['theme-rates', 'Reader favorites', 'Share of each theme · tick = 10%'],
    ['largest-vs-rest', 'Reader favorites', '1 dot = 1 contest']
  ];
  const topicSharesFrame = phraseStages.findIndex(([id]) => id === 'topic-shares');
  const concentrationFrame = phraseStages.findIndex(([id]) => id === 'topic-concentration');
  const favoritesFrame = phraseStages.findIndex(([id]) => id === 'theme-odds');
  const ratesFrame = phraseStages.findIndex(([id]) => id === 'theme-rates');
  const comparisonFrame = phraseStages.findIndex(([id]) => id === 'largest-vs-rest');
  const scoringStages = [
    ['compare-directions', 'Comparing two captions', 'Cosine similarity'],
    ['caption-similarity', 'Caption similarity', number(scoredIds.length - 1) + " other scored captions",
      'The <b>ten closest matches</b> to our opening line sit on the right.'],
    ['a2-examples', 'Ten closest matches', 'Similarity',
      'Each row has ten matches. The black tick marks their average.'],
    ['originality-score', 'Originality', number(scoredIds.length) + " scored captions",
      'Originality = 1 − average similarity to the ten closest matches.'],
    ['a2-bet', 'Originality groups', `${Math.min(...groups_776.size)}–${Math.max(...groups_776.size)} per group`,
      'Compare the <b>most familiar</b> and <em>most original</em> tenths.']
  ];
  const scoringStart = phraseStages.length;
  const passages = [...phraseStages, ...scoringStages].map(([id]) => document.getElementById(id));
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
  let phraseLayout;
  let animation;
  let lastTime;
  let displayed = -1;
  let phraseDisplayed = -1;
  let wave = -1;
  let rippling;

  function updateLabels(index) {
    const [, title, unit, note] = scoringStages[index];
    $('#plot-mode').textContent = title;
    $('#plot-unit').textContent = unit;
    const caption = $('#plot-note');
    if (index === 0) {
      caption.textContent = $('#embedding-note').textContent;
    } else {
      caption.innerHTML = index === scoringStages.length - 1 && bet
        ? `<b>${groups_776.hits[0]} familiar</b> and <em>${groups_776.hits[9]} original</em> captions reached the top tenth.`
        : note;
    }
    $('#paper').classList.toggle('exploring', index === 0);
    canvas.setAttribute('aria-label', title + '. ' + $('#plot-note').textContent);
    displayed = index;
  }

  const pianoTopicLabels = {
    piano: 'Piano man and piano tuner', play: 'Play it again, Sam',
    know: 'Do you know the meaning of life?', mountain: 'Climb every mountain',
    request: 'Song requests', tune: 'Tuning the piano',
    music: 'The Sound of Music', high: 'Hitting a high note'
  };
  const exampleTotal = exampleCounts.reduce((sum, count) => sum + count, 0);
  const exampleTopics = concentrationExample.keywords.map((terms, i) => ({
    entries: exampleCounts[i], label: pianoTopicLabels[terms[0]] || terms.slice(0, 3).join(' · ')
  })).sort((a, b) => b.entries - a.entries);
  $('#concentration-topics').innerHTML = exampleTopics.map(({entries, label}) => {
    const share = percentage(entries / exampleTotal);
    return `<li style="--share:${share}"><span>${escape(label)}</span><b>${share}</b></li>`;
  }).join('');
  $('#concentration-detail-note').textContent = `Of ${number(concentrationExample.total)} captions, ${number(exampleTotal)} matched a theme. The biggest took ${percentage(largestShare(exampleCounts))} of those, compared with ${percentage(largestShare(roomCounts))} in the living room. That leaves the piano at ${exampleScore.toFixed(3)} on our concentration scale and the living room at ${roomScore.toFixed(3)}.`;
  const topicMembers = new Map(topics.map(topic => [String(topic.id), []]));
  ids.forEach(id => topicMembers.get(assignments[id])?.push(id));
  const mostFavorites = Math.max(...topics.map(topic => topic.favorites));
  const rateMax = Math.ceil(Math.max(10, ...topics.map(rate)) / 5) * 5;
  const topTerms = topic => topic.keywords.slice(0, 4).join(', ');
  topicChart.innerHTML = `<div class="topic-bars" style="--bar-rows:${topics.length};--reference:${1000 / rateMax}%">${topics.map(topic => `
    <button type="button" class="topic-row" aria-pressed="false">
      <span title="${escape(topic.keywords.join(', '))}">${escape(topTerms(topic))}</span>
      <span class="topic-total"></span>
      <span class="topic-track" aria-hidden="true" style="--size:${100 * topic.entries / topics[0].entries}%">
        <span style="--count:${topic.favorites / mostFavorites};--rate:${rate(topic) / rateMax}"></span>
      </span>
    </button>`).join('')}</div>`;
  const topicRows = [...topicChart.querySelectorAll('.topic-row')];
  const topicCaption = $('#topic-caption');
  const topicExample = $('#topic-example');
  function selectTopic(index) {
    topicRows.forEach((row, i) => row.setAttribute('aria-pressed', i === index));
    topicExample.textContent = '“' + topics[index].quote + '”';
  }
  topicRows.forEach((row, i) => row.addEventListener('click', () => selectTopic(i)));
  selectTopic(0);

  function labelTopics(frame) {
    const showingRates = frame === ratesFrame;
    const showingCounts = frame === favoritesFrame;
    const showingShares = frame === topicSharesFrame;
    topicChart.classList.toggle('show-favorites', showingCounts || showingRates);
    topicChart.classList.toggle('show-rates', showingRates);
    topics.forEach((topic, index) => {
      const row = topicRows[index];
      let value = number(topic.entries);
      let summary = value + ' entries';
      if (showingShares) {
        value = percentage(topic.entries / assigned);
        summary = value + ' of assigned entries';
      } else if (showingCounts || showingRates) {
        value = showingRates ? percentage(topic.favorites / topic.entries) : number(topic.favorites);
        summary = `${topic.favorites} of ${number(topic.entries)} entries made the top tenth`;
        if (showingRates) summary += ' (' + value + ')';
      }
      row.querySelector('.topic-total').textContent = value;
      row.setAttribute('aria-label', topTerms(topic) + '. ' + summary + '. Read a caption.');
    });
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
    const groupWidth = w / 10;
    const across = Math.max(8, Math.round(Math.sqrt(758 * groupWidth * .81 / (h - 70))));
    const stepX = groupWidth * .82 / across;
    const stepY = (h - 68) / Math.ceil(758 / across);
    const dotRadius = Math.min(stepX, stepY) * .42;
    const cloud = [], distribution = [], stacks = [], results = [];
    const rowY = row => (row + .64) * baseline / 3;
    const focus = [];
    const closest = new Set(matches[0]);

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
      cloud,distribution,stacks,results,focus};
    measurePhrase(density);
    paint();
  }

  function measurePhrase(density) {
    const box = phraseCanvas.getBoundingClientRect();
    const {width: w, height: h} = box;
    phraseCanvas.width = Math.round(w * density);
    phraseCanvas.height = Math.round(h * density);
    phraseContext.setTransform(phraseCanvas.width / w, 0, 0, phraseCanvas.height / h, 0, 0);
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
    const grid = [];
    phraseOrder.forEach((id, slot) => {
      grid[id] = {x: (slot % count + .5) * dx, y: (Math.floor(slot / count) + .5) * dy,
        r: Math.min(dx, dy) * .36};
    });
    const first = grid[phraseOrder[phrase.working]];
    const last = grid[phraseOrder[phrase.working + phrase.works - 1]];
    const zoom = {x: (first.x + last.x) / 2, scale: w / ((phrase.works + 6) * dx)};
    const topicTargets = [];
    topics.forEach((topic, index) => {
      const track = topicRows[index].querySelector('.topic-track').getBoundingClientRect();
      // The dot animation always targets entry counts, even after resizing on the rates view.
      const barWidth = topicChart.classList.contains('show-favorites')
        ? track.width * topic.entries / topics[0].entries : track.width;
      const members = topicMembers.get(String(topic.id));
      // Pack each topic's dots into its bar before the solid fill appears.
      const stride = Math.max(1, Math.ceil(members.length / 3));
      members.forEach((id, rank) => {
        topicTargets[id] = {
          x: track.left - box.left + barWidth * (rank % stride + .5) / stride,
          y: track.top - box.top + track.height * (Math.floor(rank / stride) + .5) / 3
        };
      });
    });
    phraseLayout = {w, h, grid, zoom, topicTargets};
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
    ctx.globalAlpha *= alpha;
    render();
    ctx.restore();
  }

  // Put A, B and C in a 3D scene with the two measured angles to A.
  // Vector lengths and the camera angle are chosen for legibility.
  const defaultPitch = .34;
  function direction(radians, length = 1) {
    const theta = 2.48 - radians;
    return [Math.cos(theta), Math.sin(theta)*Math.cos(defaultPitch), -Math.sin(theta)*Math.sin(defaultPitch)]
      .map(v => v * length);
  }
  // Act I places captions by their NMF weights on three of the eight themes.
  // A square-root scale keeps small weights visible. Axis k maps to x, y (up), z.
  const topicSpace = data.topicModel.space;
  const axisColors = [blue, '#b12024', '#ba7500'];
  const otherTopics = '#c4c5bf';
  const topicXYZ = weights => weights && weights.map(v => Math.sqrt(v / topicSpace.scale));
  // Identical captions share a point, so spread each dot by a fixed small offset.
  const cloudXYZ = ids.map(id => topicXYZ(topicSpace.weights[id])?.map((v, k) =>
    Math.max(0, v + ((id * (97 + 31 * k)) % 211 / 211 - .5) * .035)));
  const cloudGroups = [...'-210'].map(key => ({
    color: key === '-' ? otherTopics : axisColors[+key],
    alpha: key === '-' ? .5 : .62,
    members: ids.filter(id => cloudXYZ[id] && topicSpace.strongest[id] === key)
  }));
  const unassignedCloud = ids.filter(id => cloudXYZ[id] && topicSpace.strongest[id] === 'x');
  const mixedCaption = topicSpace.mix;
  const [firstAxis, secondAxis, thirdAxis] = topicSpace.axes.map(axis => axis.label.replaceAll(' · ', ', '));
  const spaceLabel = `The axes show “${firstAxis}”, “${secondAxis}” and “${thirdAxis}”. ` +
    'A and B lie on the first axis, and C sits near the corner. Use the caption controls to read each example.';
  const cloudCount = cloudGroups.reduce((total, group) => total + group.members.length, unassignedCloud.length);
  const cloudLabel = `${cloudCount.toLocaleString('en-US')} captions placed on the same three topic axes, ` +
    'colored by their assigned theme. Gray includes other themes and weak matches.';
  $('#mixed-caption').textContent = '“' + mixedCaption.caption + '”';

  const exampleColors = [ink, blue, orange];
  const spaceDots = dotData.vectorExamples.map(({id, text}, i) => ({
    id,
    caption: text,
    label: ['A', 'B', 'C'][i],
    color: exampleColors[i],
    xyz: direction(i === 0 ? 0 : angles[i], i === 1 ? 1.15 : 1),
    topic: topicXYZ(topicSpace.weights[id])
  }));
  let yaw = 0;
  let pitch = defaultPitch;
  let activeDot = 0;
  let vectorPosition = spaceDots[0].topic;
  let projected = [];
  let pointer;
  const controls = $('#space-controls');

  function showCaption(index) {
    activeDot = (index + spaceDots.length) % spaceDots.length;
    const dot = spaceDots[activeDot];
    $('#vector-quote').textContent = dot.label + ' · “' + dot.caption + '”';
    $('#vector-quote').style.color = dot.color;
    if (reduced.matches || !layout) vectorPosition = dot.topic;
    if (layout) changeStage(2);
  }
  controls.querySelectorAll('button').forEach((button,i) => {
    button.addEventListener('click', () => showCaption(activeDot + (i ? 1 : -1)));
  });
  for (const [surface, interactiveStages] of [[phraseCanvas, [2, 3]], [canvas, [scoringStart]]]) {
    surface.addEventListener('pointerdown', event => {
      if (!interactiveStages.includes(stage) || !event.isPrimary) return;
      pointer = {x:event.clientX, y:event.clientY, yaw, pitch, moved:false};
      surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener('pointermove', event => {
      if (!pointer || !event.isPrimary) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (!pointer.moved && Math.hypot(dx,dy) < 4) return;
      pointer.moved = true;
      yaw = pointer.yaw + dx * .009;
      pitch = Math.max(.12,Math.min(.75,pointer.pitch + dy * .005));
      paint();
    });
    surface.addEventListener('pointerup', event => {
      if (!pointer || !event.isPrimary) return;
      if (!pointer.moved && surface === phraseCanvas && stage === 2) {
        const rect = surface.getBoundingClientRect();
        let best = 19, index = -1;
        projected.forEach(({x,y},i) => {
          const distance = Math.hypot(event.clientX-rect.left-x,event.clientY-rect.top-y);
          if (distance < best) { best = distance; index = i; }
        });
        if (index >= 0) showCaption(index);
      }
      pointer = null;
    });
    surface.addEventListener('pointercancel', () => { pointer = null; });
  }

  // The topic space is seen from outside its corner: the origin sits at the back,
  // and the three positive axes come toward the reader.
  function topicCamera(w, h, enter) {
    const turn = Math.PI / 4 + yaw - .65 * (1 - enter);
    const cos = Math.cos(turn), sin = Math.sin(turn);
    // Look down a little more steeply than Act II so the floor of the corner opens up.
    const tilt = [Math.cos(pitch + .25), Math.sin(pitch + .25)];
    const scale = Math.max(40, Math.min((w - 60) / 1.9, (h - 64) / 1.58));
    const cx = w * .5, cy = 34 + 1.08 * scale;
    return ([x, y, z]) => {
      const side = x * cos - z * sin;
      const depth = x * sin + z * cos;
      const perspective = 4.8 / (4.8 - depth * tilt[0] - y * tilt[1]);
      return {x: cx + scale * side * perspective,
        y: cy + scale * (depth * tilt[1] - y * tilt[0]) * perspective,
        depth: perspective};
    };
  }

  // enter lifts A, B and C out of the grid, gather brings in every other caption,
  // and leave sends all of them to their topic bars.
  function drawTopicSpace(enter, gather = 0, leave = 0) {
    const {w, h, grid, topicTargets} = phraseLayout;
    const project = topicCamera(w, h, enter);
    const zero = project([0, 0, 0]);
    const unit = k => [0, 1, 2].map(j => j === k ? 1 : 0);
    const frame = enter * (1 - ease(leave / .45));

    layer(frame, () => {
      // A triangular floor keeps the grid inside the two floor axes.
      for (let d = 0; d < 1; d += .25) {
        for (const [a, b] of [[[d, 0, 0], [d, 0, 1 - d]], [[0, 0, d], [1 - d, 0, d]]]) {
          const u = project(a), v = project(b);
          line(u.x, u.y, v.x, v.y, '#e2e2dc');
        }
      }
      topicSpace.axes.forEach((axis, k) => {
        const tip = project(unit(k).map(v => v * 1.1));
        line(zero.x, zero.y, tip.x, tip.y, axisColors[k], 1.6);
        arrowhead(tip.x + (tip.x - zero.x) * .02, tip.y + (tip.y - zero.y) * .02,
          Math.atan2(tip.y - zero.y, tip.x - zero.x), axisColors[k]);
        const font = '600 13px DM, sans-serif';
        ctx.font = font;
        const half = ctx.measureText(axis.label).width / 2 + 4;
        const below = k !== 1 && tip.y > zero.y - 10;
        const x = Math.min(w - half, Math.max(half, tip.x));
        const y = Math.min(h - 10, Math.max(12, tip.y + (below ? 17 : -15)));
        ctx.fillStyle = paper;
        ctx.fillRect(x - half, y - 9, half * 2, 18);
        text(axis.label, x, y, axisColors[k], 'center', font);
      });
    });

    // Every caption, batched by colour. Dots leave the grid in a short stagger.
    if (gather > 0) {
      const stagger = id => (id * 17 % 97) / 97;
      const fadeIn = ease(gather / .3);
      const toBars = ease(leave / .83);
      function place(id) {
        const s = stagger(id);
        const p = project(cloudXYZ[id]);
        const t = ease((gather - s * .4) / .6);
        const from = grid[id];
        let x = lerp(from.x, p.x, t), y = lerp(from.y, p.y, t);
        let r = lerp(from.r, Math.min(1.9, 1.35 * p.depth), t);
        const target = topicTargets[id];
        if (leave > 0 && target) {
          const u = ease((leave / .83 - s * .25) / .75);
          x = lerp(x, target.x, u);
          y = lerp(y, target.y, u);
          r = lerp(r, .65, u);
        }
        return {x, y, r};
      }
      function fill(members, color, alpha) {
        if (alpha <= .005) return;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        for (const id of members) {
          const {x, y, r} = place(id);
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      const recolor = ease((leave - .2) / .4);
      for (const {members, color, alpha} of cloudGroups) {
        fill(members, color, fadeIn * lerp(alpha, 0, recolor));
        fill(members, '#969b9b', fadeIn * recolor);
      }
      fill(unassignedCloud, otherTopics, fadeIn * .5 * (1 - toBars));

      // Point out the caption that mixes the first two topics.
      layer(ease((gather - .7) / .3) * (1 - ease(leave * 3)), () => {
        const {x, y} = project(cloudXYZ[mixedCaption.id]);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.stroke();
        const label = '“' + mixedCaption.caption.replace(/\s*…$/, '…') + '”';
        const font = 'italic 12px DM, sans-serif';
        ctx.font = font;
        const span = ctx.measureText(label).width;
        const right = x + 12 + span < w - 6;
        const lx = right ? x + 12 : Math.max(6 + span, x - 12);
        ctx.fillStyle = paper;
        ctx.fillRect(right ? lx - 3 : lx - span - 3, y - 26, span + 6, 17);
        text(label, lx, y - 17, ink, right ? 'left' : 'right', font);
      });
    }

    // A, B and C stay on top of the cloud until the dots head for the bars.
    projected = spaceDots.map((dot, i) => {
      const dest = project(dot.topic);
      const source = grid[dot.id];
      return {x: lerp(source.x, dest.x, enter), y: lerp(source.y, dest.y, enter), depth: dest.depth, i};
    });
    const overlay = 1 - ease(leave * 3);
    layer(enter * (1 - ease(gather / .35)), () => {
      const tip = project(vectorPosition);
      const foot = project([vectorPosition[0], 0, vectorPosition[2]]);
      const color = spaceDots[activeDot].color;
      ctx.setLineDash([3, 4]);
      line(foot.x, foot.y, tip.x, tip.y, color);
      ctx.setLineDash([]);
      line(zero.x, zero.y, tip.x, tip.y, color, 2.3);
      if (Math.hypot(tip.x - zero.x, tip.y - zero.y) > 24) {
        arrowhead(tip.x, tip.y, Math.atan2(tip.y - zero.y, tip.x - zero.x), color);
      }
      circle(zero.x, zero.y, 3.5, ink);
    });
    layer(overlay, () => {
      for (const point of [...projected].sort((a, b) => a.depth - b.depth)) {
        const {i, x, y, depth} = point;
        const {color, id, label} = spaceDots[i];
        const r = lerp(grid[id].r + 2, Math.min(5.5, h * .02) * depth, enter);
        circle(x, y, r + 1.1, paper);
        circle(x, y, r, color);
        if (i === activeDot && gather < 1) {
          layer(1 - gather, () => {
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, y, r + 3.5 * enter, 0, Math.PI * 2);
            ctx.stroke();
          });
        }
        // B sits on top of A's axis, so its badge goes the other way.
        const dy = [24, -24, -24][i];
        const dx = i === 2 ? -22 : 0;
        layer(ease((enter - .65) / .35), () => {
          const bx = Math.min(w - 13, Math.max(13, x + dx));
          const by = Math.min(h - 13, Math.max(13, y + dy));
          line(x, y, bx, by, color);
          badge(bx, by, label, color);
        });
      }
    });
  }

  function drawSpace({w,h}, enter) {
    const turn = yaw - .65 * (1-enter);
    const scale = Math.min(w * .36,(h - 30) * .50) * 1.12;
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
    function mark(point, dy, letter, color) {
      const x = Math.min(w-13,Math.max(13,point.x));
      const y = Math.min(h-13,Math.max(13,point.y+dy));
      line(point.x,point.y,x,y,color);
      badge(x,y,letter,color);
    }
    // Project the sector and both vectors through the same camera as the dots.
    function highlight(index, opacity) {
      layer(opacity, () => {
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
        const anchor = spaceDots[0].xyz;
        const a = project(anchor);
        const other = spaceDots[index].xyz;
        const b = project(other);
        vector(anchor,a,ink);
        vector(other,b,color);
        circle(a.x,a.y,4,ink);
        circle(b.x,b.y,4,color);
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
      text(mean(j).toFixed(5),baseline < 160 && j < 2 ? left + 148 : w-15,labelY,ink,'right','bold 13px monospace');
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
    const {w,zoom} = phraseLayout;
    const scale = lerp(1,zoom.scale,progress);
    return {
      x: dot.x * scale + (w/2 - zoom.x * zoom.scale) * progress,
      y: dot.y * scale,
      r: dot.r * scale
    };
  }

  const concentrationMax = Math.ceil(contestScores.at(-1) * 10) / 10;
  const concentrationBins = Array(20).fill(0);
  for (const value of contestScores) {
    concentrationBins[Math.min(concentrationBins.length - 1, Math.floor(value / concentrationMax * concentrationBins.length))]++;
  }

  function drawConcentration(w, h) {
    const left = 36, right = w - 18, top = 24, bottom = h - 53;
    const width = right - left;
    const binWidth = width / concentrationBins.length;
    const ceiling = Math.ceil(Math.max(...concentrationBins) / 20) * 20;
    const x = value => left + width * value / concentrationMax;
    const y = count => bottom - (bottom - top) * count / ceiling;
    concentrationMarker.style.inset = `${top}px auto ${h - bottom}px ${x(exampleScore)}px`;

    for (const tick of [0, ceiling / 2, ceiling]) {
      text(String(tick), left - 8, y(tick) + 4, ink, 'right');
      line(left, y(tick), right, y(tick), tick === 0 ? ink : '#d1d1cc');
    }
    ctx.fillStyle = blue;
    concentrationBins.forEach((count, i) => {
      if (count) ctx.fillRect(left + i * binWidth + 1, y(count), binWidth - 2, bottom - y(count));
    });
    ctx.save();
    ctx.setLineDash([4, 4]);
    line(x(baseline.limit), top, x(baseline.limit), bottom, ink, 2);
    ctx.restore();
    const marker = x(roomScore);
    line(marker, top, marker, bottom, paper, 4);
    line(marker, top, marker, bottom, orange, 2);
    text('Living room', marker + 5, 11, orange, 'left', '600 12px DM, sans-serif');
    const tenths = Math.round(concentrationMax * 10);
    for (let i = 0; i <= tenths; i++) {
      if (tenths > 6 && i % 2 && i !== tenths) continue;
      const tick = i / 10;
      text(tick.toFixed(1), x(tick), bottom + 17, ink, 'center');
    }
    text('More evenly spread', left, h - 8);
    text('More concentrated', right, h - 8, ink, 'right');
  }

  // One paired comparison per contest, on identical percentage scales.
  let selectedContest = '776';
  const comparisonCaption = $('#comparison-caption');
  const contestButtons = [...document.querySelectorAll('[data-contest]')];
  const picker = $('#contest-picker');
  for (const id of eligible) picker.add(new Option('Contest #' + id, id));
  const contestPoints = [];
  function highlightContest(id) {
    selectContest(id);
    changeStage(comparisonFrame, true);
  }
  picker.addEventListener('change', () => highlightContest(picker.value));
  phraseCanvas.addEventListener('click', event => {
    if (phraseDisplayed !== comparisonFrame) return;
    const box = phraseCanvas.getBoundingClientRect();
    let nearest, distance = 18;
    for (const point of contestPoints) {
      const d = Math.hypot(point.x - (event.clientX - box.left), point.y - (event.clientY - box.top));
      if (d < distance) { nearest = point.id; distance = d; }
    }
    if (nearest) highlightContest(nearest);
  });
  function selectContest(id) {
    selectedContest = id;
    const {largest, rest} = popularity.rates[id];
    picker.value = id;
    $('#contest-result').textContent = `${largest.toFixed(1)}% in the largest theme vs. ${rest.toFixed(1)}% in the others combined.`;
    for (const button of contestButtons) {
      if (button.dataset.contest !== 'random') button.setAttribute('aria-pressed', button.dataset.contest === id);
    }
  }
  selectContest(selectedContest);
  contestButtons.forEach(button => button.addEventListener('click', () => {
    let id = button.dataset.contest;
    if (id === 'random') {
      const others = eligible.filter(cid => cid !== selectedContest);
      id = others[Math.floor(Math.random() * others.length)];
    }
    highlightContest(id);
  }));

  function drawComparison(w, h) {
    const left = 39, right = w - 15, top = 26, bottom = h - 46;
    const x = rate => lerp(left, right, rate / 20);
    const y = rate => lerp(bottom, top, rate / 20);
    const font = '600 13px DM, sans-serif';
    text('Largest theme', left, 8, ink, 'left', font);
    text('Other themes combined', (left + right) / 2, h - 7, ink, 'center', font);
    for (const tick of [0, 5, 10, 15, 20]) {
      line(left, y(tick), right, y(tick), '#deded9');
      line(x(tick), top, x(tick), bottom, '#deded9');
      text(tick + '%', left - 6, y(tick), ink, 'right');
      text(tick + '%', x(tick), bottom + 15, ink, 'center');
    }
    ctx.save();
    ctx.setLineDash([4, 4]);
    line(left, bottom, right, top, ink, 1.4);
    ctx.restore();
    contestPoints.length = 0;
    layer(.42, () => {
      for (const id of eligible) {
        const {largest, rest} = popularity.rates[id];
        contestPoints.push({id, x: x(rest), y: y(largest)});
        circle(x(rest), y(largest), w < 400 ? 2.5 : 3.2, blue);
      }
    });
    const {largest, rest} = popularity.rates[selectedContest];
    circle(x(rest), y(largest), 7, paper);
    circle(x(rest), y(largest), 5, orange);
  }

  function paintPhrase() {
    const {grid, w, h} = phraseLayout;
    ctx = phraseContext;
    ctx.clearRect(0,0,w,h);
    const frame = Math.min(scoringStart - 1, Math.round(position));
    const showingConcentration = frame === concentrationFrame;
    const showingComparison = frame === comparisonFrame;
    const showingBars = frame >= 4 && !showingConcentration && !showingComparison;
    if (frame !== phraseDisplayed) {
      const [, title = '', unit = ''] = phraseStages[frame];
      $('#phrase-mode').textContent = title;
      $('#phrase-unit').textContent = unit;
      $('#phrase-caption').hidden = frame > 1;
      topicCaption.hidden = !showingBars;
      comparisonCaption.hidden = !showingComparison;
      phraseCanvas.classList.toggle('pick-contest', showingComparison);
      concentrationCaption.hidden = !showingConcentration;
      concentrationMarker.hidden = !showingConcentration;
      $('#phrase-paper').classList.toggle('exploring', frame === 2 || frame === 3);
      if (showingBars) labelTopics(frame);
      phraseCanvas.setAttribute('aria-label', showingComparison ? $('#popularity-reading').textContent : showingConcentration ?
        `Histogram of idea concentration across ${contestScores.length} contests. The middle 80% range from ${middleRange}. The mixed-sample cutoff is ${baseline.limit.toFixed(3)}. The living room scores ${roomScore.toFixed(3)}. The mountaintop piano scores ${exampleScore.toFixed(3)}.` : [
        '970 of 7,580 entries contain working from home.',
        'Zoomed view showing all 72 additional matches for works from home in rust.',
        spaceLabel,
        cloudLabel
      ][Math.min(3, frame)]);
      phraseDisplayed = frame;
    }
    const chartOpacity = showingBars ? ease((position - 3.78) / .22) : 0;
    topicChart.style.opacity = chartOpacity;
    topicChart.inert = chartOpacity < .95;
    phraseCanvas.setAttribute('aria-hidden', chartOpacity >= .95);
    if (showingComparison) {
      drawComparison(w, h);
      return;
    }
    if (showingConcentration) {
      drawConcentration(w, h);
      return;
    }
    if (position >= 2) {
      if (position < 4) drawTopicSpace(1, clamp(position - 2), clamp(position - 3));
      dispatchEvent(new Event('plotpaint'));
      return;
    }

    const progress = ease(position / .55) * (1 - ease((position-1)/.32));
    const added = Math.round(phrase.works * clamp((position - .55) / .45));
    const countText = (phrase.working + added).toLocaleString('en-US');
    if ($('#count').textContent !== countText) $('#count').textContent = countText;
    $('#extra').hidden = added < phrase.works;
    const lift = ease((position - 1.49) / .51);
    const fade = 1 - ease((position - 1.32) / .32);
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
      for (const {id,color} of spaceDots) {
        const {x,y,r} = grid[id];
        circle(x,y,r+3*pulse,paper);
        circle(x,y,r+2*pulse,color);
      }
    }
    if (position >= 1.49) drawTopicSpace(lift);
    dispatchEvent(new Event('plotpaint'));
  }

  function paint() {
    if (!layout) return;
    paintPhrase();
    ctx = scoringContext;
    const {w,h,cloud,focus,distribution,stacks,results,similarityX,originalX} = layout;
    ctx.clearRect(0,0,w,h);
    const p = Math.max(0, position - scoringStart);
    const labelIndex = Math.round(p);
    if (displayed !== labelIndex) updateLabels(labelIndex);

    if (p < 1) layer(1 - ease(p), () => drawSpace(layout,1));
    layer(ease(p) * (1 - ease((p - 2) * 2)), () => axis(similarityX,[0,.25,.5,.75,1],'Less similar','More similar'));
    layer(ease(p - 1) * (1 - ease((p - 2) * 2.5)),drawAverages);
    layer(ease((p - 2.4) / .6) * (1 - ease(p - 3)), () => axis(originalX,[0,.2,.4,.6,.8],'Familiar','Original'));
    if (p < 1) particles([],cloud,p);
    else if (p < 2) particles(cloud,focus,p-1);
    else if (p < 3) particles(focus,distribution,p-2,'collapse');
    else if (p < 4) particles(distribution,stacks,p-3,'sort');
    else particles(stacks,results,reveal);
    if (p > 2 && p < 4) {
      layer(ease((p-2)*3) * (1-ease((p-3)*2)), () => drawOriginality(ease((p-2.35)/.65)));
    }
    if (p > 3) layer(ease(p-3), drawStacks);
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
    const goal = spaceDots[activeDot].topic;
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
      vectorPosition = spaceDots[activeDot].topic;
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
      const figure = i < scoringStart ? $('#phrase-paper') : $('#paper');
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
    $('#embedding-note').textContent = `A and ${other} are ${degrees}° apart, with a cosine similarity of ${fmt(similarity)}.`;
  }
  choices.forEach((button,index) => button.addEventListener('click', () => {
    selection = index+1;
    choices.forEach(el => el.setAttribute('aria-pressed',el === button));
    describeAngle();
    displayed = -1;
    changeStage(scoringStart);
  }));
  describeAngle();
  $('#originality-calculation').textContent =
    '1 − ' + mean(0).toFixed(5) + ' = ' + originality[references[0]].toFixed(5);
  betButtons.forEach(button => button.addEventListener('click', () => {
    bet = button.dataset.bet;
    betButtons.forEach(el => el.setAttribute('aria-pressed', el === button));
    const result = i => `${groups_776.hits[i]} out of ${groups_776.size[i]} (${percentage(groups_776.hits[i] / groups_776.size[i])})`;
    $('.bet-result').textContent = (bet === 'familiar' ? 'You got it. ' : '') +
      `In the most familiar group, ${result(0)} made the top tenth. In the most original, ${result(9)}. Familiar wins, but barely. Does that hold for the other cartoons?`;
    displayed = -1;
    changeStage(passages.length - 1);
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
      const {x,y,r} = phraseLayout.grid[references[0]];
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
  const plotObserver = new ResizeObserver(measure);
  plotObserver.observe(canvas);
  plotObserver.observe(phraseCanvas);
  const observer = new ResizeObserver(scheduleScroll);
  document.querySelectorAll('.passages').forEach(el => observer.observe(el));
  addEventListener('scroll',scheduleScroll,{passive:true});
  addEventListener('resize',scheduleScroll);
  addEventListener('load',() => followScroll(true));
  reduced.addEventListener('change',() => changeStage(stage,true));
})();
