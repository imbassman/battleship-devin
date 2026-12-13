// Landmark banners drawn above each harbor board (viewBox 400x140).
// Rendered in normal flow, so they can never overlap the grid cells.
(function () {
  const ORANGE = '#C0362C'; // Golden Gate International Orange
  const ORANGE_D = '#8E2B21';
  const PATINA = '#4C9A7E'; // Statue of Liberty copper patina
  const PATINA_D = '#2E6B52';
  const PATINA_L = '#A8DCC4';
  const FLAME = '#E9C46A';
  const WATER = '#57d98c';
  const STONE = '#5C7263';
  const STONE_D = '#3E5247';

  function line(x1, y1, x2, y2, stroke, w, extra) {
    return (
      '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="' + stroke + '" stroke-width="' + w + '" fill="none"' +
      (extra || '') + '/>'
    );
  }
  function rect(x, y, w, h, fill, extra) {
    return (
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
      '" fill="' + fill + '"' + (extra || '') + '/>'
    );
  }
  function path(d, style) {
    return '<path d="' + d + '" ' + style + '/>';
  }
  function poly(points, fill, extra) {
    return '<polygon points="' + points + '" fill="' + fill + '"' + (extra || '') + '/>';
  }

  function waterLine(y) {
    let s = line(16, y, 384, y, WATER, 1.2, ' stroke-opacity="0.45"');
    for (const wx of [70, 170, 270, 350]) {
      s += path('M' + wx + ' ' + (y + 5) + ' q4 -3 8 0',
        'stroke="' + WATER + '" stroke-opacity="0.4" stroke-width="0.9" fill="none"');
    }
    return s;
  }

  // Sample a quadratic bezier into points for cable-height lookups.
  function quadPoints(p0, pc, p1, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([
        u * u * p0[0] + 2 * u * t * pc[0] + t * t * p1[0],
        u * u * p0[1] + 2 * u * t * pc[1] + t * t * p1[1],
      ]);
    }
    return pts;
  }
  function yAtX(pts, x) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      if ((x >= x1 && x <= x2) || (x >= x2 && x <= x1)) {
        const t = x2 === x1 ? 0 : (x - x1) / (x2 - x1);
        return y1 + (y2 - y1) * t;
      }
    }
    return null;
  }

  function goldenGate() {
    const s = [];
    const DECK_Y = 72; // top of road deck

    s.push(waterLine(126));

    // Anchorages at both ends
    s.push(rect(14, 68, 12, 28, ORANGE_D));
    s.push(rect(374, 68, 12, 28, ORANGE_D));

    // Road deck: slab, pavement seam, railing
    s.push(rect(20, DECK_Y, 360, 9, ORANGE));
    s.push(line(20, DECK_Y, 380, DECK_Y, ORANGE_D, 1));
    s.push(line(20, DECK_Y + 4.5, 380, DECK_Y + 4.5, ORANGE_D, 0.8,
      ' stroke-dasharray="9 7"'));
    s.push(line(20, DECK_Y - 2, 380, DECK_Y - 2, ORANGE, 1.4));

    // Stiffening truss below the deck: posts + diagonals + bottom chord
    for (let x = 26; x <= 374; x += 16) {
      s.push(line(x, DECK_Y + 9, x, DECK_Y + 22, ORANGE, 1));
      s.push(line(x, DECK_Y + 9, x + 16, DECK_Y + 22, ORANGE, 0.7));
    }
    s.push(line(20, DECK_Y + 22, 380, DECK_Y + 22, ORANGE, 1.8));

    // Main cables: anchorage -> tower tops -> midspan sag -> tower tops -> anchorage
    const cableD =
      'M26 ' + (DECK_Y + 4) +
      ' Q62 54 110 30' +
      ' Q200 62 290 30' +
      ' Q338 54 374 ' + (DECK_Y + 4);
    s.push(path(cableD, 'stroke="' + ORANGE + '" stroke-width="3" fill="none"'));

    // Suspenders: dense in the main span, sparse in the side spans
    const segs = [
      quadPoints([26, DECK_Y + 4], [62, 54], [110, 30], 60),
      quadPoints([110, 30], [200, 62], [290, 30], 120),
      quadPoints([290, 30], [338, 54], [374, DECK_Y + 4], 60),
    ];
    const suspXs = [];
    for (let x = 34; x <= 102; x += 17) suspXs.push(x);
    for (let x = 114; x <= 286; x += 12) suspXs.push(x);
    for (let x = 298; x <= 366; x += 17) suspXs.push(x);
    for (const x of suspXs) {
      let cy = null;
      for (const seg of segs) {
        cy = yAtX(seg, x);
        if (cy !== null) break;
      }
      if (cy !== null && cy < DECK_Y - 1) {
        s.push(line(x.toFixed(1), cy.toFixed(1), x.toFixed(1), DECK_Y - 1, ORANGE, 0.9));
      }
    }

    // Art Deco towers at x=110 and x=290
    for (const tx of [110, 290]) {
      // stepped crown + saddle
      s.push(rect(tx - 4, 26, 8, 7, ORANGE));
      s.push(rect(tx - 5, 33, 10, 7, ORANGE));
      s.push(rect(tx - 6, 40, 12, 32, ORANGE)); // shaft through the deck
      // portal legs below the deck
      s.push(rect(tx - 6, DECK_Y + 10, 4, 24, ORANGE));
      s.push(rect(tx + 2, DECK_Y + 10, 4, 24, ORANGE));
      // portal struts
      for (const sy of [DECK_Y + 15, DECK_Y + 20, DECK_Y + 25, DECK_Y + 30]) {
        s.push(line(tx - 6, sy, tx + 6, sy, ORANGE, 1.3));
      }
      s.push(line(tx - 6, DECK_Y + 34, tx + 6, DECK_Y + 34, ORANGE, 1.8));
      // setback shading lines on the shaft for Art Deco fluting
      s.push(line(tx - 2, 44, tx - 2, DECK_Y - 2, ORANGE_D, 0.7));
      s.push(line(tx + 2, 44, tx + 2, DECK_Y - 2, ORANGE_D, 0.7));
    }

    return s.join('');
  }

  function statueOfLiberty() {
    const s = [];
    const cx = 200;

    s.push(waterLine(132));

    // Fort Wood pedestal: two battered tiers + cornice
    s.push(poly('136,132 264,132 250,110 150,110', STONE));
    s.push(poly('152,110 248,110 236,92 164,92', STONE));
    s.push(rect(158, 87, 84, 5, STONE_D));
    s.push(line(150, 118, 250, 118, STONE_D, 0.8, ' stroke-opacity="0.6"'));

    // Robe: flared silhouette from hem to shoulders
    s.push(path(
      'M176 92 C173 74 181 62 190 54 L210 54 C219 62 227 74 224 92 Q200 98 176 92 Z',
      'fill="' + PATINA + '"'
    ));
    // Robe folds
    for (const fd of [
      'M192 60 C190 70 191 81 193 90',
      'M200 58 C199 70 200 82 201 91',
      'M208 60 C210 70 209 81 207 90',
    ]) {
      s.push(path(fd, 'stroke="' + PATINA_D + '" stroke-width="1.4" fill="none"'));
    }
    // Hem shadow
    s.push(path('M178 90 Q200 96 222 90', 'stroke="' + PATINA_D +
      '" stroke-width="1.6" fill="none" stroke-opacity="0.7"'));

    // Her left arm (viewer's right) holding the tablet
    s.push(path('M211 58 C217 62 221 68 222 75',
      'stroke="' + PATINA + '" stroke-width="6" fill="none" stroke-linecap="round"'));
    s.push('<g transform="rotate(7 ' + (cx + 22) + ' 76)">' +
      rect(cx + 15, 60, 15, 26, PATINA_L, ' rx="2"') +
      line(cx + 15, 66, cx + 30, 66, PATINA_D, 0.8) +
      line(cx + 15, 71, cx + 30, 71, PATINA_D, 0.8) +
      line(cx + 15, 76, cx + 30, 76, PATINA_D, 0.8) +
      '</g>');

    // Her right arm (viewer's left) raised with the torch
    s.push(path('M189 56 C181 49 177 40 175 32',
      'stroke="' + PATINA + '" stroke-width="6" fill="none" stroke-linecap="round"'));
    // Torch: cup, handle, flame
    s.push(path('M171 30 L179 30 L177 24 L173 24 Z', 'fill="' + PATINA_D + '"'));
    s.push(rect(173, 24, 4, 12, PATINA_D));
    s.push(path('M175 6 C169 13 169 20 175 25 C181 20 181 13 175 6 Z', 'fill="' + FLAME + '"'));
    s.push(path('M175 12 C172 16 172 20 175 23 C178 20 178 16 175 12 Z', 'fill="' + PATINA_L + '"'));

    // Head + hair bun
    s.push('<ellipse cx="' + cx + '" cy="45" rx="7.5" ry="8.5" fill="' + PATINA + '"/>');
    s.push('<circle cx="' + (cx + 6) + '" cy="44" r="3" fill="' + PATINA_D + '"/>');
    // Face hint: nose profile
    s.push(path('M' + (cx - 1) + ' 44 L' + (cx - 3.5) + ' 47 L' + (cx - 1) + ' 48',
      'stroke="' + PATINA_D + '" stroke-width="0.9" fill="none"'));

    // Crown: band + seven rays
    s.push(path('M193 39 Q200 35 207 39 L207 43 Q200 39 193 43 Z', 'fill="' + PATINA_D + '"'));
    for (const deg of [-72, -48, -24, 0, 24, 48, 72]) {
      const a = (deg * Math.PI) / 180;
      const dx = Math.sin(a), dy = -Math.cos(a);
      const bx = cx + dx * 7.5, by = 43 + dy * 7.5;
      const txp = cx + dx * 17, typ = 43 + dy * 17;
      const px = -dy * 1.7, py = dx * 1.7;
      s.push(poly(
        (bx + px).toFixed(1) + ',' + (by + py).toFixed(1) + ' ' +
        txp.toFixed(1) + ',' + typ.toFixed(1) + ' ' +
        (bx - px).toFixed(1) + ',' + (by - py).toFixed(1),
        PATINA
      ));
    }

    return s.join('');
  }

  globalThis.HARBOR_LANDMARKS = { sf: goldenGate(), nyc: statueOfLiberty() };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { HARBOR_LANDMARKS: globalThis.HARBOR_LANDMARKS };
  }
})();
