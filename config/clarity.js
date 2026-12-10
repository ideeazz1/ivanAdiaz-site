/**
 * Microsoft Clarity loader for project zhe5700z9a.
 * Single source of truth. Pages include it with a deferred script tag whose src is /config/clarity.js.
 */
(function () {
  if (window.__ivanClarityLoaded) return;
  window.__ivanClarityLoaded = true;
  if (window.clarity || document.querySelector('script[src*="clarity.ms/tag/zhe5700z9a"]')) return;

  window.clarity = function () {
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.clarity.ms/tag/zhe5700z9a';
  document.head.appendChild(s);
})();
