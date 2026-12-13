// Landmark silhouettes drawn around each harbor board.
// Coordinates are in a 0-120 viewBox; the 10x10 grid occupies roughly
// 15-105, leaving a margin ring for the shoreline landmarks.
(function () {
  const INK =
    'fill="#0d2018" fill-opacity="0.55" stroke="#46d17f" stroke-opacity="0.85" stroke-width="0.7"';
  const LINE = 'stroke="#57d98c" stroke-opacity="0.9" fill="none"';

  function R(x, y, w, h) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" ' + INK + '/>';
  }
  function P(d) {
    return '<path d="' + d + '" ' + INK + '/>';
  }
  function G(points) {
    return '<polygon points="' + points + '" ' + INK + '/>';
  }
  function C(cx, cy, r) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' + INK + '/>';
  }
  function cable(x1, y1, x2, y2, sag) {
    const cx = (x1 + x2) / 2;
    const cy = Math.max(y1, y2) + sag;
    return (
      '<path d="M' + x1 + ' ' + y1 + ' Q' + cx + ' ' + cy + ' ' + x2 + ' ' + y2 +
      '" ' + LINE + ' stroke-width="0.6"/>'
    );
  }
  // Horizontal suspension bridge: deck at y from x1 to x2, towers at towerXs.
  function hBridge(x1, y, x2, towerXs, h) {
    let s =
      '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y +
      '" ' + LINE + ' stroke-width="1.1"/>';
    for (const tx of towerXs) s += R(tx - 1.3, y - h, 2.6, h);
    const pts = [[x1, y]].concat(towerXs.map((t) => [t, y - h])).concat([[x2, y]]);
    for (let i = 0; i + 1 < pts.length; i++) {
      s += cable(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], h * 0.5);
    }
    return s;
  }
  // Vertical suspension bridge: deck at x from y1 to y2, towers at towerYs.
  function vBridge(x, y1, y2, towerYs, h) {
    let s =
      '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 +
      '" ' + LINE + ' stroke-width="1.1"/>';
    for (const ty of towerYs) s += R(x - h / 2, ty - 1.3, h, 2.6);
    const pts = [[x, y1]].concat(towerYs.map((t) => [x + h, t])).concat([[x, y2]]);
    for (let i = 0; i + 1 < pts.length; i++) {
      s += cable(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], h * 0.5);
    }
    return s;
  }

  function sf() {
    return [
      // Golden Gate Bridge — northwest approach, top band
      hBridge(0, 13, 52, [15, 33], 9),
      // Coit Tower — Telegraph Hill, top-right corner
      R(99, 4, 4, 10) + P('M97.5 4 Q101 1 104.5 4 L104.5 4 L99 4 Z') +
        '<line x1="101" y1="1" x2="101" y2="-1" ' + LINE + ' stroke-width="0.6"/>',
      // Bay Bridge — eastern span, right band
      vBridge(109, 12, 92, [32, 58], 9),
      // Alcatraz — rock in the bay, lower middle-right
      P('M58 110 Q64 106 70 110 L70 113 L58 113 Z') + R(61, 103, 5, 6) +
        '<circle cx="68" cy="105" r="0.9" ' + LINE + '/>',
      // Salesforce Tower — downtown skyline, bottom-right
      G('76,114 84,114 82.6,84 77.4,84'),
      // Transamerica Pyramid — bottom-right corner
      G('86,114 99,114 92.5,72') +
        '<line x1="92.5" y1="72" x2="92.5" y2="68" ' + LINE + ' stroke-width="0.7"/>',
    ].join('');
  }

  function nyc() {
    return [
      // Statue of Liberty — southwest harbor entrance, bottom-left
      R(7, 105, 10, 10) +
        G('10,105 15,105 13.6,80 11.4,80') +
        C(12.5, 77, 1.6) +
        '<path d="M12.5 79 L18 68" ' + LINE + ' stroke-width="0.9"/>' +
        C(18.5, 66.5, 1.1),
      // Brooklyn Bridge — south shore, bottom band
      hBridge(30, 112, 80, [46, 62], 8),
      // Empire State Building — midtown, right band
      R(91, 106, 9, 9) + R(92.5, 97, 6, 9) + R(94, 91, 3, 6) +
        '<line x1="95.5" y1="91" x2="95.5" y2="86" ' + LINE + ' stroke-width="0.7"/>',
      // Chrysler Building — beside it, lower right
      R(79, 102, 6, 13) + R(80, 97, 4, 5) + R(81, 93, 2, 4) +
        '<line x1="82" y1="93" x2="82" y2="88" ' + LINE + ' stroke-width="0.7"/>',
      // One World Trade Center — lower Manhattan, far right
      G('104,114 114,114 111.5,46 106.5,46') +
        '<line x1="109" y1="46" x2="109" y2="38" ' + LINE + ' stroke-width="0.9"/>',
    ].join('');
  }

  globalThis.HARBOR_LANDMARKS = { sf: sf(), nyc: nyc() };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { HARBOR_LANDMARKS: globalThis.HARBOR_LANDMARKS };
  }
})();
