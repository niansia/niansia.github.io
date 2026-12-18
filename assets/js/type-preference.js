// Set the reading preference before the first text layout on standalone pages.
(() => {
  const key = 'niansia-type-mode';
  function sync() {
    let mode = 'theme';
    try {
      if (localStorage.getItem(key) === 'readable') mode = 'readable';
    } catch { /* Storage may be unavailable in a private browsing context. */ }
    document.documentElement.dataset.typeMode = mode;
  }
  sync();
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
  window.addEventListener('storage', event => { if (!event.key || event.key === key) sync(); });
})();
