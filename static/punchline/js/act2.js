/* Act I closes with three versions of the same joke at the ballpark. */
(() => {
  const {data, escape: text} = window.Story;
  const root = document.getElementById("ideas");

  const { park } = data;
  const graphic = (name, width, height, content) =>
    '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + text(name) + '">' + content + '</svg>';
  const label = (x, y, words, extra = "") =>
    '<text x="' + x + '" y="' + y + '" ' + extra + '>' + text(words) + '</text>';
  const line = (x1, y1, x2, y2, cls = "a2-rule") =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + cls + '"/>';
  const dot = (x, y, radius, cls) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + radius + '" class="' + cls + '"/>';
  root.innerHTML = `
    <section class="a2-park a2-wide" id="wrong-park">
      <header><p class="a2-kicker">Contest 625</p><h3>Which <i>Jurassic Park</i> joke ranked first?</h3>
      <p>A caveman steps up to the plate. Three entrants made the same pun on Fenway Park and <i>Jurassic Park</i>. Can you put the three captions in order? Choose each one to reveal its place among ${park.n.toLocaleString('en-US')} entries.</p></header>
      <figure class="a2-cartoon"><img src="assets/images/park.jpg" loading="lazy" alt="A caveman with a wooden club steps up to home plate. A catcher looks up at him."><figcaption>The New Yorker Cartoon Caption Contest</figcaption></figure>
      <div class="a2-park-cards">
        ${park.markers.map((row, i) => '<button type="button" data-park="' + i + '" aria-pressed="false"><span>“' + text(row.caption) + '”</span><strong>' + window.Story.motion.ballIcon + 'Reveal place</strong></button>').join("")}
      </div>
      <div data-a2-chart="park"></div>
      <p class="a2-park-caption" aria-live="polite"></p>
    </section>
    <div class="a2-reading">
      <p>If three captions can share a punchline and place so differently, what makes one version funnier?</p>
    </div>`;

  const chart = (name) => root.querySelector('[data-a2-chart="' + name + '"]');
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

  drawPark();
  window.Story.motion.setupPark(root.querySelector(".a2-cartoon img"));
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
        if (parkShown.size === park.markers.length) {
          const caption = root.querySelector(".a2-park-caption");
          const [first, second, third] = park.markers.map(row => row.label);
          caption.textContent = `The three versions ranked ${first}, ${second} and ${third}. All three made the top ${ZOOM}.`;
          caption.classList.add("shown");
        }
      });
    }
  });
})();
