(function () {
  const buttons = document.querySelectorAll('.filter-btn');
  const groups = document.querySelectorAll('.category-group');
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const target = btn.getAttribute('data-filter');
      buttons.forEach(function (b) { b.classList.toggle('active', b === btn); });
      groups.forEach(function (g) {
        const match = target === 'all' || g.getAttribute('data-category') === target;
        g.classList.toggle('hidden', !match);
      });
    });
  });
})();
