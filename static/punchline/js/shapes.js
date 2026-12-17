// Act II. All curves, intervals, quotes and ratings come from the pinned analysis.
(() => {
  const {data, escape: safe, $, all} = window.Story;
  const {profiles, cases, peaks, fits, freezer} = data;
  const {svd, minilm} = profiles;
  const count = n => n.toLocaleString('en-US');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const captions = [
    [803, 'The sales pitch', 'A salesman gestures to a toy car as a man in a suit looks on.',
      'The car is already the wrong size. A familiar sales pitch about fuel economy might be all the reader needs. To get the mosquito joke, you first have to imagine driving the thing.'],
    [558, 'One more bedtime story', 'A grown-up in a crib holds a communication device.',
      'The Twitter line picks up the gadget. The bedtime story gives us a reason for the crib, too. Maybe the surprise works best when we can see how the pieces fit.'],
    [776, 'Back in the living room', 'Two women chat on the sofa while a mechanic works on a car.',
      'Bringing work home, running a tea room, sharing an office. Each gives the mechanic a reason to be here. Across all ten groups, average ratings stay within two percentile points.'],
    [570, 'An audience of pigeons', 'A reader looks up from his book at a person covered in birds on the same bench.',
      'A statue comes to mind at a glance. The mating call gives the birds a backstory. That line was a hit, though the fitted curve barely turns up at the end.'],
    [606, 'Going my way?', 'A hitchhiker on a cloud sticks out a thumb as a plane passes.',
      '“Grounded” puts a family punishment and an airline problem into one word. This is the only rising curve, based on just 129 captions. A different sample could easily change its shape.']
  ];
  const examples = captions.map(([id, title, alt, reading]) => {
    const fit = fits.find(line => line.id === id);
    return {...fit, title, alt, reading, ...cases[id], family: fits.filter(line => line.shape === fit.shape)};
  });
  const median = peaks.positions.slice().sort((a,b) => a-b)[Math.floor(peaks.positions.length / 2)];
  const pick = (key, names) => `<div class="switch" role="group" aria-label="${key === 'metric' ? 'Rating measure' : 'Originality measure'}">${Object.entries(names).map(([value,label],i) =>
    `<button data-${key}="${value}" aria-pressed="${!i}">${label}</button>`).join('')}</div>`;
  const band = 'Shading shows a 95% interval for each group, resampling whole contests.';
  $('#act2').innerHTML = `
    <div class="story-column" id="do-familiar-captions-usually-do-better">
      <h3>What about a little twist?</h3>
      <p>Let’s bring back the groups in between. We scored <strong>${count(svd.entries)} captions</strong> across ${svd.count} contests, sorting each cartoon’s entries into ten groups just as we did for the living room.</p>
      <p>We ranked the ratings inside each contest. A caption at the 75th percentile did better than about three in four. Then we averaged each group’s ratings, giving every cartoon equal weight.</p>
    </div>
    <figure id="originality-bars" class="profile">
      ${pick('metric', {mean:'Average rating', hit_rate:'Share in the top 10%'})}
      <div id="primary-chart" aria-live="polite"></div>
      <figcaption>${band} <a href="#method-compare">How we compared contests</a></figcaption>
    </figure>
    <div class="story-column">
      <p>The third group edges out the first by <strong>less than one percentile point</strong>. Then the average falls more than five points by the time we reach the most original captions. Stand out if you like, but try not to wander off.</p>
      <p>So should you take a familiar line and give it a twist? Annoyingly, that depends on the drawing.</p>
    </div>
    <section class="explorer" id="cartoon-shapes">
      <div class="story-column">
        <h3>One average, five shapes</h3>
        <p>We were hoping for one winning recipe. We drew a curve for each cartoon and got five. In ${examples[0].family.length} contests, ratings tended to fall as captions grew more original. In another ${svd.inverted}, they rose first. And in just one, they climbed all the way through the range we studied.</p>
      </div>
      <div class="shape-note">Choose a shape to see the cartoon and read three real entries.</div>
      <div class="shape-selector" role="group" aria-label="Explore a fitted curve"></div>
      <p class="shape-key">Read from familiar to original, with higher ratings at the top. Each thin line is one contest. The bold line is the group average. All five panels show fitted ratings over the middle 80% of originality on the same scale.</p>
      <div id="case-study" aria-live="polite"></div>
      <details class="story-column"><summary>How reliable are the shapes?</summary>
        <p>These are descriptions of fitted curves. A small bend can change a label. When we split the entries at random and repeated the analysis, the two halves agreed on the shape about 58% of the time.</p>
        <p>The captions illustrate possible readings. The ratings can’t tell us what voters were thinking. <a href="#method-compare">How we fitted the curves</a></p>
      </details>
    </section>
    <div class="story-column" id="sweet-spot">
      <h3>How much of a twist?</h3>
      <p>Take just the ${svd.inverted} cartoons whose ratings rose and then fell. Where did each curve reach its high point?</p>
      <figure class="peak-plot">
        <div class="figure-label">One dot per cartoon</div>
        <div id="peak-chart"></div>
        <figcaption>Fitted peak, by originality percentile. Half of the peaks fell between roughly the 23rd and 38th percentiles.</figcaption>
      </figure>
      <p>The typical peak came about a third of the way along. And the climb was tiny. From the 10th percentile of originality to the peak, the median gain was <strong>${peaks.rise.toFixed(2)} rating percentile points</strong>. From there to the 90th, the median drop was <strong>${peaks.fall.toFixed(2)} points</strong>. We wouldn’t rewrite a good joke for half a point.</p>
    </div>
    <div class="story-column" id="embedding-endnote">
      <h3>Does the sweet spot hold up?</h3>
      <p>Our first measure looks for patterns in shared words. We tried a second one, MiniLM, that compares whole sentences and can spot a rewrite even when the words change.</p>
      <p>Switch between the two. Watch the first three dots.</p>
    </div>
    <figure class="profile" id="method-check">
      ${pick('method',{svd:'Shared words',minilm:'Sentence embeddings'})}
      <div id="check-chart" aria-live="polite"></div>
      <figcaption>Same rating scale and contest weighting. The methods can score slightly different sets of entries. ${band}</figcaption>
    </figure>
    <div class="story-column">
      <p>With sentence embeddings, the early rise disappears from the average. Just <strong>${peaks.both} of the ${svd.inverted}</strong> cartoons with an upside-down U keep that shape. So don’t build your strategy around a sweet spot. The drop at the far end is the safer tip, because both measures put the most original group last on average.</p>
      <details><summary>Why did the freezer joke move?</summary>
        <blockquote>“${safe(data.lift_freezer[1].caption)}”</blockquote>
        <p>When we compressed the word patterns, “little” carried a lot of weight. Our closest match was “${safe(freezer.svd.match)}” That put the freezer line near the ${freezer.svd.rank}th percentile of originality.</p>
        <p>MiniLM’s closest match was “${safe(freezer.minilm.match)}” The freezer line moved to the ${freezer.minilm.rank}th percentile. We don’t have human judgments of originality to settle which score is closer to yours.</p>
      </details>
      <p>That leaves one question. If two people wrote almost the same line, did they get the same laugh?</p>
      <a class="return-link" href="#two-words-worth-hearing">Back to the sofa ↓</a>
    </div>`;

  const svg = (w, h, name, body) =>
    `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${safe(name)}">${body}</svg>`;
  const label = (x,y,value,anchor='middle',cls='') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${value}</text>`;
  const point = (x,y,r,cls='') => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
  const path = (points,cls='trend') =>
    `<path class="${cls}" d="M${points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' L')}"/>`;
  function axes(w, h, ticks, y) {
    return ticks.map(n => path([[32,y(n)],[w-18,y(n)]], 'rule') + label(26,y(n)+4,n,'end')).join('') +
      label(32,h-4,'Familiar','start') + label(w-18,h-4,'Original','end');
  }

  let metric = 'mean', method = 'svd';
  function profile(el, key, measure, comparison) {
    const model = profiles[key], values = model[measure];
    const hit = measure === 'hit_rate';
    const ticks = comparison ? [40,45,50,55,60] : hit ? [7,8,9,10,11,12] : [45,47,49,51,53];
    const w = Math.max(310,Math.round(el.clientWidth)), h = Math.min(310,w*.49+55);
    const x = i => 45+i*(w-75)/9;
    const y = v => h-47-(v-ticks[0])/(ticks.at(-1)-ticks[0])*(h-74);
    const fmt = v => v.toFixed(hit ? 1 : 2)+(hit?'%':'');
    const pts = key => values.map((d,i)=>[x(i),y(d[key])]);
    const title = hit ? 'Share of entries in the top tenth (%)' : 'Average rating percentile';
    const marks = axes(w,h,ticks,y) + path([...pts('low'),...pts('high').reverse()],'band') +
      path(pts('estimate')) + values.map(({estimate:v,low,high},i) => {
        const callout = [0,2,9].includes(i);
        return `<g><title>Group ${i+1} · ${fmt(v)} (${fmt(low)}–${fmt(high)})</title>` +
          point(x(i),y(v),callout?4.8:3.3) + label(x(i),h-29,i+1) +
          (callout ? label(x(i), y(v)-13, fmt(v),'middle','direct') : '') + '</g>';
      }).join('');
    const note = comparison ? `${key === 'svd'?'TF–IDF + SVD':'MiniLM'} · ${count(model.entries)} captions. In ${model.inverted} of ${model.count} contests, fitted ratings rise and then fall.` :
      hit ? `The top tenth includes ${fmt(values[0].estimate)} of the most familiar group and ${fmt(values[9].estimate)} of the most original.` :
      'Group 3 has the highest average. Group 10 has the lowest.';
    el.innerHTML = `<div class="figure-label">${title}</div>` +
      svg(w,h,title+' by group from familiar to original. '+values.map(v=>fmt(v.estimate)).join(', '),marks) +
      `<p class="chart-note">${note}</p>`;
    el.classList.toggle('alternate', key==='minilm');
  }

  // One common scale for all 376 curves. Keep even the two very small contests in view.
  function smallMultiple(example) {
    const {family} = example;
    const coords = values => values.map((v,i)=>[5+i*10,53-(v-50)*3]);
    const mean = example.values.map((_,i)=>family.reduce((sum,line)=>sum+line.values[i],0)/family.length);
    return `<svg viewBox="0 0 170 106" aria-hidden="true">
      ${path([[4,53],[166,53]],'rule')}
      ${family.map(f=>path(coords(f.values),'strand')).join('')}
      ${path(coords(mean))}</svg>`;
  }
  $('.shape-selector').innerHTML = examples.map(({shape,family,id},i) =>
    `<button data-shape="${id}" aria-controls="case-study"><span>${shape}</span>${smallMultiple(examples[i])}
      <strong>${family.length}</strong> ${family.length===1?'contest':'contests'}</button>`).join('');

  function showCase(id) {
    const row = examples.find(d=>d.id===id);
    all('[data-shape]').forEach(b=>b.setAttribute('aria-pressed', Number(b.dataset.shape)===id));
    const y = v => 95-(v-50)*5;
    const plot = axes(360,207,[35,40,45,50,55,60,65],y) +
      path(row.values.map((v,i)=>[63+248*i/16,y(v)])) +
      row.observed.map((v,i)=>`<g><title>Group ${i+1} · ${v.toFixed(1)}</title>${point(47.5+i*31,y(v),4.3,'observed')}</g>`).join('');
    $('#case-study').innerHTML = `
      <div class="case-picture">
        <img src="assets/images/${id===776?'room':id}.jpg" loading="lazy" alt="${safe(row.alt)}">
        <div class="figure-label">Average rating percentile</div>
        ${svg(360,207, row.shape+' fit. Group averages from familiar to original: '+row.observed.map(v=>v.toFixed(1)).join(', '),plot)}
        <div class="case-key"><span>● Group average</span><span>━ Fitted curve</span></div>
      </div>
      <div class="case-text">
        <div class="figure-label">No. ${id} · ${row.shape} · ${count(row.n)} captions</div>
        <h4>${row.title}</h4>
        ${row.lines.map(line=>`<blockquote>“${safe(line.caption)}”
          <small>Group ${line.decile} of 10 · Rating percentile ${line.rating_percentile.toFixed(1)}</small></blockquote>`).join('')}
        <p>${row.reading}</p>
      </div>`;
  }
  showCase(803);
  all('[data-shape]').forEach(b=>b.onclick=()=>showCase(Number(b.dataset.shape)));

  // Bin peaks into five-percentile intervals. Each dot is one fitted maximum.
  function peakPlot() {
    const bins = Array(20).fill(0);
    peaks.positions.forEach(v=>bins[Math.floor(v/5)]++);
    const w = Math.max(300,Math.round($('#peak-chart').clientWidth));
    const x = n=>17+(w-34)*n/100;
    const radius = Math.min(4.5,(w-34)/85), step = radius*2+.9;
    const h = 68 + Math.ceil(Math.max(...bins)/2)*step;
    const dots = bins.map((n,i)=>Array.from({length:n},(_,j)=>
      point(x(i*5+2.5)+(j%2-.5)*step,h-32-Math.floor(j/2)*step,radius)).join('')).join('');
    const axis = [0,20,40,60,80,100].map(t=>label(x(t),h-4,t)).join('');
    $('#peak-chart').innerHTML = svg(w,h,`Fitted peaks in ${peaks.positions.length} contests. Median ${median.toFixed(1)}. Counts in five-point bins: ${bins.join(', ')}`,
      dots+path([[x(median),25],[x(median),h-20]],'median')+label(x(median),16,'Median '+median.toFixed(1),'middle','direct')+axis);
  }

  function render() {
    profile($('#primary-chart'),'svd',metric,false);
    profile($('#check-chart'),method,'mean',true);
    peakPlot();
  }
  all('[data-metric],[data-method]').forEach(button=>button.onclick=()=>{
    const kind = button.dataset.metric ? 'metric' : 'method';
    if (kind==='metric') metric=button.dataset.metric;
    else method=button.dataset.method;
    all(`[data-${kind}]`).forEach(b=>b.setAttribute('aria-pressed',b===button));
    render();
  });
  render();
  let width = innerWidth;
  addEventListener('resize',()=>{
    if (innerWidth !== width) { width=innerWidth; render(); }
  });

  // Let the individual fits gather, then separate into families as they enter view.
  const selector = $('.shape-selector');
  const reveal = new IntersectionObserver(entries=>{
    if (!entries.some(entry=>entry.isIntersecting)) return;
    reveal.disconnect();
    if (reduced.matches || innerWidth < 720 || !selector.animate) return;
    const middle = selector.getBoundingClientRect();
    all('[data-shape] svg').forEach(el=>{
      const box = el.getBoundingClientRect();
      const offset = middle.left + middle.width/2 - box.left - box.width/2;
      el.animate([{transform:`translateX(${offset}px)`},{transform:'translateX(0)'}],
        {duration:1050,easing:'cubic-bezier(.65,0,.2,1)'});
    });
  },{threshold:.45});
  reveal.observe(selector);
})();

