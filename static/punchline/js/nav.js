/* Masthead: contents menu, reading progress, active chapter and links into closed method notes. */
(() => {
  const {$, all} = window.Story;

  const menu = $('#contents');
  const index = $('#index');
  function toggleMenu(open) {
    index.hidden = !open;
    menu.setAttribute('aria-expanded', open);
  }
  menu.onclick = () => toggleMenu(index.hidden);
  document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !index.hidden) { toggleMenu(false); menu.focus(); }
  });

  // Open the <details> panel that holds a linked anchor.
  function openNote() {
    const target = document.getElementById(location.hash.slice(1));
    const panel = target?.closest('details');
    if (panel) {
      panel.open = true;
      target.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', openNote);
  window.addEventListener('load', openNote);
  document.addEventListener('click', e => {
    if (location.hash && e.target.closest('a')?.hash === location.hash) openNote();
  });

  const links = all('nav a');
  const chapters = [$('#hide-the-votes'), $('#act3')];  // Where Act II and Act III start.
  let frame;
  function update() {
    frame = null;
    const fraction = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    $('#reading').style.transform = 'scaleX(' + fraction + ')';
    const current = chapters.filter(start => start.getBoundingClientRect().top < innerHeight * .32).length;
    links.forEach((a, i) => a.classList.toggle('active', current === i));
  }
  window.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(update); }, {passive: true});
  window.addEventListener('load', update);
})();
