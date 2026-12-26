// Runs before the first paint: decides if the opening shows, or if the red cover is still closing from the last page.
(function (d) {
  var get = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  var home = /(^|\/)(index\.html)?$/.test(location.pathname) && !location.hash;
  if (get('k3-red') && Date.now() - get('k3-red') < 4000) d.classList.add('from-red');
  else if (home && !get('k3-open')) d.classList.add('pre');
  // never leave the page covered if the main script cannot load
  setTimeout(function () { if (!window.K3ready) d.classList.remove('pre', 'from-red'); }, 5000);
})(document.documentElement);
