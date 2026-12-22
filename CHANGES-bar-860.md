# fix/bar-860

- Ministry bar switches to the 180x60 mobile boxes at max-width 860px instead of 760px. Design measured the desktop boxes wrapping between 761 and 831px.
- The desktop bar gap is now 2.5rem on both axes (was 2rem 2.5rem).
- Removed the stale width/height="72" from the TBA eagle img in index.html and the js/ministry-bar.js fallback. CSS sizes it at 80px desktop and 60px mobile.
