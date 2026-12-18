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
      <header><p class="a2-kicker">Contest 625</p><h3>Three people walk into a ballpark</h3>
      <p>They see a caveman at home plate. They all think of <i>Jurassic Park</i>. They all think of Fenway Park. And then they have to decide exactly what the catcher says. Pick each line to reveal its place among ${park.n.toLocaleString('en-US')} entries.</p></header>
      <figure class="a2-cartoon"><img src="assets/images/park.jpg" loading="lazy" alt="A caveman with a wooden club steps up to home plate. A catcher looks up at him."><figcaption>The New Yorker Cartoon Caption Contest</figcaption></figure>
      <div class="a2-park-cards">
        ${park.markers.map((row, i) => '<button type="button" data-park="' + i + '" aria-pressed="false"><span>“' + text(row.caption) + '”</span><strong>' + window.Story.motion.ballIcon + 'Reveal place</strong></button>').join("")}
      </div>
      <div data-a2-chart="park"></div>
      <p class="a2-park-caption" aria-live="polite"></p>
    </section>
    <div class="a2-reading">
      <p>The line that starts with “No, sir” came first in the reader ratings. “You again??” tied for 1,831st. There’s a lot of room inside a single pun.</p>
      ${window.Story.tip(2)}
      <p>Suppose you keep your first idea. Is it worth hunting for a way to say it that nobody else thought of?</p>
    </div>`;

  const chart = (name) => root.querySelector('[data-a2-chart="' + name + '"]');
  const parkShown = new Set();
  const ordinal = place => place.toLocaleString("en-US") +
    (place % 100 >= 11 && place % 100 <= 13 ? "th" : {1: "st", 2: "nd", 3: "rd"}[place % 10] || "th");
  // Places run from 1st to 5,681st on a log scale, so the top places don't pile up on one end.
  const parkX = place => 41 + 525 * Math.log(place) / Math.log(park.n);
  const parkTicks = [1, 10, 100, 1000, park.n];
  // Screen position of one caption on the line as it is drawn right now.
  function parkSpot(index) {
    const box = chart("park").querySelector("svg").getBoundingClientRect();
    const scale = box.width / 607;
    return {x: box.left + parkX(park.markers[index].place) * scale, y: box.top + 49 * scale, r: 6 * scale,
      length: 525 * scale, right: box.left + 566 * scale};
  }
  function drawPark() {
    let marks = line(41, 49, 566, 49);
    parkTicks.forEach((place, i) => {
      marks += line(parkX(place), 49, parkX(place), 56) +
        label(parkX(place), 75, ordinal(place), 'text-anchor="' + (i === parkTicks.length - 1 ? "end" : "middle") + '"');
    });
    for (const index of parkShown) {
      const row = park.markers[index];
      marks += dot(parkX(row.place), 49, 6, "a2-blue") +
        label(parkX(row.place), 29, row.label, 'text-anchor="middle" class="a2-plot-bold"');
    }
    marks += label(303, 99, "All " + park.n.toLocaleString("en-US") + " captions, ranked by readers · log scale", 'text-anchor="middle"');
    chart("park").innerHTML = graphic("Leaderboard of all " + park.n.toLocaleString("en-US") + " entries on a log scale. " +
      [...parkShown].map(i => park.markers[i].label).join(", "), 607, 104, marks);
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
        // The takeaway waits until all three places are out.
        if (parkShown.size === park.markers.length) {
          const caption = root.querySelector(".a2-park-caption");
          const ranked = [...park.markers].sort((a, b) => a.place - b.place);
          caption.textContent = `The same pun placed ${ranked[0].label}, ${ranked[1].label} and ${ranked[2].label} out of ${park.n.toLocaleString("en-US")} entries.`;
          caption.classList.add("shown");
        }
      });
    }
  });
})();
