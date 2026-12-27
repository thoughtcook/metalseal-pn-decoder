/**
 * Metal Ring Seal product coverage matrix.
 *
 * STRICT DATA INTEGRITY: OEM cells come from (1) verified type/series tables in
 * this repo's brand decoders (parker/htms/technetics machined-static/garlock/
 * trelleborg/eaton/jetseal) and (2) catalog-verified Technetics HELICOFLEX® series from
 * official manuals (Helicoflex-EN / TECH_HELICOFLEX brochure) — product-line
 * coverage for the dashboard, distinct from PN-decoder ordering-code support.
 * Sonkit is full-line across every category listed here.
 *
 * Works in browser (script tag) and Node (CommonJS require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CoverageMatrix = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BRANDS = [
    {
      id: 'sonkit',
      name: 'Sonkit',
      short: 'Sonkit',
      href: 'https://www.sonkitsealing.com/',
      color: '#0f766e',
      external: true,
      fullLine: true,
    },
    {
      id: 'parker',
      name: 'Parker',
      short: 'Parker',
      href: '/parker',
      color: '#fdb913',
    },
    {
      id: 'htms',
      name: 'HTMS',
      short: 'HTMS',
      href: '/htms',
      color: '#005ca9',
    },
    {
      id: 'technetics',
      name: 'Technetics',
      short: 'Technetics',
      href: '/technetics',
      color: '#e31b23',
    },
    {
      id: 'garlock',
      name: 'Garlock',
      short: 'Garlock',
      href: '/garlock',
      color: '#16a34a',
    },
    {
      id: 'trelleborg',
      name: 'Trelleborg',
      short: 'Trelleborg',
      href: '/trelleborg',
      color: '#6d28d9',
    },
    {
      id: 'eaton',
      name: 'Eaton',
      short: 'Eaton',
      href: '/eaton',
      color: '#0284c7',
    },
    {
      id: 'jetseal',
      name: 'JETSEAL',
      short: 'JETSEAL',
      href: '/jetseal',
      color: '#4b5563',
    },
  ];

  /**
   * Technetics HELICOFLEX® series verified from official product manuals
   * (not positional PN decoder tables — those remain out of scope for decode).
   */
  const TECHNETICS_HELICOFLEX_SERIES = {
    HN100: 'HELICOFLEX® spring-energized seal (single-jacket / lined configs)',
    HN200: 'HELICOFLEX® spring-energized seal (lined / double-jacket family)',
    HN208: 'HELICOFLEX® double-jacket / inner-lining with compression limiter option',
    HNV100: 'HELICOFLEX® Delta low-load knife-edge seal (HNV 100)',
    HNV200: 'HELICOFLEX® Delta low-load knife-edge seal (HNV 200)',
    HL: 'HELICOFLEX® with internal / built-in compression limiter',
    HLDE: 'HELICOFLEX® compression-limiter variant (HLDE)',
  };

  /**
   * Product rows for the comparison matrix.
   * `sources` documents evidence codes — used by tests.
   * `sourceKind.technetics`: 'decoder' (machined static) | 'helicoflex-manual'
   * `tags` are short UI labels for covered OEM cells.
   */
  const PRODUCTS = [
    {
      id: 'o-ring-plain',
      name: 'Metal O-Ring (Plain / Non-Vented)',
      shortName: 'O-Ring Plain',
      group: 'O-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: true, tags: ['ON', 'OM'] },
        htms: { covered: true, tags: ['OI', 'OE'] },
        technetics: { covered: false },
        garlock: { covered: true, tags: ['NP'] },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        parker: ['ON', 'OM'],
        htms: ['OI', 'OE'],
        garlock: ['NP'],
      },
    },
    {
      id: 'o-ring-vented',
      name: 'Metal O-Ring (Vented / Self-Energized)',
      shortName: 'O-Ring Vented',
      group: 'O-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: true, tags: ['OI', 'OE'] },
        htms: { covered: true, tags: ['OVI', 'OVE'] },
        technetics: { covered: false },
        garlock: { covered: true, tags: ['SE', 'SO', 'SX'] },
        trelleborg: { covered: true, tags: ['MOV', 'MOW'] },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        parker: ['OI', 'OE'],
        htms: ['OVI', 'OVE'],
        garlock: ['SE', 'SO', 'SX'],
        trelleborg: ['MOV', 'MOW'],
      },
    },
    {
      id: 'o-ring-filled',
      name: 'Metal O-Ring (Gas / Pressure Filled)',
      shortName: 'O-Ring Filled',
      group: 'O-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: true, tags: ['OP', 'OR'] },
        htms: { covered: true, tags: ['OGI', 'OGE'] },
        technetics: { covered: false },
        garlock: { covered: true, tags: ['PF'] },
        trelleborg: { covered: true, tags: ['MOT'] },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        parker: ['OP', 'OR'],
        htms: ['OGI', 'OGE'],
        garlock: ['PF'],
        trelleborg: ['MOT'],
      },
    },
    {
      id: 'o-ring-spring',
      name: 'Spring-Energized O-Ring',
      shortName: 'Spring O-Ring',
      group: 'O-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: false },
        htms: { covered: true, tags: ['OSI', 'OSE'] },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        htms: ['OSI', 'OSE'],
      },
    },
    {
      id: 'c-ring-face',
      name: 'Metal C-Ring (Internal / External Face)',
      shortName: 'C-Ring Face',
      group: 'C-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: true, tags: ['CI', 'CE'] },
        htms: { covered: true, tags: ['CI', 'CE'] },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: true, tags: ['MCX', 'MCY'] },
        eaton: { covered: true, tags: ['61', '63'] },
        jetseal: { covered: true, tags: ['CI', 'CE'] },
      },
      sources: {
        parker: ['CI', 'CE'],
        htms: ['CI', 'CE'],
        trelleborg: ['MCX', 'MCY'],
        eaton: ['61', '63'],
        jetseal: ['CI', 'CE'],
      },
    },
    {
      id: 'c-ring-axial',
      name: 'Metal C-Ring (Axial / Radial)',
      shortName: 'C-Ring Axial/Radial',
      group: 'C-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: true, tags: ['CA'] },
        htms: { covered: true, tags: ['CA'] },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: true, tags: ['62'] },
        jetseal: { covered: true, tags: ['CA'] },
      },
      sources: {
        parker: ['CA'],
        htms: ['CA'],
        eaton: ['62'],
        jetseal: ['CA'],
      },
    },
    {
      id: 'c-ring-spring',
      name: 'Spring-Energized C-Ring',
      shortName: 'Spring C-Ring',
      group: 'C-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: true, tags: ['SI', 'SE'] },
        htms: { covered: true, tags: ['CSI', 'CSE', 'CSA'] },
        technetics: { covered: true, tags: ['HN100', 'HN200'] },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        parker: ['SI', 'SE'],
        htms: ['CSI', 'CSE', 'CSA'],
        technetics: ['HN100', 'HN200'],
      },
      sourceKind: { technetics: 'helicoflex-manual' },
    },
    {
      id: 'c-ring-jacketed',
      name: 'Jacketed Spring-Energized C-Ring',
      shortName: 'Jacketed C-Ring',
      group: 'C-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: false },
        htms: { covered: true, tags: ['JCE'] },
        technetics: { covered: true, tags: ['HN200', 'HN208 (2-layer)'] },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        htms: ['JCE'],
        technetics: ['HN200', 'HN208'],
      },
      sourceKind: { technetics: 'helicoflex-manual' },
    },
    {
      id: 'c-ring-knife-hnv',
      name: 'Knife-Edge / Delta Spring-Energized C-Ring (HNV)',
      shortName: 'Knife-Edge HNV',
      group: 'C-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['HNV'] },
        parker: { covered: false },
        htms: { covered: false },
        technetics: { covered: true, tags: ['HNV 100', 'HNV 200'] },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        technetics: ['HNV100', 'HNV200'],
      },
      sourceKind: { technetics: 'helicoflex-manual' },
    },
    {
      id: 'c-ring-limiter',
      name: 'Spring-Energized C-Ring with Compression Limiter',
      shortName: 'Limiter C-Ring',
      group: 'C-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: false },
        htms: { covered: false },
        technetics: { covered: true, tags: ['HL', 'HLDE', 'HN208'] },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        technetics: ['HL', 'HLDE', 'HN208'],
      },
      sourceKind: { technetics: 'helicoflex-manual' },
    },
    {
      id: 'e-w-seal',
      name: 'Metal E-Ring / W-Seal',
      shortName: 'E-Ring / W-Seal',
      group: 'E / W',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: true, tags: ['EI', 'EE'] },
        htms: { covered: false },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: true, tags: ['66–69'] },
        jetseal: { covered: true, tags: ['EI', 'EE', 'HI', 'HE', 'WI', 'WE'] },
      },
      sources: {
        parker: ['EI', 'EE'],
        eaton: ['66', '67', '68', '69'],
        jetseal: ['EI', 'EE', 'HI', 'HE', 'WI', 'WE'],
      },
    },
    {
      id: 'u-ring',
      name: 'Metal U-Ring',
      shortName: 'U-Ring',
      group: 'U-Ring',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: true, tags: ['UI', 'UE'] },
        htms: { covered: false },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        parker: ['UI', 'UE'],
      },
    },
    {
      id: 'wire-ring',
      name: 'Metal Wire Ring',
      shortName: 'Wire Ring',
      group: 'Wire',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: true, tags: ['WI', 'WE'] },
        htms: { covered: false },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        parker: ['WI', 'WE'],
      },
    },
    {
      id: 'boss-seal',
      name: 'Metal Boss Seal / Boss C-Seal',
      shortName: 'Boss Seal',
      group: 'Boss',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: false },
        htms: { covered: false },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: true, tags: ['80'] },
        jetseal: { covered: false },
      },
      sources: {
        eaton: ['80'],
      },
    },

    {
      id: 'v-seal',
      name: 'Metal V-Seal',
      shortName: 'V-Seal',
      group: 'V-Seal',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: false },
        htms: { covered: false },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: true, tags: ['VI', 'VE'] },
      },
      sources: {
        jetseal: ['VI', 'VE'],
      },
    },
    {
      id: 'omega-seal',
      name: 'Metal Omega Seal',
      shortName: 'Omega Seal',
      group: 'Omega',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: false },
        htms: { covered: false },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: true, tags: ['MI', 'ME'] },
      },
      sources: {
        jetseal: ['MI', 'ME'],
      },
    },
    {
      id: 'machined-static',
      name: 'Machined Static Metal Seal',
      shortName: 'Machined Static',
      group: 'Machined',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: false },
        htms: { covered: false },
        technetics: {
          covered: true,
          tags: ['1100', '8100/01', '9100/01', '9200/01', '9300/01'],
        },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        technetics: [
          '1100',
          '8100',
          '8101',
          '9100',
          '9101',
          '9200',
          '9201',
          '9300',
          '9301',
        ],
      },
      sourceKind: { technetics: 'decoder' },
    },
    {
      id: 'specialty-radial',
      name: 'Specialty Radial (Oysterseal® / Commaseal®)',
      shortName: 'Specialty Radial',
      group: 'Specialty',
      coverage: {
        sonkit: { covered: true, tags: ['Full-line'] },
        parker: { covered: false },
        htms: { covered: true, tags: ['YI', 'YE', 'COI', 'COE'] },
        technetics: { covered: false },
        garlock: { covered: false },
        trelleborg: { covered: false },
        eaton: { covered: false },
        jetseal: { covered: false },
      },
      sources: {
        htms: ['YI', 'YE', 'COI', 'COE'],
      },
    },
  ];

  const FOOTNOTE =
    'Based on verified official manufacturer catalogs (including Technetics HELICOFLEX® manuals & our 7 OEM decoders); Sonkit manufactures full-line resilient metal ring seals across all categories.';

  function oemBrandIds() {
    return BRANDS.filter((b) => b.id !== 'sonkit').map((b) => b.id);
  }

  function brandCoverageCounts() {
    return BRANDS.map((brand) => {
      const covered = PRODUCTS.filter(
        (p) => p.coverage[brand.id] && p.coverage[brand.id].covered
      ).length;
      return {
        id: brand.id,
        name: brand.name,
        color: brand.color,
        covered,
        total: PRODUCTS.length,
        percent: Math.round((covered / PRODUCTS.length) * 100),
        fullLine: !!brand.fullLine,
      };
    });
  }

  function manufacturersForProduct(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return [];
    return BRANDS.filter(
      (b) => product.coverage[b.id] && product.coverage[b.id].covered
    ).map((b) => ({
      id: b.id,
      name: b.name,
      color: b.color,
      tags: (product.coverage[b.id].tags || []).slice(),
      fullLine: !!b.fullLine,
    }));
  }

  function isSonkitFullLine() {
    return PRODUCTS.every(
      (p) => p.coverage.sonkit && p.coverage.sonkit.covered === true
    );
  }

  return {
    BRANDS,
    PRODUCTS,
    FOOTNOTE,
    TECHNETICS_HELICOFLEX_SERIES,
    oemBrandIds,
    brandCoverageCounts,
    manufacturersForProduct,
    isSonkitFullLine,
  };
});
