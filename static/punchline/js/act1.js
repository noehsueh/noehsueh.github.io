/* Draft a caption, then meet the story’s example. */
(() => {
  const {$, all, draft, save, onDraftChange} = window.Story;
  const input = $('#caption');
  const toggle = $('#suggestions-toggle');
  const suggestions = $('#suggestions');
  const options = all('#suggestions button');
  const warning = $('#caption-warning');
  const {working} = window.Story.data.phrase;

  function showSuggestions(show) {
    suggestions.hidden = !show;
    toggle.setAttribute('aria-expanded', show);
  }

  toggle.onclick = () => showSuggestions(suggestions.hidden);
  options.forEach(button => {
    button.onclick = () => {
      save('caption', button.textContent.trim());
      input.focus({preventScroll: true});
      showSuggestions(false);
    };
  });

  all('[data-others]').forEach(el => el.textContent = working - 1);
  all('[data-working]').forEach(el => el.textContent = working);
  $('#write').onsubmit = event => {
    event.preventDefault();
    if (!input.value.trim()) {
      input.focus();
      return;
    }
    warning.returnValue = '';
    warning.showModal();
  };
  warning.addEventListener('close', () => {
    if (warning.returnValue !== 'continue') return;
    $('#act1-title').focus({preventScroll: true});
    $('#act1').scrollIntoView();
  });
  function sync() {
    if (input.value !== draft.caption) input.value = draft.caption;
  }

  input.oninput = () => save('caption', input.value);
  onDraftChange(sync);
  window.addEventListener('load', sync);
  sync();
})();
