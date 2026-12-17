/* Cover and Act I: the reader's caption, the hint and the "send it anyway?" decision. */
(() => {
  const {$, all, draft, save, onDraftChange} = window.Story;

  $('#hint').onclick = () => {
    const hint = $('#hinttext');
    hint.hidden = !hint.hidden;
    $('#hint').setAttribute('aria-expanded', !hint.hidden);
    $('#hint span').textContent = hint.hidden ? 'Give me a hint' : 'Hide hint';
  };
  $('#write').onsubmit = e => {
    e.preventDefault();
    $('#act1').scrollIntoView();
  };

  const {working} = window.Story.data.phrase;
  all('[data-others]').forEach(el => el.textContent = working - 1);
  all('[data-working]').forEach(el => el.textContent = working);
  const choices = all('#decision .choices button');
  function sync() {
    const line = draft.caption.trim();
    if ($('#caption').value !== draft.caption) $('#caption').value = draft.caption;
    $('#draft').hidden = !line;
    $('#draft').textContent = '“' + line + '”';
    $('#suppose').textContent = /\bworking\s+from\s+home\b/i.test(line)
      ? 'You used a phrase a lot of people had in mind. Imagine this warning popping up as you submit.'
      : (line ? 'Set your line aside for a moment. ' : '') + 'Suppose you wrote “working from home.” Just as you’re about to submit, a warning pops up.';
    choices.forEach(b => b.setAttribute('aria-pressed', b.textContent === draft.choice));
    $('#answer').textContent = draft.choice ? 'You chose “' + draft.choice + '.” We’ll come back to that.' : 'Just for this story. Nothing gets submitted.';
  }
  $('#caption').oninput = e => save('caption', e.target.value);
  choices.forEach(b => b.onclick = () => save('choice', b.textContent));
  onDraftChange(sync);
  window.addEventListener('load', sync);  // Browsers may restore the input after the script runs.
  sync();
})();
