// Fallback only: index.html already contains the ministry bar, so this does nothing there.
// If the inline bar is missing, this adds the same bar, styled by css/styles.css (.ministry-bar rules).
(function () {
  if (document.querySelector('.ministry-bar')) return;
  var bar = document.createElement('nav');
  bar.className = 'ministry-bar';
  bar.setAttribute('aria-label', 'Church ministries');
  bar.innerHTML =
    '<a href="https://htmlpreview.github.io/?https://github.com/jacobreese95/TBC-Website/blob/main/index.html"><span class="ministry-logo"><img src="img/logo/tbc-wordmark-160.png" srcset="img/logo/tbc-wordmark-160.png 1x, img/logo/tbc-wordmark-320.png 2x" width="240" height="80" loading="lazy" decoding="async" alt="Temple Baptist Church"></span><span>Church</span></a>' +
    '<a href="index.html" aria-current="page"><span class="ministry-logo"><img class="ministry-logo-gen-one" src="img/logo/gen-one-logo-160.png" srcset="img/logo/gen-one-logo-160.png 1x, img/logo/gen-one-logo-320.png 2x" width="240" height="80" loading="lazy" decoding="async" alt="Generation One"></span><span>Generation One</span></a>' +
    '<a href="https://htmlpreview.github.io/?https://github.com/jacobreese95/TBC-Academy/blob/main/index.html"><span class="ministry-logo"><img class="ministry-logo-tba" src="img/logo/tba-eagle-256.png" srcset="img/logo/tba-eagle-256.png 1x, img/logo/tba-eagle-512.png 2x" width="72" height="72" loading="lazy" decoding="async" alt="Temple Baptist Academy"></span><span>Academy</span></a>';
  document.body.appendChild(bar);
})();
