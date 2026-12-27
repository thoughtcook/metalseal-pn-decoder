/**
 * Renders the Metal Ring Seal Product Coverage Dashboard on index.html.
 * Depends on CoverageMatrix (js/coverage-matrix.js). Pure SVG — no chart libs.
 */
(function () {
  'use strict';

  function polar(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  function donutSlice(cx, cy, rOuter, rInner, startAngle, endAngle) {
    if (endAngle - startAngle >= 359.99) {
      // Full circle: two semicircle arcs
      const mid = startAngle + 180;
      const o1 = polar(cx, cy, rOuter, startAngle);
      const o2 = polar(cx, cy, rOuter, mid);
      const i1 = polar(cx, cy, rInner, startAngle);
      const i2 = polar(cx, cy, rInner, mid);
      return [
        'M', o1.x, o1.y,
        'A', rOuter, rOuter, 0, 1, 1, o2.x, o2.y,
        'A', rOuter, rOuter, 0, 1, 1, o1.x, o1.y,
        'M', i1.x, i1.y,
        'A', rInner, rInner, 0, 1, 0, i2.x, i2.y,
        'A', rInner, rInner, 0, 1, 0, i1.x, i1.y,
        'Z',
      ].join(' ');
    }
    const large = endAngle - startAngle > 180 ? 1 : 0;
    const oStart = polar(cx, cy, rOuter, startAngle);
    const oEnd = polar(cx, cy, rOuter, endAngle);
    const iEnd = polar(cx, cy, rInner, endAngle);
    const iStart = polar(cx, cy, rInner, startAngle);
    return [
      'M', oStart.x, oStart.y,
      'A', rOuter, rOuter, 0, large, 1, oEnd.x, oEnd.y,
      'L', iEnd.x, iEnd.y,
      'A', rInner, rInner, 0, large, 0, iStart.x, iStart.y,
      'Z',
    ].join(' ');
  }

  function renderDonut(container, slices, opts) {
    const size = (opts && opts.size) || 220;
    const cx = size / 2;
    const cy = size / 2;
    const rOuter = size * 0.42;
    const rInner = size * 0.26;
    const total = slices.reduce((s, x) => s + x.value, 0) || 1;
    let angle = 0;
    const paths = slices
      .filter((s) => s.value > 0)
      .map((s) => {
        const sweep = (s.value / total) * 360;
        const start = angle;
        const end = angle + sweep;
        angle = end;
        const d = donutSlice(cx, cy, rOuter, rInner, start, end);
        const title = `${s.label}: ${s.value}${s.suffix || ''}`;
        return `<path d="${d}" fill="${s.color}" data-slice="${s.id || ''}" tabindex="0" role="img" aria-label="${title}"><title>${title}</title></path>`;
      })
      .join('');

    const centerLabel = (opts && opts.centerLabel) || '';
    const centerSub = (opts && opts.centerSub) || '';
    container.innerHTML = `
      <svg class="coverage-donut" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="false" role="img" aria-label="${(opts && opts.ariaLabel) || 'Coverage chart'}">
        ${paths}
        <circle cx="${cx}" cy="${cy}" r="${rInner - 2}" fill="#fff"></circle>
        <text x="${cx}" y="${cy - 6}" text-anchor="middle" class="donut-center-label">${centerLabel}</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="donut-center-sub">${centerSub}</text>
      </svg>
    `;
  }

  function renderBrandCoverageChart(root) {
    const counts = CoverageMatrix.brandCoverageCounts();
    const chartEl = root.querySelector('#brandCoverageChart');
    const legendEl = root.querySelector('#brandCoverageLegend');
    if (!chartEl || !legendEl) return;

    // Visualize relative product-type coverage weight (Sonkit full-line vs OEM shares)
    const slices = counts.map((c) => ({
      id: c.id,
      label: c.name,
      value: c.covered,
      color: c.color,
      suffix: ` / ${c.total} types (${c.percent}%)`,
    }));

    renderDonut(chartEl, slices, {
      ariaLabel: 'Brand product-type coverage comparison',
      centerLabel: 'Sonkit',
      centerSub: '100%',
    });

    legendEl.innerHTML = counts
      .map((c) => {
        const badge = c.fullLine
          ? '<span class="coverage-full-badge">100%</span>'
          : `<span class="coverage-pct">${c.percent}%</span>`;
        return `<li class="coverage-legend-item${c.fullLine ? ' is-sonkit' : ''}">
          <span class="swatch" style="background:${c.color}"></span>
          <span class="legend-name">${c.name}</span>
          <span class="legend-count">${c.covered}/${c.total}</span>
          ${badge}
        </li>`;
      })
      .join('');
  }

  function renderProductSupportChart(root, productId) {
    const chartEl = root.querySelector('#productSupportChart');
    const legendEl = root.querySelector('#productSupportLegend');
    const titleEl = root.querySelector('#productSupportTitle');
    if (!chartEl || !legendEl) return;

    const product =
      CoverageMatrix.PRODUCTS.find((p) => p.id === productId) ||
      CoverageMatrix.PRODUCTS[0];
    const makers = CoverageMatrix.manufacturersForProduct(product.id);

    if (titleEl) {
      titleEl.textContent = product.name;
    }

    const slices = makers.map((m) => ({
      id: m.id,
      label: m.name,
      value: 1,
      color: m.color,
      suffix: m.tags && m.tags.length ? ` (${m.tags.join(', ')})` : '',
    }));

    renderDonut(chartEl, slices, {
      ariaLabel: `Manufacturers supporting ${product.name}`,
      centerLabel: String(makers.length),
      centerSub: 'makers',
    });

    legendEl.innerHTML = makers
      .map((m) => {
        const tags =
          m.tags && m.tags.length
            ? `<span class="legend-tags">${m.tags.join(' · ')}</span>`
            : '';
        return `<li class="coverage-legend-item${m.fullLine ? ' is-sonkit' : ''}">
          <span class="swatch" style="background:${m.color}"></span>
          <span class="legend-name">${m.name}</span>
          ${tags}
        </li>`;
      })
      .join('');
  }

  function renderProductPills(root) {
    const pillsEl = root.querySelector('#productTypePills');
    if (!pillsEl) return;

    pillsEl.innerHTML = CoverageMatrix.PRODUCTS.map((p, idx) => {
      const active = idx === 0 ? ' is-active' : '';
      return `<button type="button" class="product-type-pill${active}" data-product-id="${p.id}" aria-pressed="${idx === 0}">${p.shortName}</button>`;
    }).join('');

    pillsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-product-id]');
      if (!btn) return;
      pillsEl.querySelectorAll('.product-type-pill').forEach((el) => {
        el.classList.toggle('is-active', el === btn);
        el.setAttribute('aria-pressed', el === btn ? 'true' : 'false');
      });
      renderProductSupportChart(root, btn.getAttribute('data-product-id'));
    });
  }

  function cellHtml(brandId, cell) {
    if (!cell || !cell.covered) {
      return '<span class="cov-empty" aria-label="Not in verified decoder catalog">—</span>';
    }
    if (brandId === 'sonkit') {
      return '<span class="cov-check cov-sonkit" title="Sonkit full-line">✓</span>';
    }
    const tags =
      cell.tags && cell.tags.length
        ? `<span class="cov-tags">${cell.tags.join(', ')}</span>`
        : '';
    return `<span class="cov-check">✓</span>${tags}`;
  }

  function renderMatrixTable(root) {
    const tableWrap = root.querySelector('#coverageMatrixTable');
    if (!tableWrap) return;

    const brands = CoverageMatrix.BRANDS;
    const head = brands
      .map((b) => {
        const linkAttrs = b.external
          ? `href="${b.href}" target="_blank" rel="noopener"`
          : `href="${b.href}"`;
        const full =
          b.fullLine
            ? '<span class="coverage-full-badge" title="Full-line coverage">100%</span>'
            : '';
        return `<th scope="col" class="brand-col brand-${b.id}">
          <a ${linkAttrs}>${b.short}</a>${full}
        </th>`;
      })
      .join('');

    const rows = CoverageMatrix.PRODUCTS.map((p) => {
      const cells = brands
        .map((b) => {
          const cell = p.coverage[b.id];
          const cls = b.id === 'sonkit' ? ' sonkit-col' : '';
          const coveredCls = cell && cell.covered ? ' is-covered' : ' is-empty';
          return `<td class="cov-cell${cls}${coveredCls}">${cellHtml(b.id, cell)}</td>`;
        })
        .join('');
      return `<tr><th scope="row">${p.name}</th>${cells}</tr>`;
    }).join('');

    tableWrap.innerHTML = `
      <table class="coverage-matrix">
        <thead>
          <tr>
            <th scope="col">Metal Ring Seal Type</th>
            ${head}
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function mount(selector) {
    if (typeof CoverageMatrix === 'undefined') {
      console.warn('CoverageMatrix missing');
      return;
    }
    const root = typeof selector === 'string'
      ? document.querySelector(selector)
      : selector;
    if (!root) return;

    const footnote = root.querySelector('#coverageFootnote');
    if (footnote) footnote.textContent = CoverageMatrix.FOOTNOTE;

    renderMatrixTable(root);
    renderBrandCoverageChart(root);
    renderProductPills(root);
    renderProductSupportChart(root, CoverageMatrix.PRODUCTS[0].id);
  }

  window.CoverageDashboard = { mount };
})();
