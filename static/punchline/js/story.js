/* Shared helpers and the reader's draft. The draft stays in local storage on this device and is never sent anywhere. */
window.Story = (() => {
  const prefix = 'punchline-';
  const read = key => { try { return localStorage.getItem(prefix + key) || ''; } catch { return ''; } };
  const draft = {caption: read('caption'), choice: read('choice'), quarter: read('quarter')};

  // Update one field of the draft and tell every act to redraw.
  function save(key, value) {
    draft[key] = value;
    try { localStorage.setItem(prefix + key, value); } catch { /* Private browsing */ }
    window.dispatchEvent(new Event('draftchange'));
  }

  return {
    data: window.STORY,
    draft,
    save,
    onDraftChange: listener => window.addEventListener('draftchange', listener),
    $: selector => document.querySelector(selector),
    all: selector => [...document.querySelectorAll(selector)],
    escape: value => String(value).replace(/[&<>"']/g, char =>
      ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]),
  };
})();
