/* The highlight moves behind the existing navigation without changing layout. */
(function() {
  function updateSelection(nav) {
    var active = nav.querySelector('.pill-tab-btn.active');
    if (!active || !nav.clientWidth) return;
    nav.style.setProperty('--selection-x', active.offsetLeft + 'px');
    nav.style.setProperty('--selection-width', active.offsetWidth + 'px');
    nav.classList.add('has-glass-selection');
  }

  var navigations = document.querySelectorAll('.pill-nav-center, .mobile-panel-tabs');
  var observer = new ResizeObserver(function() {
    navigations.forEach(updateSelection);
  });
  navigations.forEach(function(nav) {
    observer.observe(nav);
    nav.addEventListener('click', function() { updateSelection(nav); });
    updateSelection(nav);
  });
})();
