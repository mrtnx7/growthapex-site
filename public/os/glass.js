// Applies the saved glass settings before the page draws, and picks a text colour that stays readable
// on whatever the glass actually looks like (tint + opacity + what is behind it).
(function () {
  var DEF = { light: { tint: [255, 255, 255], alpha: 50, bg: [233, 238, 240], veil: [255, 255, 255], dim: 25 },
              dark: { tint: [20, 25, 28], alpha: 45, bg: [6, 9, 10], veil: [0, 0, 0], dim: 40 } };
  var IMG = { mar: [82, 167, 180], noche: [18, 67, 105], atardecer: [84, 119, 136] };
  var INK = { dark: [15, 21, 23], light: [238, 245, 246] };
  function hex(h) { var n = parseInt(String(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] * (1 - t) + b[i] * t; }); }
  function lum(c) { var v = c.map(function (x) { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); });
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function apply(g) {
    g = g || {};
    var h = document.documentElement, theme = h.dataset.theme === 'dark' ? 'dark' : 'light', d = DEF[theme];
    var set = function (k, v) { v == null ? h.style.removeProperty(k) : h.style.setProperty(k, v); };
    var tint = g.tints && g.tints[theme] ? hex(g.tints[theme]) : null;
    set('--g-tint', tint ? tint.join(' ') : null);
    set('--g-blur', g.blur == null ? null : g.blur + 'px');
    set('--g-alpha', g.alpha == null ? null : g.alpha / 100);
    set('--g-sat', g.sat == null ? null : g.sat / 100);
    set('--g-edge', g.edge == null ? null : g.edge / 100);
    set('--g-dim', g.dim == null ? null : g.dim / 100);
    // what sits behind the glass
    var behind = d.bg, bg = g.bg || '';
    if (bg.indexOf('img:') === 0) {
      var u = null, c = null;
      try { if (bg === 'img:own') { u = localStorage.getItem('os.bgimg'); c = JSON.parse(localStorage.getItem('os.bgimgC') || 'null'); }
            else { u = '/os/bg/' + bg.slice(4) + '.jpg'; c = IMG[bg.slice(4)]; } } catch (e) {}
      if (u) { h.dataset.bg = 'img'; set('--bg-img', 'url("' + u + '")');
        behind = mix(c || [128, 128, 128], d.veil, (g.dim == null ? d.dim : g.dim) / 100); }
      else { delete h.dataset.bg; set('--bg-img', null); }
    } else { set('--bg-img', null); if (bg) h.dataset.bg = bg; else delete h.dataset.bg; }
    // the colour the glass ends up being, and the text colour that reads best on it
    // two surfaces: the page background itself, and the glass panels on top of it
    var best = function (c) { return contrast(c, INK.dark) >= contrast(c, INK.light) ? 'dark' : 'light'; };
    var glass = mix(behind, tint || d.tint, (g.alpha == null ? d.alpha : g.alpha) / 100);
    var themeInk = theme === 'dark' ? 'light' : 'dark', page = best(behind), onGlass = best(glass);
    if (page === themeInk) delete h.dataset.ink; else h.dataset.ink = page;
    if (onGlass === page) delete h.dataset.gink; else h.dataset.gink = onGlass;
  }
  window.OSGlass = { apply: apply };
  try {
    var t = localStorage.getItem('os.theme'); if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t;
    var g = JSON.parse(localStorage.getItem('os.glass') || '{}');
    if (g.tint) { delete g.tint; localStorage.setItem('os.glass', JSON.stringify(g)); } // old single tint caused dark glass in light mode
    apply(g);
  } catch (e) {}
})();
