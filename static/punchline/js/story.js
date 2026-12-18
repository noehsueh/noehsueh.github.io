/* Shared helpers and the reader's draft. The draft stays in local storage on this device and is never sent anywhere. */
window.Story = (() => {
  const prefix = 'punchline-';
  const read = key => { try { return localStorage.getItem(prefix + key) || ''; } catch { return ''; } };
  const draft = {caption: read('caption')};

  // Update one field of the draft and tell every act to redraw.
  function save(key, value) {
    draft[key] = value;
    try { localStorage.setItem(prefix + key, value); } catch { /* Private browsing */ }
    window.dispatchEvent(new Event('draftchange'));
  }

  // These tips also appear in the cheat sheet in Act III.
  // "ask" is the question a reader puts to their own line.
  const tips = [
    {title: 'Expect company.', text: 'The same drawing often brings the same words to mind.', ask: 'Which detail caught your eye first?'},
    {title: 'Try a second draft.', text: 'Give the speaker a different voice. See what happens to the joke.', ask: 'Say it out loud. Is that how you’d tell it?'},
    {title: 'Go easy on the twist.', text: 'The most unusual captions scored lowest on average.', ask: 'Would a stranger get it?'},
    {title: 'Let the drawing decide.', text: 'We couldn’t find a reliable sweet spot for originality.', ask: 'Does it need this drawing? It should.'}
  ];
  const clean = value => String(value).replace(/[&<>"']/g, char =>
    ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]);
  // What a tip says about the line the reader wrote on the cover.
  function tipLine(n) {
    const line = draft.caption.trim();
    if (!line) return '';
    const ask = n === 1 && /working from home/i.test(line)
      ? window.STORY.phrase.working + ' entries say “working from home,” too.' : tips[n - 1].ask;
    return '<b>Your line</b> “' + clean(line) + '” <em>' + ask + '</em>';
  }
  const tip = n => '<aside class="tip"><span>Tip ' + n + ' of ' + tips.length + '</span><strong>' + tips[n - 1].title + '</strong><p>' + tips[n - 1].text +
    '</p><p class="tip-line" data-tip-line="' + n + '">' + tipLine(n) + '</p></aside>';
  document.querySelectorAll('[data-tip]').forEach(slot => { slot.outerHTML = tip(Number(slot.dataset.tip)); });
  window.addEventListener('draftchange', () => document.querySelectorAll('[data-tip-line]').forEach(line => {
    line.innerHTML = tipLine(Number(line.dataset.tipLine));
  }));

  return {
    data: window.STORY,
    tips,
    tip,
    draft,
    save,
    onDraftChange: listener => window.addEventListener('draftchange', listener),
    $: selector => document.querySelector(selector),
    all: selector => [...document.querySelectorAll(selector)],
    escape: clean,
  };
})();
