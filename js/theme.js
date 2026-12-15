// Round 3: light and dark mode. Loads first, so the right theme is set before any chart is drawn.
// The choice is remembered in this browser. Without a choice, the page follows the system setting.
(function () {
  'use strict';

  var KEY = 'sales-theme';

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  function initialTheme() {
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (err) { saved = null; }
    if (saved === 'light' || saved === 'dark') { return saved; }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function updateButton() {
    var button = document.getElementById('theme-toggle');
    if (!button) { return; }
    var dark = currentTheme() === 'dark';
    button.textContent = dark ? 'Light mode' : 'Dark mode';
    button.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }

  applyTheme(initialTheme());

  document.addEventListener('DOMContentLoaded', function () {
    updateButton();
    var button = document.getElementById('theme-toggle');
    if (!button) { return; }
    button.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(KEY, next); } catch (err) { /* storage can be off; the choice still applies */ }
      updateButton();
      document.dispatchEvent(new CustomEvent('theme-changed'));
    });
  });
})();
