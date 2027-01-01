// Head bootstrap — external file (not inline) so the CSP can drop
// script-src 'unsafe-inline' (security audit 2026-12-29, item 10).
(function () {
  // Brand font: stylesheet is loaded with media="print" so it does not
  // block first paint; flip it to all media now that it is downloading.
  var font = document.getElementById("brand-font");
  if (font) font.media = "all";

  // Hero collage: pick 4 random images from a curated set synchronously,
  // and preload the first one, so the LCP image starts downloading before
  // any JS bundle or API call. Home page only.
  if (location.pathname === "/") {
    var base =
      "https://res.cloudinary.com/dr6wxx5gi/image/upload/f_auto,q_auto,w_400,c_limit/infinity_craft_products/";
    var pool = [
      ["Pearl Hairband", "product_1794923974688_0.jpg"],
      ["Lotus Jadabilla", "product_1794923721130_0.png"],
      ["Mullai Kemp Jadabilla", "product_1794923498120_0.jpg"],
      ["Two Layer Kemp Jadabilla", "product_1794923050526_0.png"],
      ["Heart Keychain", "product_1794922353387_0.png"],
      ["Sunflower Keychain", "product_1794922203696_0.png"],
      ["Wedding Reception Hoop", "product_1794032416337_0.png"],
      ["Mom Embroidered Hoop", "product_1787067230489_0.png"],
      ["Golden Potli Combo", "product_1794917142029_0.png"],
    ];
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pool[i];
      pool[i] = pool[j];
      pool[j] = t;
    }
    var picks = pool.slice(0, 4).map(function (x) {
      return { name: x[0], src: base + x[1] };
    });
    window.__HERO__ = picks;
    var l = document.createElement("link");
    l.rel = "preload";
    l.as = "image";
    l.href = picks[0].src;
    l.imageSrcset = picks[0].src.replace("w_400", "w_280") + " 280w, " + picks[0].src + " 400w";
    l.imageSizes = "(max-width: 600px) 45vw, 320px";
    l.fetchPriority = "high";
    document.head.appendChild(l);
  }

  // Google Analytics stub only — the gtag.js script itself is injected by
  // src/utils/analytics.js on the first non-sensitive page view, so GA
  // never loads on admin / checkout / auth-callback routes. Automatic
  // page_view is off: page views are sent manually with the query string
  // stripped (no auth codes / order ids in page_location).
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", "G-GXBTKCX0Y6", { send_page_view: false });
})();
