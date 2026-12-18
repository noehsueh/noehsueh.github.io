/* Act III answers the question on the cover. Three quiz questions: two similar lines, pick the winner, and the reader's own line.
   The reader's caption stays on this device and is never submitted. */
(() => {
  const {data, draft, save, onDraftChange, escape, tips, $} = window.Story;
  const root = $('#act3');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {now, still, markers, unique, overlap, n: total} = data.now_still;
  const top = data.dotData.favorites.length;
  const number = n => n.toLocaleString('en-US');
  const ordinal = n => number(n) + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const percent = group => (100 * group.favorites / group.entries).toFixed(1) + '%';
  const example = word => markers.find(row => /still/.test(row.caption) === (word === 'still'));
  const place = word => example(word).place;
  const gap = place('now') - place('still');

  // Dealt out of order, so the winner isn't the first card.
  const finalists = ['A', 'B', 'C', 'D'].map(key => data.final_four.markers.find(row => row.label === key));
  const quote = text => '“' + escape(text.replaceAll("'", '’').replace(/\.?$/, '.')) + '”';

  const question = n => `<p class="a3-question"><span aria-hidden="true">${[1, 2, 3].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>Question ${n} of 3</p>`;

  root.innerHTML = `
    <div class="chapter"><span>Act III</span><h2>You’ve got a line.<br>Do you send it in?</h2>
      <p>Back to the sofa for three questions. The readers answered the first two. The last one’s yours.</p></div>
    <figure class="a3-cartoon"><img src="assets/images/room.jpg" width="2560" height="1905" alt="Two women sit on a sofa beside a mechanic working under a car raised on a lift in their living room." loading="lazy"></figure>

    <div class="a3-opening">
      <figure class="a3-paper">
        <div class="a3-plothead"><span id="a3-mode"></span><span id="a3-unit"></span></div>
        <canvas id="a3-grid" role="img"></canvas>
        <figcaption id="a3-plot-note"></figcaption>
      </figure>
      <div class="a3-passages">
        <div class="a3-step" id="two-words-worth-hearing">
          ${question(1)}
          <h3>Now or <em>still?</em></h3>
          <p>“Now” and “still” are both on our TF–IDF stop-word list. Read the captions with those words in place. Which line did readers like more?</p>
          <div class="a3-pair" role="group" aria-label="Choose the caption readers liked more">
            <button type="button" data-vote="now" aria-pressed="false">“Yes, he’s working from home <b>now</b>”</button>
            <button type="button" data-vote="still" aria-pressed="false">“He’s <b>still</b> working from home.”</button>
          </div>
          <p class="a3-verdict" id="a3-verdict" aria-live="polite"></p>
        </div>
        <div class="a3-step">
          <h3>Same joke, ${number(gap)} places apart</h3>
          <p>“Still” tied for <b class="a3-blue">${ordinal(place('still'))}</b> out of ${number(total)}. “Now” tied for <b class="a3-rust">${ordinal(place('now'))}</b>. Was it the word, or something else?</p>
          <p>We had a theory. <a href="https://nextml.github.io/caption-contest-data/dashboards/776.html">Entries closed in October 2021</a>, a year and a half into the pandemic. Working from home <i>now</i> was old news. <i>Still</i> makes you wonder how many months that car has been up there.</p>
          <p>If that’s what made readers laugh, we ought to see “still” in the top tenth more often. Do we?</p>
        </div>
        <div class="a3-step">
          <h3>So we checked</h3>
          <p>We pulled out every entry that says “work from home,” “works from home” or “working from home” along with one of our two words. That gives us <b class="a3-blue">${still.entries} captions with “still”</b> and <b class="a3-rust">${now.entries} with “now.”</b></p>
        </div>
        <div class="a3-step">
          <h3>Too close to call</h3>
          <p>Line them up from best to worst, and both words are all over the place. ${still.favorites} of the ${still.entries} “still” captions reached the top tenth, and so did ${now.favorites} of the ${now.entries} “now” captions. That’s <b class="a3-blue">${percent(still)}</b> and <b class="a3-rust">${percent(now)}</b>.</p>
          <p>${overlap === 1 ? 'One entry used' : overlap + ' entries used'} both words. Across ${unique} distinct captions we found little evidence of an edge for either word.</p>
          <p class="a3-aside">The groups are small, and our two lines differ in more than one word. “Still” got ${example('still').votes} ratings and “now” only ${example('now').votes}, so its spot near the bottom is shaky, too.</p>
          <p>So much for a lucky word. What did readers like best?</p>
        </div>
      </div>
    </div>

    <section class="a3-final" id="can-you-pick-the-crowds-favorite" aria-labelledby="a3-final-title">
      <header>${question(2)}<h3 id="a3-final-title">Which did readers rate highest?</h3>
        <p>These four people looked at the same car over the same sofa. One of them wrote the line readers rated highest out of all ${number(total)}. Pick it, or keep scrolling to see the answer.</p></header>
      <div class="a3-cards">${finalists.map((row, i) => `<button type="button" data-final="${i}" aria-pressed="false"><span>${quote(row.caption)}</span><strong>Is it this one?</strong></button>`).join('')}</div>
      <div id="a3-final-chart"></div>
      <div class="a3-answer" id="a3-answer" aria-live="polite"></div>
    </section>

    <div class="a3-turn" id="would-you-send-it-in">
      <div>
        ${question(3)}
        <h3>Your line, please</h3>
        <p><span id="a3-score"></span> Now for the one that counts. <span id="a3-prompt"></span></p>
        <label for="a3-caption">What’s one of them saying?</label>
        <textarea maxlength="220" id="a3-caption" rows="2" placeholder="Write your caption…"></textarea>
        <p class="a3-privacy">Your caption stays on this device. We don’t score it or send it anywhere.</p>
      </div>
      <div>
        <p class="a3-checks-lead">Your cheat sheet. Yes, you’re allowed to use it.</p>
        <ol class="a3-checks">
          ${tips.map(({title, ask}) => `<li><b>${title}</b> ${ask}</li>`).join('')}
        </ol>
        <p class="a3-confession">After two million captions, we still can’t tell you whether yours is funny. On average, our word-based originality score explains just <b>0.5%</b> of the variation in ratings within a contest.</p>
      </div>
    </div>

    <div class="a3-ending">
      <h3>Someone already wrote your joke. <em>Send it in anyway.</em></h3>
      <img class="a3-ending-cartoon" width="2560" height="1905" loading="lazy" src="assets/images/room.jpg" alt="The living room cartoon.">
      <div class="a3-ending-card"><p class="a3-your-line" hidden></p><p class="a3-company">${data.phrase.working} captions already say <strong>“working from home.”</strong></p></div>
      <p>Remember the two captions separated by one syllable? “He’s still working from home” tied for ${ordinal(place('still'))}. “Yep, he’s still working from home” placed <strong>48th out of ${number(total)}</strong>.</p>
      <p>Did “Yep” do it? We’d need to show both versions to comparable groups of voters to find out. But there it is. One of the ${data.phrase.working} captions that said “working from home” beat more than 99% of the field.</p>
      <p>So take another look at the woman on the sofa. Is she proud of the arrangement? Fed up? Has she forgotten the car is even there?</p>
      <p class="a3-last">How would<br>you finish it?</p>
      <div class="a3-ending-actions"><button type="button" id="a3-keep">Keep my line</button><a href="#your-turn">Try another</a></div>
      <p class="a3-last-status" aria-live="polite"></p>
    </div>`;

  window.Story.motion.setupSofa($('#act3 .a3-cartoon img'), $('.a3-ending-cartoon'), $('.a3-ending-card'));

  /* Scene 1: every caption as a dot, best rated at the top left. */
  const canvas = $('#a3-grid');
  const ctx = canvas.getContext('2d');
  const css = getComputedStyle(root);
  const color = name => css.getPropertyValue(name).trim();
  const blue = color('--blue'), rust = color('--orange'), ink = color('--ink'), paper = color('--paper');
  const steps = [...root.querySelectorAll('.a3-step')];
  const clamp = x => Math.min(1, Math.max(0, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
  const words = [
    {name: 'still', color: blue, ...still, slot: place('still') - 1},
    {name: 'now', color: rust, ...now, slot: place('now') - 1}
  ];
  const scenes = [
    ['Every caption, best to worst', '1 dot = 1 caption', `${number(total)} entries in order of reader rating. The darker dots are the <b>top tenth</b>.`],
    ['Two versions of the setup', '1 dot = 1 caption', `<b>Still</b> placed ${ordinal(place('still'))}. <em>Now</em> placed ${ordinal(place('now'))}.`],
    ['Every “still” and “now”', '1 dot = 1 caption', `<b>${still.entries} “still”</b> and <em>${now.entries} “now”</em> captions about working from home.`],
    ['From best to worst', '1 dot = 1 caption', `In the top tenth: <b>${percent(still)} of “still”</b> and <em>${percent(now)} of “now.”</em>`]
  ];
  let layout, backdrop, voted = false, scene = -1;
  const state = {pair: 0, all: 0, line: 0};
  let target = {...state}, frame = 0, last = 0;

  function measure() {
    const w = canvas.clientWidth, h = canvas.clientHeight, density = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    const columns = Math.round(Math.sqrt(total * w / h));
    const dx = w / columns, dy = h / Math.ceil(total / columns), r = Math.min(dx, dy) * .36;
    const at = slot => ({x: (slot % columns + .5) * dx, y: (Math.floor(slot / columns) + .5) * dy});
    layout = {w, h, density, r, at};
    // The gray dots never move, so draw them once.
    backdrop = document.createElement('canvas');
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    const back = backdrop.getContext('2d');
    back.scale(density, density);
    for (const [from, to, fill] of [[0, top, '#8f9294'], [top, total, '#d3d4d0']]) {
      back.fillStyle = fill;
      back.beginPath();
      for (let slot = from; slot < to; slot++) {
        const {x, y} = at(slot);
        back.moveTo(x + r, y);
        back.arc(x, y, r, 0, Math.PI * 2);
      }
      back.fill();
    }
    // Where the same dots sit on the two lines. Neighbors stack up instead of overlapping.
    const big = Math.max(2.6, Math.min(4.6, w / 135)), left = 8, right = w - 8, bin = big * 2 + 1;
    layout.big = big;
    layout.scale = slot => lerp(left, right, slot / (total - 1));
    words.forEach((word, row) => {
      word.base = h * (row ? .84 : .42);
      const stacks = {};
      word.spots = word.ranks.map(slot => {
        const key = Math.round(layout.scale(slot) / bin);
        const level = stacks[key] = (stacks[key] ?? -1) + 1;
        return {slot, from: at(slot), to: {x: Math.min(right, Math.max(left, key * bin)), y: word.base - big - 2 - level * (big * 2 + .6)}};
      });
    });
    draw();
  }

  function circle(x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function text(value, x, y, fill = ink, align = 'left', font = '600 12px DM, sans-serif') {
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fill;
    ctx.fillText(value, x, y);
  }
  function tag(value, x, y, fill) {
    ctx.font = '700 14px DM, sans-serif';
    const wide = ctx.measureText(value).width + 14;
    const left = x + 14 + wide > layout.w ? x - 14 - wide : x + 14;
    const middle = Math.min(layout.h - 12, Math.max(12, y));
    ctx.fillStyle = paper;
    ctx.fillRect(left, middle - 12, wide, 24);
    text(value, left + 7, middle + 1, fill, 'left', '700 14px DM, sans-serif');
  }

  function draw() {
    if (!layout) return;
    const {w, h, density, r, big, scale} = layout;
    const pair = ease(state.pair), all = ease(state.all), line = state.line;
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const fade = ease(line * 1.6);
    ctx.globalAlpha = lerp(1, .45, Math.max(pair, all)) * (1 - fade);
    if (ctx.globalAlpha > .01) ctx.drawImage(backdrop, 0, 0, w, h);
    ctx.globalAlpha = ease((line - .35) / .65);
    if (ctx.globalAlpha > .01) {
      for (const {name, base, color: fill, entries, favorites} of words) {
        ctx.fillStyle = '#e8ecee';
        ctx.fillRect(scale(0) - 8, base - h * .27, scale(top) - scale(0) + 8, h * .27);
        ctx.fillStyle = ink;
        ctx.fillRect(0, base, w, 1);
        text('“' + name + '”', w, base - h * .31, fill, 'right', '700 14px DM, sans-serif');
        text(`Top tenth: ${favorites} of ${entries}`, 0, base - h * .31, fill);
      }
      text('1st', 0, h - 10, '#555', 'left', '12px DM, sans-serif');
      text(ordinal(total), w, h - 10, '#555', 'right', '12px DM, sans-serif');
    }
    ctx.globalAlpha = all;
    if (all > .01) words.forEach((word, row) => word.spots.forEach(({from, to}, i) => {
      // Dots leave the grid in a short stagger and drop onto their line.
      const t = ease((line - (i / word.spots.length * .3 + row * .08)) / .62);
      const lift = Math.sin(t * Math.PI) * h * .06;
      circle(lerp(from.x, to.x, t), lerp(from.y, to.y, t) - lift, lerp(Math.max(3, r * 1.7), big, t), word.color);
    }));
    ctx.globalAlpha = pair * (1 - all);
    if (ctx.globalAlpha > .01) {
      // Join the two dots, so the distance between them is something you can see.
      const [a, b] = words.map(word => layout.at(word.slot)), reach = ease((state.pair - .35) / .65);
      const bend = {x: Math.min(a.x, b.x) - w * .3, y: (a.y + b.y) / 2};
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = i / 40 * reach, u = 1 - t;
        ctx.lineTo(u * u * a.x + 2 * u * t * bend.x + t * t * b.x, u * u * a.y + 2 * u * t * bend.y + t * t * b.y);
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (reach > .6) {
        const x = (a.x + 2 * bend.x + b.x) / 4, words = number(gap) + ' places';
        ctx.font = '700 15px DM, sans-serif';
        const wide = ctx.measureText(words).width + 16;
        ctx.fillStyle = paper;
        ctx.fillRect(x - wide / 2, bend.y - 14, wide, 28);
        text(words, x, bend.y + 1, ink, 'center', '700 15px DM, sans-serif');
      }
    }
    if (ctx.globalAlpha > .01) for (const word of words) {
      const spot = layout.at(word.slot), size = 7 * (1 + .9 * (1 - pair));
      const x = Math.min(w - 10, Math.max(10, spot.x)), y = spot.y;
      circle(x, y, size + 2.5, paper);
      circle(x, y, size, word.color);
      tag(`${word.name} · ${ordinal(word.slot + 1)}`, x, y, word.color);
    }
    ctx.globalAlpha = 1;
  }

  function tick(time) {
    const passed = Math.min(.05, (time - last) / 1000);
    last = time;
    let moving = false;
    for (const key in state) {
      const gap = target[key] - state[key], step = passed / (key === 'line' ? 1.5 : .6);
      state[key] = Math.abs(gap) <= step || reduced.matches ? target[key] : state[key] + Math.sign(gap) * step;
      if (state[key] !== target[key]) moving = true;
    }
    draw();
    frame = moving ? requestAnimationFrame(tick) : 0;
  }
  function follow() {
    // On a phone the plot covers the top of the screen, so wait until a step is readable below it.
    const line = Math.max(innerHeight * .62, canvas.getBoundingClientRect().bottom + 90);
    const reached = steps.filter(step => step.getBoundingClientRect().top < Math.min(line, innerHeight * .82)).length - 1;
    const next = Math.max(reached, voted ? 1 : 0);
    if (next === scene) return;
    scene = next;
    target = {pair: +(scene === 1), all: +(scene >= 2), line: +(scene === 3)};
    const [title, unit, note] = scenes[scene];
    $('#a3-mode').textContent = title;
    $('#a3-unit').textContent = unit;
    $('#a3-plot-note').innerHTML = note;
    canvas.setAttribute('aria-label', title + '. ' + $('#a3-plot-note').textContent);
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  // Only a first guess made before the answer is on screen counts.
  const score = {};
  function grade(key, right) {
    if (!(key in score)) score[key] = right;
    const tries = Object.values(score), hits = tries.filter(Boolean).length;
    $('#a3-score').textContent = !tries.length ? 'You sat out the first two. We noticed.' :
      tries.length === 1 ? (hits ? 'One try, one hit. Not bad.' : 'One try, no luck yet.') :
      ['Zero for two. The readers surprised us, too.', 'One out of two. Not bad.', 'Two out of two! Who’s coaching whom?'][hits];
  }
  $('#a3-score').textContent = 'You sat out the first two. We noticed.';
  root.querySelectorAll('[data-vote]').forEach(button => button.addEventListener('click', () => {
    if (scene < 1) grade('word', button.dataset.vote === 'still');
    root.querySelectorAll('[data-vote]').forEach(b => b.setAttribute('aria-pressed', b === button));
    $('#a3-verdict').textContent = (button.dataset.vote === 'still' ? 'Good ear! ' : 'Readers went the other way. ') + 'Look how far apart the two dots landed.';
    voted = true;
    follow();
  }));

  /* Scene 2: the four finalists drop onto the line of places, like the baseballs in Act I. */
  const chart = $('#a3-final-chart');
  const answer = $('#a3-answer');
  let revealed = false, choice = null;
  function drawFinal() {
    const w = Math.max(300, Math.round(chart.clientWidth)), x = n => 24 + (w - 60) * Math.log(n) / Math.log(total);
    const mark = (n, anchor) => `<line x1="${x(n)}" y1="92" x2="${x(n)}" y2="99"/><text x="${x(n)}" y="116" text-anchor="${anchor}">${ordinal(n)}</text>`;
    const dots = !revealed ? '' : finalists.map(({place: n}) => {
      const won = n === 1, delay = {1: 1.15, 252: .7, 1199: .35}[n] || 0;
      return `<g class="${won ? 'won' : ''}" style="--delay:${delay}s"><circle cx="${x(n)}" cy="92" r="${won ? 9 : 6}"/><text x="${x(n)}" y="${won ? 70 : 74}" text-anchor="${won ? 'start' : 'middle'}"${won ? ` dx="-9"` : ''}>${ordinal(n)}</text></g>`;
    }).join('');
    chart.innerHTML = `<svg viewBox="0 0 ${w} 144" role="img" aria-label="${revealed ? 'The four captions placed ' + finalists.map(row => ordinal(row.place)).join(', ') + ' of ' + number(total) : 'All places from 1st to ' + ordinal(total)}.">
      <line x1="24" y1="92" x2="${w - 36}" y2="92"/>${mark(1, 'middle')}${mark(10, 'middle')}${mark(100, 'middle')}${mark(1000, 'middle')}${mark(total, 'middle')}
      <text class="a3-scale" x="${w / 2}" y="139" text-anchor="middle">All ${number(total)} captions, ranked by readers · log scale</text>${dots}</svg>`;
  }
  function reveal() {
    const before = revealed;
    revealed = true;
    root.querySelectorAll('[data-final]').forEach((button, i) => {
      const row = finalists[i];
      button.setAttribute('aria-pressed', i === choice);
      button.classList.toggle('won', row.place === 1);
      button.querySelector('strong').textContent = ordinal(row.place) + (row.place === 1 ? ' · The winner' : '') + (i === choice ? ' · Your pick' : '');
    });
    if (!before) drawFinal();
    const picked = choice === null ? '' : finalists[choice].place === 1 ? 'You got it! ' : 'Not this time. ';
    answer.innerHTML = `<p>${picked}Readers’ favorite was <b>${quote(finalists.find(row => row.place === 1).caption)}</b></p>
      <p>Let’s hold it up against the tips.</p>
      <ul class="a3-why">
        <li><b>The wording counts.</b> It starts like a marriage proposal and ends like a bill from the garage.</li>
        <li><b>Is it original?</b> TF–IDF + SVD puts it at the ${ordinal(data.winner.svd)} percentile of originality. MiniLM puts it at the ${ordinal(data.winner.minilm)}.</li>
        <li><b>It needs the drawing.</b> Without that car, it’s just somebody’s sad love life.</li>
      </ul>
      <p>That’s our reading, of course, and one winner isn’t a recipe.</p>
      <p class="a3-moral">The twist is in the estimate.</p>`;
    answer.classList.add('shown');
  }
  root.querySelectorAll('[data-final]').forEach(button => button.addEventListener('click', () => {
    choice = Number(button.dataset.final);
    if (!revealed) grade('winner', finalists[choice].place === 1);
    reveal();
  }));
  // A reader who scrolls on without picking still gets the answer.
  function revealOnScroll() {
    if (!revealed && chart.getBoundingClientRect().bottom < innerHeight * .55) reveal();
  }

  /* Scene 3 and the ending: the reader's own line. */
  const field = $('#a3-caption');
  const line = $('.a3-your-line');
  function syncDraft() {
    const words = draft.caption.trim();
    if (document.activeElement !== field) {
      field.value = draft.caption;
      $('#a3-prompt').textContent = words ? 'Here’s the line you started with. Keep it, fix it or begin again.' : 'What would you send in? No pressure. Only 7,580 others went first.';
    }
    line.hidden = !words;
    line.textContent = words ? '“' + words + '”' : '';
    $('#a3-keep').textContent = words ? 'Keep my line' : 'Keep it blank';
  }
  field.addEventListener('input', () => save('caption', field.value));
  onDraftChange(syncDraft);
  syncDraft();
  $('#a3-keep').addEventListener('click', () => {
    window.Story.motion.cheer();
    $('.a3-last-status').textContent = draft.caption.trim() ? 'Saved on this device. This contest closed in 2021, but there’s always another cartoon.' : 'A bold choice. The drawer is full of those.';
  });

  let waiting = false;
  function onScroll() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; follow(); revealOnScroll(); });
  }
  addEventListener('scroll', onScroll, {passive: true});
  // Phones resize the window when the address bar hides. Only redraw if the plots changed size.
  addEventListener('resize', () => {
    if (canvas.clientWidth !== layout.w) drawFinal();
    if (canvas.clientWidth !== layout.w || canvas.clientHeight !== layout.h) measure();
    onScroll();
  });
  drawFinal();
  measure();
  follow();
  document.fonts?.ready.then(draw);
})();
