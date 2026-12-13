// Landmark silhouettes drawn around each harbor board.
// Coordinates are in a 0-120 viewBox. The board-wrap has 56px of padding
// around a fixed 297px board, so the grid always occupies roughly
// 16.4-103.6 in viewBox units. Every landmark below stays inside the
// margin bands (x<=16, x>=104, y<=16, y>=104, or the corner L-shapes)
// so no silhouette can overlap a grid cell at any window size.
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
      '" ' + LINE + ' stroke-width="1.4"/>';
    for (const tx of towerXs) s += R(tx - 1.6, y - h, 3.2, h);
    const pts = [[x1, y]].concat(towerXs.map((t) => [t, y - h])).concat([[x2, y]]);
    for (let i = 0; i + 1 < pts.length; i++) {
      s += cable(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], h * 0.45);
      s += cable(pts[i][0], pts[i][1] + 1.2, pts[i + 1][0], pts[i + 1][1] + 1.2, h * 0.45);
    }
    return s;
  }

  function sf() {
    return [
      // Golden Gate Bridge — along the top edge, two towers and cables
      hBridge(0, 11, 62, [20, 44], 8),
      // Transamerica Pyramid — bottom-right corner, apex up
      G('97,119 119,119 111,93') +
        '<line x1="111" y1="93" x2="111" y2="87" ' + LINE + ' stroke-width="0.8"/>',
      // Salesforce Tower — bottom-left corner, stepped taper rising into left band
      G('6,119 26,119 15,105 15,90 6,90') +
        '<line x1="11" y1="90" x2="11" y2="85" ' + LINE + ' stroke-width="0.7"/>',
    ].join('');
  }

  function nyc() {
    return [
      // Statue of Liberty — bottom-left corner, figure rising into left band
      R(3, 107, 14, 12) +
        G('5,107 15,107 13.5,84 6.5,84') +
        C(10, 80, 2) +
        '<path d="M11 87 L14.5 79" ' + LINE + ' stroke-width="1"/>' +
        C(14.5, 77, 1),
      // Empire State Building — right band, three stepped tiers + antenna
      R(106, 104, 13, 15) + R(108, 94, 10, 10) + R(110, 86, 6, 8) +
        '<line x1="113" y1="86" x2="113" y2="78" ' + LINE + ' stroke-width="0.8"/>',
      // Brooklyn Bridge — along the bottom edge, two towers and cables
      hBridge(30, 113, 88, [46, 66], 7),
    ].join('');
  }

  globalThis.HARBOR_LANDMARKS = { sf: sf(), nyc: nyc() };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { HARBOR_LANDMARKS: globalThis.HARBOR_LANDMARKS };
  }
})();
