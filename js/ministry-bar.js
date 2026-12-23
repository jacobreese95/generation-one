// Fallback only: index.html already contains the ministry bar, so this does nothing there.
// If the inline bar is missing, this adds the same bar, styled by css/styles.css (.ministry-bar rules).
(function () {
  if (document.querySelector('.ministry-bar')) return;
  var bar = document.createElement('nav');
  bar.className = 'ministry-bar';
  bar.setAttribute('aria-label', 'Church ministries');
  bar.innerHTML =
    '<a href="https://tbc-website.jacobreese95.workers.dev/"><span class="ministry-logo"><picture><source srcset="img/logo/tbc-wordmark-160.webp 1x, img/logo/tbc-wordmark-320.webp 2x" type="image/webp"><img src="img/logo/tbc-wordmark-160.png" srcset="img/logo/tbc-wordmark-160.png 1x, img/logo/tbc-wordmark-320.png 2x" width="240" height="80" loading="lazy" decoding="async" alt=""></picture></span><span>Church</span></a>' +
    '<a href="index.html" aria-current="page"><span class="ministry-logo"><picture><source srcset="img/logo/gen-one-logo-160.webp 1x, img/logo/gen-one-logo-320.webp 2x" type="image/webp"><img class="ministry-logo-gen-one" src="img/logo/gen-one-logo-160.png" srcset="img/logo/gen-one-logo-160.png 1x, img/logo/gen-one-logo-320.png 2x" width="240" height="80" loading="lazy" decoding="async" alt=""></picture></span><span>Generation One</span></a>' +
    '<a href="https://tbc-academy.jacobreese95.workers.dev"><span class="ministry-logo"><picture><source srcset="img/logo/tba-eagle-256.webp 1x, img/logo/tba-eagle-512.webp 2x" type="image/webp"><img class="ministry-logo-tba" src="img/logo/tba-eagle-256.png" srcset="img/logo/tba-eagle-256.png 1x, img/logo/tba-eagle-512.png 2x" loading="lazy" decoding="async" alt=""></picture></span><span>Academy</span></a>';
  document.body.appendChild(bar);
})();
