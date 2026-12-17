/* Act III. The choices are kept on this device and never submitted. */
(() => {
  const {data, draft, save, onDraftChange, escape} = window.Story;
  const root = document.getElementById('act3');
  const {now, still} = data.now_still;
  const hitRate = group => (100 * group.favorites / group.entries).toFixed(1) + '%';
  const final = data.final_four.markers;
  const answers = {
    A: 'Working from home has given us ups and downs.',
    B: 'Virtual tune-up.',
    C: 'He hasn’t proposed yet, but he did give me a written estimate.',
    D: 'It’s hard to find one who makes house calls.'
  };
  const finalOrder = ['C', 'D', 'A', 'B'];
  // How often each quarter of this contest, from most familiar to most original, made the top tenth.
  const {originality, favorites} = data.dotData;
  const ranked = originality.map((_, i) => i).filter(i => originality[i] !== null).sort((a, b) => originality[a] - originality[b]);
  const starred = new Set(favorites);
  const cut = ranked.length / 4;
  const quarters = [['familiar', 'Most familiar quarter', 0, cut], ['middle', 'Middle half', cut, 3 * cut], ['original', 'Most original quarter', 3 * cut, 4 * cut]]
    .map(([key, name, from, to]) => {
      const ids = ranked.slice(from, to), hits = ids.filter(i => starred.has(i)).length;
      return {key, name, hits, size: ids.length, rate: 100 * hits / ids.length};
    });
  const position = (place, total) => 100 * (place - 1) / (total - 1);
  const histogram = () => {
    const h = data.originality, width = 700, height = 190;
    const max = Math.max(...h.counts), dx = width / h.counts.length;
    const scaleX = x => (x - h.edges[0]) / (h.edges.at(-1) - h.edges[0]) * width;
    const bars = h.counts.map((v, i) => `<rect x="${(i*dx).toFixed(2)}" y="${(height-22-v/max*130).toFixed(2)}" width="${(dx-1).toFixed(2)}" height="${(v/max*130).toFixed(2)}" fill="${h.edges[i+1] <= h.q25 ? 'var(--blue)' : h.edges[i] >= h.q75 ? 'var(--orange)' : '#a8a9a6'}" opacity=".72" />`).join('');
    const marker = scaleX(h.opening).toFixed(1);
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Distribution of originality scores among 7,541 scored entries. The example caption falls in the most familiar quarter.">${bars}<line x1="${marker}" y1="10" x2="${marker}" y2="168" stroke="var(--blue)" stroke-width="2"/><text x="${Number(marker)+7}" y="22" fill="var(--blue)" font-size="14" font-family="sans-serif">Our example</text><line x1="0" y1="168" x2="700" y2="168" stroke="#242424"/><text x="0" y="187" font-size="12" font-family="sans-serif">More familiar</text><text x="700" y="187" font-size="12" font-family="sans-serif" text-anchor="end">More original</text></svg>`;
  };
  root.innerHTML = `
    <div class="a3-chapter" id="two-words-worth-hearing">
      <div class="a3-kicker">ACT III <span> / </span> BACK ON THE SOFA</div>
      <h2>Now or <em>still?</em></h2>
      <p class="a3-lead">Two almost identical lines. Two very different reactions.</p>
      <figure class="a3-cartoon"><img src="assets/images/room.jpg" alt="Two women sit on a sofa beside a mechanic working under a car raised on a lift in their living room." loading="lazy"><figcaption>THE NEW YORKER CARTOON CAPTION CONTEST · #776</figcaption></figure>
    </div>
    <div class="a3-text a3-vote">
      <p class="a3-question">Which one do you think readers liked more?</p>
      <div class="a3-pick-grid" role="group" aria-label="Choose which caption readers liked more">
        <button class="a3-pick" data-vote="A" aria-pressed="false"><span>A</span><span>“Yes, he’s working from home <strong>now</strong>”</span></button>
        <button class="a3-pick" data-vote="B" aria-pressed="false"><span>B</span><span>“He’s <strong>still</strong> working from home.”</span></button>
      </div>
      <button class="a3-link" id="a3-reveal-vote" aria-expanded="false" aria-controls="a3-vote-result">Reveal the readers’ ratings <span aria-hidden="true">↗</span></button>
      <div class="a3-vote-result" id="a3-vote-result" hidden aria-live="polite">
        <div class="a3-mini-label">PLACE AMONG 7,580 CAPTIONS</div>
        <div class="a3-board" role="img" aria-label="Still ranked 324th in the top tenth. Now ranked 6,855th in the bottom tenth."><div class="a3-board-shade first"></div><div class="a3-board-shade last"></div><div class="a3-marker" style="left:${position(324,7580)}%"><i></i><span><b>B · 324th</b><small>207 votes</small></span></div><div class="a3-marker end" style="left:${position(6855,7580)}%"><i></i><span><b>A · 6,855th</b><small>45 votes</small></span></div></div>
        <div class="a3-axis"><span>1st</span><span>7,580th</span></div>
        <p class="a3-result-copy">“Still” finished <strong>6,531 places</strong> ahead of “now.” The two scores also had different numbers of votes.</p>
      </div>
    </div>
    <div class="a3-text a3-context">
      <div class="a3-date">OCTOBER <strong>2021</strong></div>
      <p>How did the lines end up so far apart? One clue might be the date. <a href="https://nextml.github.io/caption-contest-data/dashboards/776.html">Entries closed in October 2021</a>, a year and a half into the pandemic.</p>
      <p><strong>604 captions</strong> mentioned COVID, the pandemic, coronavirus, lockdown or quarantine directly. One went like this.</p>
      <blockquote>“I haven’t the heart to tell him lockdown is over.”</blockquote>
      <p>In March 2020, working from home <em>now</em> was the news. By late 2021, <em>still</em> might make you wonder how many months that car had been in the living room.</p>
      <p>The date changes how we hear the joke. Did readers hear it that way, too?</p>
      <p>We checked entries containing “work from home,” “works from home” or “working from home.” How often did those with <i>still</i> or <i>now</i> become favorites?</p><div class="a3-fact-pair"><div><strong>${still.favorites} <small>of</small> ${still.entries}</strong><span>“still” captions made the top tenth</span></div><div><strong>${now.favorites} <small>of</small> ${now.entries}</strong><span>“now” captions made the top tenth</span></div></div>
      <p>That’s <strong>${hitRate(still)}</strong> and <strong>${hitRate(now)}</strong>. The groups contain only ${still.favorites + now.favorites} favorites in all. The two featured lines differ in more than one word, and the archive can’t tell us what voters were thinking.</p>
    </div>
    <div class="a3-divider" aria-hidden="true"><span>✳</span> &nbsp; &nbsp; <span>✳</span> &nbsp; &nbsp; <span>✳</span></div>
    <div class="a3-text" id="would-you-send-it-in">
      <div class="a3-kicker">YOUR TURN, AGAIN</div>
      <h2>Would you send it in?</h2>
      <p>That’s the end of your coaching, so here’s a confession from the coaches. Even across hundreds of cartoons, our word-based originality score explains only about <strong>0.5%</strong> of the variation in ratings within a contest. Two lines can sound almost identical and finish thousands of places apart.</p>
      <p>Take another look at your own caption. Keep it, change it, or start over.</p>
      <img class="a3-inline-cartoon" src="assets/images/room.jpg" width="2560" height="1905" loading="lazy" alt="The women on the sofa, waiting for your caption.">
      <label class="a3-field-label" for="a3-caption">YOUR CAPTION</label>
      <textarea maxlength="220" id="a3-caption" rows="2" placeholder="What’s one of the women saying?"></textarea>
      <fieldset class="a3-guess"><legend>Where do you think your caption belongs?</legend><label><input type="radio" name="a3-quarter" value="familiar"> Most familiar quarter</label><label><input type="radio" name="a3-quarter" value="middle"> Somewhere in the middle</label><label><input type="radio" name="a3-quarter" value="original"> Most original quarter</label></fieldset>
      <div class="a3-quarter-result" id="a3-quarter-result" aria-live="polite" hidden></div>
      <p class="a3-privacy">Your caption stays on this device. Nothing is submitted.</p>
      <details class="a3-example"><summary>See how the example caption compares <span aria-hidden="true">↗</span></summary>
        <p>Here’s where our example lands among the 7,541 scored entries.</p>
        <blockquote>“Yep, he’s still working from home.”</blockquote>
        <div class="a3-hist">${histogram()}</div>
        <p>It falls near the <strong>2nd percentile</strong> of originality, in the most familiar tenth. Its audience rank was 48th.</p>
        <p>It landed in group 1 of 10. In this contest, ${data.groups_776.hits[0]} of the 754 entries in that group made the top tenth.</p><p>The two work-from-home lines we compared finished <strong>324th</strong> and <strong>6,855th</strong>. We can find the company a line keeps. For a verdict on whether it’s funny, you’ll need readers.</p>
        <p class="a3-privacy">This is a worked example. New captions aren’t scored on this page.</p>
      </details>
    </div>
    <div class="a3-game" id="can-you-pick-the-crowds-favorite">
      <div class="a3-game-intro"><div class="a3-kicker">ONE LAST GUESS</div><h2>Can you pick the crowd’s <em>favorite?</em></h2><p>We still owe you the highest-rated caption for this cartoon. It’s one of these four real entries.</p></div>
      <div class="a3-game-inner">
        <div class="a3-game-head"><div><span class="a3-step-no">01</span><h3>Put them in your order.</h3><p>Use the arrows to move your favorite to the top. You can also skip straight to the reveal.</p></div></div>
        <ol class="a3-rank-list" id="a3-rank-list" aria-label="Your caption ranking"></ol>
        <div class="a3-game-head a3-second"><div><span class="a3-step-no">02</span><h3>Switch seats.</h3><p>Which one do you think the audience liked best?</p></div></div>
        <div class="a3-audience" role="group" aria-label="Predict the audience favorite">${Object.keys(answers).map(k => `<button data-audience="${k}" aria-pressed="false">${k}</button>`).join('')}</div>
        <fieldset class="a3-guess a3-d-guess"><legend>Where did D land among all 7,580 entries?</legend><label><input type="radio" name="a3-tier" value="below"> Below halfway</label><label><input type="radio" name="a3-tier" value="above"> Above halfway</label><label><input type="radio" name="a3-tier" value="top"> In the top tenth</label></fieldset>
        <button class="a3-action" id="a3-reveal-game" aria-expanded="false" aria-controls="a3-game-result">Reveal the audience ranking <span aria-hidden="true">→</span></button>
        <div id="a3-game-result" class="a3-game-result" hidden aria-live="polite"></div>
      </div>
    </div>
    <div class="a3-ending">
      <div class="a3-kicker">BACK TO THE BEGINNING</div>
      <h2>Someone already<br>wrote your joke.</h2>
      <img class="a3-ending-cartoon" width="2560" height="1905" loading="lazy" src="assets/images/room.jpg" alt="The living room cartoon.">
      <div class="a3-ending-card"><p class="a3-your-line" hidden></p><div class="a3-warning">${data.phrase.working - 1} other captions already say<br><strong>“working from home.”</strong></div><p class="a3-note">You’d be in good company.</p></div>
      <p>They say a thousand readers will see a thousand Hamlets. Show a thousand people the same cartoon, though, and plenty of them will laugh at the same spot. In our data, the largest theme drew about 40% of a contest’s captions on average. Many people found the same joke, and then each of them wrote their own line. Don’t let the company scare you off. A popular theme made little difference to any one entry’s chances.</p>
      <p>So how far should that line wander before it’s funny? Every cartoon has its own temper. Some only ask you to play along with the picture. Others seem to reward an extra half step, and by our word-based measure that half step comes early, about a third of the way from familiar to original. In about six contests out of ten, the best average rating belonged to one of the three most familiar groups. Only six of the 376 contests saved it for the three most original.</p>
      <p>Will that get you into the magazine? We can’t promise. We studied readers’ ratings, and <i>The New Yorker</i>’s editors pick the finalists. After two million captions, we still can’t tell you whether yours is funny. Sorry.</p>
      <p>But one writer did send in “Yep, he’s still working from home,” one of the most familiar lines in the whole pile. It placed <strong>48th out of 7,580</strong>.</p>
      <p>Next time you meet a cartoon without a caption, take your time. Look at the people on the sofa, then at the car hanging over the living room. The artist has already told half the joke.</p>
      <p class="a3-last">How would<br>you finish it?</p>
      <div class="a3-ending-actions"><button data-end="Keep it">Keep it <span>↗</span></button><a href="#your-turn" data-end="Try another version">Try another version <span>↗</span></a></div><p class="a3-last-status" aria-live="polite"></p>
    </div>`;

  const voteButtons = [...root.querySelectorAll('[data-vote]')];
  const voteResult = root.querySelector('#a3-vote-result');
  const revealVote = root.querySelector('#a3-reveal-vote');
  function showVote() { voteResult.hidden = false; revealVote.setAttribute('aria-expanded', 'true'); revealVote.textContent = 'Ratings revealed'; }
  voteButtons.forEach(button => button.addEventListener('click', () => { voteButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button))); showVote(); }));
  revealVote.addEventListener('click', showVote);

  const quarterResult = root.querySelector('#a3-quarter-result');
  const quarterInputs = [...root.querySelectorAll('input[name="a3-quarter"]')];
  function showQuarter(value) {
    const picked = quarters.find(q => q.key === value);
    if (!picked) return;
    quarterResult.hidden = false;
    quarterResult.innerHTML = `<div class="a3-mini-label">SHARE OF REAL ENTRIES THAT MADE THE TOP TENTH</div>${quarters.map(q => `<div class="a3-quarter${q === picked ? ' picked' : ''}"><span>${q.name}</span><i><b class="${q.key}" style="width:${(q.rate / 16 * 100).toFixed(1)}%"></b></i><strong>${q.rate.toFixed(1)}%</strong></div>`).join('')}<p>You picked the <strong>${picked.name.toLowerCase()}</strong>. In this contest, ${picked.hits} of its ${picked.size.toLocaleString('en-US')} entries became audience favorites. That’s how the group did. It can’t tell you how your line would do.</p>`;
  }
  quarterInputs.forEach(input => input.addEventListener('change', () => { save('quarter', input.value); showQuarter(input.value); }));
  const remembered = quarterInputs.find(input => input.value === draft.quarter);
  if (remembered) { remembered.checked = true; showQuarter(remembered.value); }

  const captionField = root.querySelector('#a3-caption');
  const endingCaption = root.querySelector('.a3-your-line');
  const endingStatus = root.querySelector('.a3-last-status');
  function syncDraft() {
    const line = draft.caption.trim();
    if (document.activeElement !== captionField) captionField.value = draft.caption;
    endingCaption.hidden = !line;
    endingCaption.textContent = line ? `“${line}”` : '';
  }
  captionField.addEventListener('input', () => save('caption', captionField.value));
  onDraftChange(syncDraft);
  syncDraft();

  window.Story.motion.setupSofa(root.querySelector('.a3-cartoon img'), root.querySelector('.a3-ending-cartoon'), root.querySelector('.a3-ending-card'));

  let order = ['A','B','C','D'];
  let audience = '';
  const list = root.querySelector('#a3-rank-list');
  function drawRanking(focusLabel, focusDirection) {
    list.innerHTML = order.map((key, index) => `<li><span class="a3-rank-number">0${index+1}</span><span class="a3-rank-letter">${key}</span><span class="a3-rank-text">“${escape(answers[key])}”</span><span class="a3-rank-buttons"><button data-move="up" data-key="${key}" aria-label="Move caption ${key} up" ${index === 0 ? 'disabled' : ''}>↑</button><button data-move="down" data-key="${key}" aria-label="Move caption ${key} down" ${index === 3 ? 'disabled' : ''}>↓</button></span></li>`).join('');
    if (focusLabel) {
      const focus = list.querySelector(`[data-key="${focusLabel}"][data-move="${focusDirection}"]:not(:disabled)`) || list.querySelector(`[data-key="${focusLabel}"]:not(:disabled)`);
      focus?.focus();
    }
  }
  function resetGameResult() {
    root.querySelector('#a3-game-result').hidden = true;
    const button = root.querySelector('#a3-reveal-game');
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = 'Reveal the audience ranking <span aria-hidden="true">→</span>';
  }
  list.addEventListener('click', event => {
    const b = event.target.closest('[data-move]');
    if (!b) return;
    const at = order.indexOf(b.dataset.key), other = at + (b.dataset.move === 'up' ? -1 : 1);
    if (other < 0 || other >= order.length) return;
    [order[at], order[other]] = [order[other], order[at]];
    resetGameResult();
    drawRanking(b.dataset.key, b.dataset.move);
  });
  drawRanking();
  root.querySelectorAll('[data-audience]').forEach(button => button.addEventListener('click', () => {
    audience = button.dataset.audience;
    resetGameResult();
    root.querySelectorAll('[data-audience]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  }));
  root.querySelectorAll('input[name="a3-tier"]').forEach(input => input.addEventListener('change', resetGameResult));
  root.querySelector('#a3-reveal-game').addEventListener('click', event => {
    const section = root.querySelector('#a3-game-result');
    const pairs = order.reduce((count, a, i) => count + order.slice(i+1).filter(b => finalOrder.indexOf(a) < finalOrder.indexOf(b)).length, 0);
    const rows = final.map((entry, index) => `<li><span class="a3-rank-number">0${index+1}</span><span class="a3-rank-letter">${entry.label}</span><span class="a3-rank-text">“${escape(answers[entry.label])}”<small>${entry.place === 1 ? '1st' : entry.place === 252 ? '252nd' : entry.place === 1199 ? '1,199th' : 'Tied for 6,855th'} · ${entry.group === 1 ? 'Most familiar tenth' : entry.group === 10 ? 'Most original tenth' : 'Originality group ' + entry.group}</small></span></li>`).join('');
    const tier = root.querySelector('input[name="a3-tier"]:checked');
    const tracks = final.map(entry => `<div class="a3-four-track"><b>${entry.label}</b><div><span class="a3-track-zone"></span><span class="a3-track-dot ${entry.group <= 5 ? 'familiar' : 'original'}" style="left:${position(entry.place, data.final_four.n)}%"></span></div><small>${entry.place.toLocaleString()}${entry.place === 1 ? 'st' : entry.place === 252 ? 'nd' : 'th'}</small></div>`).join('');
    section.innerHTML = `<div class="a3-results-grid"><div><div class="a3-mini-label">YOUR ORDER</div><p class="a3-your-order">${order.join(' &nbsp; → &nbsp; ')}</p><p>${pairs} of 6 pairs agree with the audience order.</p>${audience ? `<p>You picked <strong>${audience}</strong> as the audience’s favorite. ${audience === 'C' ? 'You got it.' : 'The audience picked C.'}</p>` : ''}${tier ? `<p>You guessed D landed ${tier.value === 'top' ? 'in the top tenth. You got it.' : tier.value === 'above' ? 'above halfway. It reached the top tenth.' : 'below halfway. It reached the top tenth.'}</p>` : ''}</div><div><div class="a3-mini-label">THE AUDIENCE’S ORDER</div><ol class="a3-rank-list a3-final-list">${rows}</ol></div></div><div class="a3-four-chart" role="img" aria-label="C ranked first, D 252nd, A 1,199th, and B tied for 6,855th out of 7,580 captions."><div class="a3-mini-label">WHERE THE FOUR CAPTIONS LANDED</div>${tracks}<div class="a3-four-key"><span><i class="familiar"></i> Groups 1–5</span><span><i class="original"></i> Groups 6–10</span><span>Shaded area = top tenth</span><span>Originality measured with TF–IDF + SVD</span></div></div><p>D was in the most familiar tenth. C, the winner, was in group 2. A was in group 6, and B was in the most original tenth. The dots show their audience ranks, with blue for groups 1–5 and rust for groups 6–10.</p><p class="a3-moral">The winning line starts like a marriage proposal and ends like a bill from the garage. A computer can count the words it shares with other captions. It never sees that car over the sofa.</p>`;
    section.hidden = false;
    event.currentTarget.setAttribute('aria-expanded','true');
    event.currentTarget.textContent = 'Audience ranking revealed';
  });
  root.querySelectorAll('[data-end]').forEach(el => el.addEventListener('click', () => {
    save('final-choice', el.dataset.end);
    if (el.dataset.end === 'Keep it') window.Story.motion.cheer();
    endingStatus.textContent = el.dataset.end === 'Keep it' ? 'Your caption is yours to keep.' : '';
  }));
})();
