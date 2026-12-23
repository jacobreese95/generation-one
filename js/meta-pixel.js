// Meta Pixel 877284301688229 bootstrap (moved out of index.html so the CSP can use script-src 'self' without 'unsafe-inline').
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '877284301688229');
fbq('track', 'PageView');

// Register buttons used to carry an inline onclick="fbq('track', 'Lead', ...)".
// Inline handlers are blocked by a CSP without 'unsafe-inline', so the Lead event is wired here instead.
document.addEventListener('click', function (e) {
  var a = e.target && e.target.closest ? e.target.closest('a[href*="elvanto.net/form/"]') : null;
  if (a && typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: 'Gen1 Registration Click' });
});
