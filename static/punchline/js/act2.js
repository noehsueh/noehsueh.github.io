/* Act I continues with the living-room topics, then the ballpark. */
(() => {
  const {data, escape: text} = window.Story;
  const root = document.getElementById("ideas");

  const { park, topics } = data;
  const percent = (number) => number.toFixed(1) + "%";
  const graphic = (name, width, height, content) =>
    '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + text(name) + '">' + content + '</svg>';
  const label = (x, y, words, extra = "") =>
    '<text x="' + x + '" y="' + y + '" ' + extra + '>' + text(words) + '</text>';
  const line = (x1, y1, x2, y2, cls = "a2-rule") =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + cls + '"/>';
  const dot = (x, y, radius, cls) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + radius + '" class="' + cls + '"/>';
  const steps = (key, cards) =>
    '<div class="a2-scene" data-a2-scene="' + key + '"><figure class="a2-sticky"><div data-a2-chart="' + key +
    '"></div></figure><div class="a2-steps">' + cards.map((copy, i) =>
    '<div class="a2-step" data-frame="' + i + '">' + copy + '</div>').join("") + '</div></div>';
  root.innerHTML = `
    <div class="a2-reading a2-section-start" id="topic-distribution">
      <h3>Where did the jokes cluster?</h3>
      <p>We chose those 15 captions to illustrate three ideas. What patterns turn up in all 7,580 entries?</p>
    </div>
    ${steps("topics", [
      '<p>For this question we went back to the TF–IDF word weights. We used <strong>non-negative matrix factorization</strong> (NMF) to find words that recur together, like “living room” and “garage.” That gave us eight groups covering 7,513 captions. The model left 67 entries unassigned.</p><p>Choose a group to read an entry. <a href="#topic-method">How we found the topics</a></p>',
      '<p>The groups pick up wording as well as ideas. “Bringing work home” and “working from home” landed in separate groups. The largest group is a mix of jokes linked by everyday words like “just” and “love.”</p>',
      '<p>Readers rated captions unfunny, somewhat funny or funny. We call the top tenth by average rating <strong>audience favorites</strong>.</p><p>Of the 7,513 entries in these bars, <strong>755 were favorites</strong>. Look for the blue part of each bar.</p>',
      '<p>Take the group that turns the living room into a garage. Of its <strong>1,257 entries</strong>, <strong>184</strong> made the top tenth. That’s about one in seven.</p>'
    ])}
    <div class="a2-reading" id="theme-odds">
      <h3>Did the biggest group do best?</h3>
      <p>The biggest group produced 226 favorites. The garage group produced 184. But the bigger group also had 513 more chances. What happens if we account for that?</p>
      <figure class="odds">
        <figcaption class="a2-kicker">Contest 776 · Two themes</figcaption>
        <div class="a2-buttons" role="group" aria-label="Compare themes by">
          <button aria-pressed="true" data-odds="count">Number of favorites</button>
          <button aria-pressed="false" data-odds="rate">Share of entries in the top 10%</button>
        </div>
        <div aria-live="polite" id="odds-lines"></div>
      </figure>
      <p>Divide by the number of entries in each theme and the order flips. Entries in the garage group made the top tenth more often, <strong>14.6% to 12.8%</strong>.</p>
      <p>So what if you keep the idea and change the way you tell it?</p>
    </div>
    <div class="a2-reading"><p>Let’s leave the living room for a baseball game. In this next cartoon, three people came up with the same pun. Did readers like all three versions equally?</p></div>
    <section class="a2-park a2-wide" id="wrong-park">
      <header><p class="a2-kicker">Contest 625</p><h3>Wrong park</h3>
      <p>Three entrants made the same pun on Fenway Park and <i>Jurassic Park</i>. Where did they land among 5,681 captions?</p></header>
      <figure class="a2-cartoon"><img src="assets/images/park.jpg" loading="lazy" alt="A caveman with a wooden club steps up to home plate. A catcher looks up at him."><figcaption>The New Yorker Cartoon Caption Contest</figcaption></figure>
      <div class="a2-park-cards">
        ${park.markers.map((row, i) => '<button type="button" data-park="' + i + '" aria-pressed="false"><span>“' + text(row.caption) + '”</span><strong>' + window.Story.motion.ballIcon + 'Reveal place</strong></button>').join("")}
      </div>
      <div data-a2-chart="park"></div>
      <p class="a2-park-caption" aria-live="polite">Three versions of one joke. All three made the top 30.</p>
    </section>`;

  const room = topics[776];
  const pair = [room[0], room.find(row => row.id === 4)];
  const odds = root.querySelector('#odds-lines');
  odds.innerHTML = pair.map(({label: name}, i) =>
    `<div class="odds-row"><div>${name} <b></b></div><i></i><small>${pair[i].favorites} favorites out of ${pair[i].entries.toLocaleString('en-US')} entries</small></div>`).join('');
  function showOdds(mode) {
    const rates = mode === 'rate';
    const values = pair.map(row => rates ? 100 * row.favorites / row.entries : row.favorites);
    [...odds.children].forEach((row, i) => {
      row.querySelector('b').textContent = rates ? percent(values[i]) : values[i];
      row.querySelector('i').style.width = 100 * values[i] / Math.max(...values) + '%';
    });
    root.querySelectorAll('[data-odds]').forEach(b => b.setAttribute('aria-pressed', b.dataset.odds === mode));
  }
  root.querySelectorAll('[data-odds]').forEach(b => b.onclick = () => showOdds(b.dataset.odds));
  showOdds('count');

  const chart = (name) => root.querySelector('[data-a2-chart="' + name + '"]');
  const header = (tag, title) => '<div class="a2-chart-head"><p class="a2-kicker">' + tag +
    '</p><h4>' + title + '</h4></div>';
  const parkShown = new Set();
  // The line starts with all 5,681 places. After the first landing it zooms in to the top 30.
  const ZOOM = 30;
  let parkLimit = park.n;
  const parkX = place => 41 + (place - 1) * 525 / (parkLimit - 1);
  // Screen position of one caption on the line as it is drawn right now.
  function parkSpot(index) {
    const box = chart("park").querySelector("svg").getBoundingClientRect();
    const scale = box.width / 607;
    return {x: box.left + parkX(park.markers[index].place) * scale, y: box.top + 49 * scale, r: 6 * scale,
      length: 525 * scale, right: box.left + 566 * scale};
  }
  function drawPark() {
    const zoomed = parkLimit === ZOOM;
    let marks = line(41, 49, 566, 49);
    if (zoomed) {
      for (let place = 1; place <= ZOOM; place++) {
        marks += line(parkX(place), 49, parkX(place), place === 1 || place % 10 === 0 ? 57 : 53);
      }
      marks += [1, 10, 20, 30].map(place => label(parkX(place), 75, place === 1 ? "1st" : place + "th", 'text-anchor="middle"')).join("");
    } else {
      marks += label(41, 75, "1st", 'text-anchor="middle"') +
        label(566, 75, Math.round(parkLimit).toLocaleString("en-US") + (parkLimit === park.n ? "st" : ""), 'text-anchor="end"');
    }
    for (const index of parkShown) {
      const row = park.markers[index];
      marks += dot(parkX(row.place), 49, 6, "a2-blue") +
        label(parkX(row.place), 29, row.label, 'text-anchor="middle" class="a2-plot-bold"');
    }
    marks += label(303, 99, zoomed ? "Zoomed in: the top 30 of 5,681 captions" : parkLimit === park.n ? "All 5,681 captions, ranked by readers" : "Zooming in…", 'text-anchor="middle"');
    chart("park").innerHTML = graphic("Leaderboard. " + (zoomed ? "Zoomed into the top 30 of 5,681 entries. " : "All 5,681 entries. ") +
      [...parkShown].map(i => park.markers[i].label).join(", "), 607, 104, marks);
  }
  function zoomPark() {
    if (parkLimit !== park.n) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      parkLimit = ZOOM;
      drawPark();
      return;
    }
    const start = performance.now() + 650, duration = 1100;
    parkLimit = park.n - 1e-6;
    (function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = t * t * (3 - 2 * t);
      parkLimit = t === 1 ? ZOOM : park.n * (ZOOM / park.n) ** eased;
      if (t) drawPark();
      if (t < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  const topicChart = chart('topics');
  const number = n => n.toLocaleString('en-US');
  topicChart.innerHTML = header('Living room · Contest 776', 'Eight groups of captions') +
    '<div class="topic-key"><span>Choose a group</span><span><b>Favorites</b><i> of </i>Entries</span></div>' +
    room.map((row,i) => `
      <button type="button" class="topic-row" data-topic="${row.id}" aria-pressed="false">
        <span>${text(row.label)}</span>
        <span class="topic-total"><b>${number(row.favorites)}</b><i> of </i>${number(row.entries)}</span>
        <span class="topic-track" style="width:${100*row.entries/room[0].entries}%;--delay:${i*45}ms">
          <span style="width:${100*row.favorites/row.entries}%"></span>
        </span>
      </button>`).join('') +
    '<blockquote class="topic-example" aria-live="polite"></blockquote>';
  const rows = [...topicChart.querySelectorAll('.topic-row')];
  function selectTopic(id) {
    rows.forEach(row => row.setAttribute('aria-pressed', Number(row.dataset.topic) === id));
    topicChart.querySelector('.topic-example').textContent = '“' + room.find(row => row.id === id).quote + '”';
  }
  rows.forEach(row => row.addEventListener('click', () => selectTopic(Number(row.dataset.topic))));
  selectTopic(0);
  function drawTopics(frame) {
    topicChart.classList.toggle('show-favorites', frame >= 2);
    if (frame === 3) selectTopic(4);
  }

  drawPark();
  window.Story.motion.setupPark(root.querySelector(".a2-cartoon img"));
  const scenes = [...root.querySelectorAll("[data-a2-scene]")];
  function drawVisibleFrames() {
    for (const scene of scenes) {

      const stacked = getComputedStyle(scene).display === 'block';
      const trigger = stacked ? Math.max(innerHeight * .7, Math.min(innerHeight * .88,
        scene.querySelector('figure').offsetHeight + 110)) : innerHeight * .7;
      const active = [...scene.querySelectorAll(".a2-step")].filter(step =>
        step.getBoundingClientRect().top <= trigger).at(-1);
      const frame = active ? Number(active.dataset.frame) : 0;
      if (scene.dataset.current !== String(frame)) {
        drawTopics(frame);
        scene.dataset.current = frame;
      }
    }
  }
  let pending = false;
  function scheduleFrames() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(() => {
      pending = false;
      drawVisibleFrames();
    });
  }
  drawVisibleFrames();
  const topicObserver = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      chart("topics").classList.add("a2-in-view");
      topicObserver.disconnect();
    }
  }, {threshold: .3});
  topicObserver.observe(chart("topics"));
  window.addEventListener("scroll", scheduleFrames, { passive: true });
  window.addEventListener("resize", scheduleFrames);

  root.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-park")) {
      const index = Number(button.dataset.park);
      if (button.dataset.flying) return;
      button.dataset.flying = "yes";
      button.setAttribute("aria-pressed", "true");
      // The ball from the cartoon lands on this caption's place, then the dot appears.
      window.Story.motion.hit(() => parkSpot(index), () => {
        delete button.dataset.flying;
        parkShown.add(index);
        // Keep the ball on the card, so a reader can watch the hit again.
        button.querySelector("strong").innerHTML = window.Story.motion.ballIcon + park.markers[index].label + '<small>Hit it again</small>';
        drawPark();
        zoomPark();
        // The takeaway waits until all three places are out.
        if (parkShown.size === park.markers.length) root.querySelector(".a2-park-caption").classList.add("shown");
      });
    }
  });
})();
