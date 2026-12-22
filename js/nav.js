// Mobile navigation toggle (menu button shown below 860px when JavaScript runs).
// Without JavaScript the button stays hidden and the links stay visible (see css/styles.css).
(function () {
  var nav    = document.querySelector('.site-nav');
  var toggle = nav && nav.querySelector('.nav-toggle');
  var panel  = nav && nav.querySelector('.nav-links');
  if (!nav || !toggle || !panel) return;

  var mobile = window.matchMedia('(max-width: 860px)');
  var isOpen = false;

  function links() {
    return Array.prototype.slice.call(panel.querySelectorAll('a[href]'));
  }

  function setOpen(open, opts) {
    opts = opts || {};
    isOpen = open;
    nav.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('nav-locked', open && mobile.matches);

    if (open) {
      var first = links()[0];
      if (first) first.focus({ preventScroll: true });
    } else if (opts.returnFocus) {
      toggle.focus({ preventScroll: true });
    }
  }

  function close(returnFocus) {
    if (isOpen) setOpen(false, { returnFocus: returnFocus });
  }

  toggle.addEventListener('click', function () {
    if (isOpen) setOpen(false);
    else setOpen(true);
  });

  // Close after choosing a link (the anchor jump still happens)
  panel.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a[href]') : null;
    if (link && mobile.matches) close(false);
  });

  // Close if the header Register button is used while the menu is open
  var cta = nav.querySelector('.nav-cta');
  if (cta) cta.addEventListener('click', function () { if (mobile.matches) close(false); });

  // Esc closes and puts focus back on the button
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      close(true);
    }
  });

  // Keep Tab inside the open menu: button -> links -> button
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !isOpen || !mobile.matches) return;
    var items = [toggle].concat(links());
    var i = items.indexOf(document.activeElement);
    if (i === -1) return;
    e.preventDefault();
    var next = e.shiftKey ? (i - 1 + items.length) % items.length : (i + 1) % items.length;
    items[next].focus({ preventScroll: true });
  });

  // Tap outside the header closes the menu
  document.addEventListener('click', function (e) {
    if (isOpen && mobile.matches && !nav.contains(e.target)) close(false);
  });

  // If focus leaves the header while the menu is open, close it
  document.addEventListener('focusin', function (e) {
    if (isOpen && mobile.matches && !nav.contains(e.target)) close(false);
  });

  // Reset when the viewport crosses the desktop breakpoint
  function onChange() {
    close(false);
    document.body.classList.remove('nav-locked');
  }
  if (mobile.addEventListener) mobile.addEventListener('change', onChange);
  else if (mobile.addListener) mobile.addListener(onChange);
})();
