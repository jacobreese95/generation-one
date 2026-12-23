// Marks JS as available before first paint, so the mobile menu toggle can replace the link row without a flash.
// Loaded synchronously in <head> (moved out of an inline script so the CSP needs no 'unsafe-inline').
document.documentElement.classList.add('js');
