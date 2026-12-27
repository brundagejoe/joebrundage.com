/*
 * The first screen's reveal, run from an inline script at the end of <body>
 * (app/layout.tsx) as soon as the HTML is parsed, so the page's opening
 * doesn't wait for the JavaScript bundle to download and hydrate.
 *
 * It animates only what is in view at load, in the same reading order and
 * stagger as shared/ui/reveal.tsx, using the Web Animations API (tagged
 * INTRO_ANIMATION_ID) so it changes no attributes and React hydrates the
 * same markup it rendered. When <Reveal> mounts, it finds the animation,
 * marks the element revealed and lets it finish. Everything below the fold
 * is left to <Reveal>'s scroll reveal.
 *
 * Plain ES5 on purpose: it is inlined into the page as a string.
 */

export const INTRO_ANIMATION_ID = "reveal-intro"

export const REVEAL_INTRO_SCRIPT = `(function () {
  try {
    var root = document.documentElement;
    if (!root.hasAttribute("data-reveal-js") || !Element.prototype.animate) return;
    var STAGGER_MS = 70;
    var VIEW_FRACTION = 0.96;
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));

    function run() {
      var fold = window.innerHeight * VIEW_FRACTION;
      var due = [];
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < fold && r.bottom >= 0 && (r.width || r.height)) {
          due.push({ top: r.top, bottom: r.bottom, left: r.left, el: el });
        }
      });
      due.sort(function (a, b) {
        var sameRow = a.top < b.bottom && b.top < a.bottom;
        return sameRow ? a.left - b.left : a.top - b.top;
      });
      due.forEach(function (d, i) {
        var cs = getComputedStyle(d.el);
        var v = function (name) { return cs.getPropertyValue(name).trim(); };
        var dur = v("--reveal-duration");
        d.el.animate(
          [
            {
              opacity: 0,
              transform: "translateY(" + v("--reveal-distance") + ") scale(" + v("--reveal-scale") + ")",
              filter: "blur(" + v("--reveal-blur") + ")"
            },
            { opacity: 1, transform: "none", filter: "none" }
          ],
          {
            id: "${INTRO_ANIMATION_ID}",
            duration: parseFloat(dur) * (/ms$/.test(dur) ? 1 : 1000),
            delay: i * STAGGER_MS,
            easing: v("--reveal-ease"),
            fill: "forwards"
          }
        );
      });
    }

    // Don't spend the intro in a background tab.
    if (document.visibilityState === "visible") return run();
    document.addEventListener("visibilitychange", function onChange() {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onChange);
      run();
    });
  } catch (e) {}
})();`
