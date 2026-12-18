// Act II. All curves, intervals, quotes and ratings come from the pinned analysis.
(() => {
  const {data, escape: safe, $, all} = window.Story;
  const {profiles, cases, peaks, fits, freezer} = data;
  const {svd} = profiles;
  const count = n => n.toLocaleString('en-US');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Each case carries one possible explanation: a short name, the reading, and what it can't tell us.
  const source = (id, words) => `<a href="#psych-${id}">${words}</a>`;
  const captions = [
    [803, 'The sales pitch', 'A salesman gestures to a toy car as a man in a suit looks on.',
      ['Easy to get, easy to laugh', `A salesman, a pitch, a toy car. The drawing has already set up the joke, so “It’s very fuel efficient” lands at once. For the mosquitoes, you first have to imagine driving the thing. Psychologists call that ease <b>processing fluency</b> (${source('topolinski', 'Topolinski, 2014')}).`,
        'Testing processing fluency directly would require measuring how easily readers understood each joke.']],
    [558, 'One more bedtime story', 'A grown-up in a crib holds a communication device.',
      ['First it’s odd, then it clicks', `Why is a grown-up in a crib? The Twitter line explains only the gadget. The bedtime story explains the crib, too. The college line leaves you to work out the link. Humor researchers call this <b>incongruity and resolution</b> (${source('shultz', 'Shultz, 1972')}).`,
        'With MiniLM embeddings, the same cartoon’s curve falls.']],
    [776, 'Back in the living room', 'Two women chat on the sofa while a mechanic works on a car.',
      ['Many ways back to the sofa', `Bringing work home, running a tea room, sharing an office. The wording wanders, but every line gives the mechanic a reason to be here. Odd things can be funny when they still make sense together, which psychologists call <b>coherence</b> (${source('gorenz', 'Gorenz &amp; Schwarz, 2026')}).`,
        'The fitted curve moves less than two percentile points here. With MiniLM embeddings, the curve rises a little and then falls.']],
    [837, 'A case for Watson', 'A detective in a checked cap examines a crossword with a magnifying glass while his companion looks on.',
      ['Who’s wearing the hat?', `“Elementary” gives you Holmes at once. “The costumes” asks you to look again. What if these are two ordinary men who dressed up to solve a crossword? That extra step is one example of what humor researchers call <b>elaboration</b> (${source('wyer', 'Wyer &amp; Collins, 1992')}).`,
        'The upturn is small. A different way of measuring originality turns this shallow U upside down.']],
    [606, 'Going my way?', 'A hitchhiker on a cloud sticks out a thumb as a plane passes.',
      ['Two worlds, one word', `“Grounded” is a family punishment and an airline problem. One word joins two worlds that rarely meet. The cloud-computing line stays with the cloud. This fits the <b>domains-interaction</b> view of humor (${source('hillson', 'Hillson &amp; Martin, 1994')}).`,
        'This is the only rising curve, and it rests on just 128 captions. A different sample could easily change it.']]
  ];
  const examples = captions.map(([id, title, alt, reading]) => {
    const fit = fits.find(line => line.id === id);
    return {...fit, title, alt, reading, ...cases[id], family: fits.filter(line => line.shape === fit.shape)};
  });
  const median = peaks.positions.slice().sort((a,b) => a-b)[Math.floor(peaks.positions.length / 2)];
  const pick = (key, names) => `<div class="switch" role="group" aria-label="${key === 'metric' ? 'Rating measure' : 'Originality measure'}">${Object.entries(names).map(([value,label],i) =>
    `<button data-${key}="${value}" aria-pressed="${!i}">${label}</button>`).join('')}</div>`;
  const band = 'Shading shows 95% bootstrap intervals for each dot. We resample whole contests.';
  $('#act2').innerHTML = `
    <div class="story-column" id="do-familiar-captions-usually-do-better">
      <h3>What about a little twist?</h3>
      <p>What if the funniest captions are somewhere in the middle?</p>
      <p>Each dot shows how one originality decile did across ${svd.count} contests and <strong>${count(svd.entries)} captions</strong>. We use rating percentiles so scores are comparable across contests. A caption at the 75th percentile did better than about three quarters of its contest.</p>
      <p>Look at the rightmost decile, then switch to “Share in the top 10%.” Does it fare any better by that measure?</p>
    </div>
    <figure id="originality-bars" class="profile">
      ${pick('metric', {mean:'Mean rating percentile', hit_rate:'Share in the top 10%'})}
      <div id="primary-chart" aria-live="polite"></div>
      <figcaption>Each contest gets equal weight. ${band} <a href="#method-compare">How we compared contests</a></figcaption>
    </figure>
    <div class="story-column">
      <p><span id="profile-takeaway" aria-live="polite"></span></p>
      <p>Could a few cartoons be pulling down that last dot? We fit a straight line to the relationship between ratings and originality in each contest.</p>
      <p>In <strong>${data.trend.falling} of ${svd.count} contests</strong>, the slope is negative. The relationship is small. From the 10th to the 90th percentile of originality, the fitted rating falls by ${Math.abs(data.trend.change.estimate).toFixed(1)} percentile points on average.</p>
      ${window.Story.tip(3)}
      <p>But look at those first three dots again. A straight line can hide a little hill. Does a small twist help?</p>
    </div>
    <section class="explorer" id="cartoon-shapes">
      <div class="story-column">
        <h3>One average, five shapes</h3>
        <p>Let the line bend and we can look for a peak. Of the quadratic fits, ${examples[0].family.length} fall across the middle 80% of originality, ${svd.inverted} rise and then fall, and one rises throughout. That one involves a man on a cloud.</p>
        <p>Once we account for how many contests we tested, only <strong>${peaks.significant}</strong> show clear evidence of both a rise and a fall.</p>
      </div>
      <div class="shape-note">Pick a shape. We’ll show you one cartoon, three entries and our best guess at what’s going on.</div>
      <div class="shape-selector" role="group" aria-label="Explore a fitted curve"></div>
      <p class="shape-key">Read from familiar to original, with higher ratings at the top. Each thin line is one contest. The bold line is the group average. All five panels show fitted ratings over the middle 80% of originality on the same scale.</p>
      <div id="case-study" aria-live="polite"></div>
      <details class="story-column"><summary>How reliable are the shapes?</summary>
        <p>We use the Lind–Mehlum test for a positive slope at the 10th percentile and a negative slope at the 90th, with a 5% false discovery rate across contests.</p>
        <p>We counted a peak before checking how far the curve moved. Of the ${svd.inverted} curves with a peak, ${peaks.small} varied by less than two rating percentile points over the range we studied. Calling those nearly flat first would leave ${svd.inverted - peaks.small} peaks. Across 20 random splits, the two halves agreed on a contest’s shape 57% of the time.</p>
        <p>The explanations beside the cartoons are our own readings, written after we saw the curves. The ratings can’t tell us what voters were thinking. <a href="#method-compare">How we fitted the curves</a> · <a href="#psychology">The psychology behind the shapes</a></p>
      </details>
    </section>
    <div class="story-column" id="sweet-spot">
      <h3>Is there a perfect twist?</h3>
      <p>Take just the ${svd.inverted} curves that rise and fall. Put a dot where each one peaks. If a little originality helps, how little are we talking?</p>
      <figure class="peak-plot">
        <div class="figure-label">One dot per cartoon</div>
        <div id="peak-chart"></div>
        <figcaption>Fitted peak, by originality percentile. Half of the peaks fell between roughly the 23rd and 41st percentiles.</figcaption>
      </figure>
      <p>The typical peak comes about a third of the way along. And the climb to get there? Just <strong>${peaks.rise.toFixed(2)} rating percentile points</strong>, compared with a drop of <strong>${peaks.fall.toFixed(2)} points</strong> on the other side.</p>
      <p>Before you rewrite your caption for half a point, there’s something we should check.</p>
    </div>
    <div class="story-column" id="embedding-endnote">
      <h3>Did we put that hill there?</h3>
      <p>Remember the carburetor in the freezer?</p>
      <blockquote class="freezer-quote">“${safe(data.lift_freezer[1].caption)}”</blockquote>
      <p>With TF–IDF + SVD, the closest match is “${safe(freezer.svd.match)}” The two captions share <i>little</i>.</p>
      <p>Skip SVD and keep terms that appear even once. Now the closest match is “${safe(freezer.tfidf.match)}.” The freezer joke jumps from the <strong>${freezer.svd.rank}th percentile</strong> of originality to the <strong>${freezer.tfidf.rank}th</strong>.</p>
      <p>MiniLM, a pretrained model that represents whole sentences, puts it at the <strong>${freezer.minilm.rank}th</strong>.</p>
      <p>Switch to “MiniLM” and watch the first three dots.</p>
    </div>
    <figure class="profile" id="method-check">
      ${pick('method',{svd:'TF–IDF + SVD',minilm:'MiniLM'})}
      <div id="check-chart" aria-live="polite"></div>
      <figcaption>We use the same ten-neighbor score with either representation. ${band}</figcaption>
    </figure>
    <div class="story-column">
      <p>The little hill disappears. With MiniLM, the most familiar group starts on top and the ratings fall from there. Only <strong>${peaks.both} of the ${svd.inverted}</strong> cartoons that had a peak still have one.</p>
      <p>Now check the last dot. Both ways of measuring originality put the most unusual captions in last place. That’s the part we trust.</p>
      ${window.Story.tip(4)}
      <details><summary>What changes without SVD?</summary>
        <p>At the same minimum document frequency of two, dropping SVD takes the number of fitted peaks from ${svd.inverted} to ${data.compression['No SVD, shared terms']}. Allow singleton unigrams and bigrams, and it falls to ${data.compression['No SVD, all terms']}.</p>
        <p>About a third of the captions in the first SVD decile score above the median with both sparse TF–IDF and MiniLM. Their low ratings help explain the dip in the first SVD decile. <a href="#method-compare">See the checks</a></p>
      </details>
      <a class="return-link" href="#act3">So, do you send it in? ↓</a>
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
    const reference = hit ? 10 : 50;
    if (!comparison) {
      const rise = values[2].estimate - values[0].estimate;
      const fall = values[2].estimate - values[9].estimate;
      const unit = hit ? 'percentage points' : 'rating percentile points';
      $('#profile-takeaway').textContent = `Decile 10 comes last. Decile 3 does best, ${fall.toFixed(2)} ${unit} ahead of decile 10 and ${rise.toFixed(2)} ahead of decile 1.`;
    }
    const marks = axes(w,h,ticks,y) +
      path([[32,y(reference)],[w-18,y(reference)]], 'reference-line') + path([...pts('low'),...pts('high').reverse()],'band') +
      path(pts('estimate')) + values.map(({estimate:v,low,high},i) => {
        const callout = [0,2,9].includes(i);
        return `<g><title>Decile ${i+1} · ${fmt(v)} (${fmt(low)}–${fmt(high)})</title>` +
          point(x(i),y(v),callout?4.8:3.3) + label(x(i),h-29,i+1) +
          (callout ? label(x(i), y(v)-13, fmt(v),'middle','direct') : '') + '</g>';
      }).join('');
    const note = comparison ? `${key === 'svd'?'TF–IDF + SVD':'MiniLM'} · ${count(model.entries)} captions. In ${model.inverted} of ${model.count} contests, fitted ratings rise and then fall.` :
      hit ? 'The dashed line marks a 10% hit rate.' :
      'The dashed line marks the middle rating percentile, 50.';
    el.innerHTML = `<div class="figure-label">${title}</div>` +
      svg(w,h,title+' by originality decile, from familiar to original. '+values.map(v=>fmt(v.estimate)).join(', '),marks) +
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
          <small>Originality decile ${line.decile} · Rating percentile ${line.rating_percentile.toFixed(1)}</small></blockquote>`).join('')}
        <aside class="case-why">
          <div class="figure-label">Our reading</div>
          <h5>${row.reading[0]}</h5>
          <p>${row.reading[1]}</p>
          <p class="case-caution">${row.reading[2]}</p>
        </aside>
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

