/* Act III answers the question on the cover. Two questions: pick the winner, and the reader's own line.
   The reader's caption stays on this device and is never submitted. */
(() => {
  const {data, draft, save, onDraftChange, escape, tips, $} = window.Story;
  const root = $('#act3');
  // The ending recalls where "He's still working from home" placed among all entries.
  const {markers, n: total} = data.now_still;
  const number = n => n.toLocaleString('en-US');
  const ordinal = n => number(n) + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const example = word => markers.find(row => /still/.test(row.caption) === (word === 'still'));
  const place = word => example(word).place;

  // Dealt out of order, so the winner isn't the first card.
  const finalists = ['A', 'B', 'C', 'D'].map(key => data.final_four.markers.find(row => row.label === key));
  const quote = text => '“' + escape(text.replaceAll("'", '’').replace(/\.?$/, '.')) + '”';

  const question = n => `<p class="a3-question"><span aria-hidden="true">${[1, 2].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>Question ${n} of 2</p>`;

  root.innerHTML = `
    <div class="chapter"><span>Act III</span><h2>You’ve got a line.<br>Do you send it in?</h2>
      <p>Back to the sofa for two questions. The readers answered the first. The second one’s yours.</p></div>
    <figure class="a3-cartoon"><img src="assets/images/room.jpg" width="2560" height="1905" alt="Two women sit on a sofa beside a mechanic working under a car raised on a lift in their living room." loading="lazy"></figure>

    <section class="a3-final" id="can-you-pick-the-crowds-favorite" aria-labelledby="a3-final-title">
      <header>${question(1)}<h3 id="a3-final-title">Which did readers rate highest?</h3>
        <p>These four people looked at the same car over the same sofa. One of them wrote the line readers rated highest out of all ${number(total)}. Pick it, or keep scrolling to see the answer.</p></header>
      <div class="a3-cards">${finalists.map((row, i) => `<button type="button" data-final="${i}" aria-pressed="false"><span>${quote(row.caption)}</span><strong>Is it this one?</strong></button>`).join('')}</div>
      <div id="a3-final-chart"></div>
      <div class="a3-answer" id="a3-answer" aria-live="polite"></div>
    </section>

    <div class="a3-turn" id="would-you-send-it-in">
      <div>
        ${question(2)}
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
        <p class="a3-confession">After two million captions, we still can’t tell you whether yours is funny. On average, our word-based originality score explains just <b>0.55%</b> of the variation in ratings within a contest.</p>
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

  // Only a first guess made before the answer is on screen counts.
  const score = {};
  function grade(key, right) {
    if (!(key in score)) score[key] = right;
    const tries = Object.values(score), hits = tries.filter(Boolean).length;
    $('#a3-score').textContent = !tries.length ? 'You skipped the first question. We noticed.' :
      hits ? 'You picked the winner. Who’s coaching whom?' : 'You missed the winner. The readers surprised us, too.';
  }
  $('#a3-score').textContent = 'You skipped the first question. We noticed.';
  /* Question 1: the four finalists drop onto the line of places, like the baseballs in Act I. */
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

  /* Question 2 and the ending: the reader's own line. */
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
    requestAnimationFrame(() => { waiting = false; revealOnScroll(); });
  }
  addEventListener('scroll', onScroll, {passive: true});
  // Phones resize the window when the address bar hides. Only redraw if the chart changed size.
  let chartWidth = chart.clientWidth;
  addEventListener('resize', () => {
    if (chart.clientWidth !== chartWidth) { chartWidth = chart.clientWidth; drawFinal(); }
    onScroll();
  });
  drawFinal();
})();
