/* Act I continues at the ballpark. The topic chart changes as readers scroll. */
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
  const rect = (x, y, w, h, cls) =>
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="' + cls + '"/>';
  const steps = (key, cards) =>
    '<div class="a2-scene" data-a2-scene="' + key + '"><figure class="a2-sticky"><div data-a2-chart="' + key +
    '"></div></figure><div class="a2-steps">' + cards.map((copy, i) =>
    '<div class="a2-step" data-frame="' + i + '">' + copy + '</div>').join("") + '</div></div>';
  root.innerHTML = `
    <div class="a2-reading">
      <p>Maybe a mechanic in a living room practically begs for a joke about working from home. What if we trade the sofa for a baseball diamond?</p>
    </div>
    <section class="a2-park a2-wide" id="wrong-park">
      <header><p class="a2-kicker">Contest 625</p><h3>Wrong park</h3>
      <p>Three entrants made the same pun on Fenway Park and <i>Jurassic Park</i>. Where did they land among 5,681 captions?</p></header>
      <figure class="a2-cartoon"><img src="assets/images/park.jpg" loading="lazy" alt="A caveman with a wooden club steps up to home plate. A catcher looks up at him."><figcaption>The New Yorker Cartoon Caption Contest</figcaption></figure>
      <div class="a2-park-cards">
        ${park.markers.map((row, i) => '<button type="button" data-park="' + i + '" aria-pressed="false"><span>“' + text(row.caption) + '”</span><strong>' + window.Story.motion.ballIcon + 'Reveal place</strong></button>').join("")}
      </div>
      <div data-a2-chart="park"></div>
      <p class="a2-park-caption" aria-live="polite">Three versions of one joke. All three made the top 30.</p>
    </section>
    <div class="a2-reading a2-section-start" id="topic-distribution">
      <h3>Where did the jokes cluster?</h3>
      <p>We’ve seen three takes on <i>Jurassic Park</i> and nearly a thousand mentions of <i>working from home</i>. Which drawing had more entries clustered around a single topic?</p>
    </div>
    ${steps("topics", [
      '<p>For each drawing, we grouped captions into <strong>eight topics</strong> based on recurring words. The topics run from the biggest to the smallest for each drawing.</p><p><a href="#topic-method">How we found the topics</a></p>',
      '<p>Readers rated each caption unfunny, somewhat funny or funny. We call the top tenth by average rating in each contest <b>audience favorites</b>.</p><p>At the ballpark, the biggest topic had <strong>56% of entries and 64% of favorites</strong>. The living room’s biggest topic had 24% of entries and 30% of favorites.</p>',
      '<p>The living room’s third topic grew from <strong>17% of entries</strong> to <strong>24% of favorites</strong>. These writers had turned the living room itself into a garage.</p>'
    ])}
    <div class="a2-reading">
      <p>Across <strong>${data.profiles.svd.count} cartoons</strong>, the largest theme accounted for about <strong>40% of entries</strong> and <strong>41% of favorites</strong> on average.</p>
    </div>
    <div class="a2-reading" id="theme-odds">
      <h3>Does the crowd’s idea win?</h3>
      <p>In the living room, the biggest theme was home car repair. It produced more favorites than the garage jokes. But it also had more tries.</p>
      <figure class="odds">
        <figcaption class="a2-kicker">Contest 776 · Two themes</figcaption>
        <div class="a2-buttons" role="group" aria-label="Compare themes by">
          <button aria-pressed="true" data-odds="count">Number of favorites</button>
          <button aria-pressed="false" data-odds="rate">Share of entries in the top 10%</button>
        </div>
        <div aria-live="polite" id="odds-lines"></div>
      </figure>
      <p>Divide by the number of entries in each theme and the order flips. The garage jokes made the top tenth more often, <strong>14.6% to 12.8%</strong>.</p>
      <p>Across contests, we found little evidence that picking the biggest theme gave an individual caption an edge.</p>
      <p>So what if you keep the idea and change the way you tell it?</p>
    </div>`;

  const pair = [topics[776][0], topics[776][2]];
  const odds = root.querySelector('#odds-lines');
  odds.innerHTML = ['Home car repair', 'Living room as garage'].map((name, i) =>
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

  let lastTopicFrame = 0;
  function drawTopics(frame) {
    const grow = frame > 0 && lastTopicFrame === 0;
    lastTopicFrame = frame;
    const plots = [776, 625].map((id) => {
      const rows = topics[id];
      const sum = (key) => rows.reduce((total, row) => total + row[key], 0);
      const count = sum("entries"), favorites = sum("favorites");
      const y = (percent) => 146 - percent * 1.85;
      let content = [0, 20, 40, 60].map(value =>
        line(35, y(value), 270, y(value), "a2-grid") + label(29, y(value) + 4, value + "%", 'text-anchor="end"')).join("");
      content += rows.map((row, i) => {
        const entryShare = 100 * row.entries / count, favoriteShare = 100 * row.favorites / favorites;
        const x = 40 + i * 28;
        const fade = frame === 2 && id === 776 && i !== 2 ? " a2-faded" : "";
        const tip = '<title>Topic ' + (i + 1) + '. ' + percent(entryShare) + ' of entries, ' + percent(favoriteShare) + ' of favorites.</title>';
        return '<g>' + tip + rect(x, y(entryShare), 8, 146 - y(entryShare), "a2-topic-entry" + fade) +
          (frame ? rect(x + 9, y(favoriteShare), 8, 146 - y(favoriteShare), "a2-blue" + fade + (grow ? " a2-grow" : "")) : "") +
          label(x + 8, 167, i + 1, 'text-anchor="middle"') + '</g>';
      }).join("");
      return '<div><div class="a2-topic-label"><img src="assets/images/' +
        (id === 776 ? 'room.jpg' : 'park.jpg') + '" alt="" loading="lazy"><p class="a2-kicker">' +
        (id === 776 ? "Living room" : "Ballpark") + '</p></div>' +
        graphic("Topic distribution for contest " + id, 278, 173, content) + '</div>';
    });
    chart("topics").innerHTML = header("Eight topics per drawing", "Where the captions went") +
      '<div class="a2-topic-plots">' + plots.join("") + '</div>' +
      '<div class="a2-legend"><span><i class="a2-chip a2-chip-outline"></i> All assigned entries</span>' +
      (frame ? '<span><i class="a2-chip"></i> Audience favorites</span>' : '') + '</div>';
  }

  drawPark();
  window.Story.motion.setupPark(root.querySelector(".a2-cartoon img"));
  const scenes = [...root.querySelectorAll("[data-a2-scene]")];
  function drawVisibleFrames() {
    for (const scene of scenes) {

      const active = [...scene.querySelectorAll(".a2-step")].filter(step =>
        step.getBoundingClientRect().top <= window.innerHeight * .7).at(-1);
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
