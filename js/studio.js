/* Route recognizable families. Each original catalog decoder validates the actual fields. */
(function () {
  'use strict';
  const formats = {
    parker: /^[EM](?:[CSEUW][IE]|CA|O[INPEMR])-\d{5,7}-/,
    htms: /^(?:C[IEA]|CS[IEA]|O[VGS]?[IE]|Y[IE]|JCE|CO[IE])-\d+-/,
    technetics: /^(?:1100|810[01]|9[123]0[01])-\d+-/,
    garlock: /^U[A-Z0-9]\d{3}-\d{5}/,
    trelleborg: /^(?:MO[TVW]|MC[XY])[A-P][GRLS]\d{4}/,
    eaton: /^(?:6[123]\d[ABRS][A-Z0-9][0-9A-ZØ]|80[A-Z0-9]{3}[0-9A-ZØ]|6[6789]\d-[9W][0OØ])-\d{4}-C$/,
    jetseal: /^J\s*[A-Z]{2}\s*\d{5}-\d{6}/
  };
  function normalize(value) {
    return value.trim().toUpperCase().replace(/[‐‑‒–—−]/g, '-').replace(/\s*-\s*/g,'-').replace(/\s+/g,' ');
  }
  function detect(code) {
    const hits = Object.keys(formats).filter(brand => formats[brand].test(code));
    return hits.length === 1 ? hits[0] : null;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { normalize, detect };
    return;
  }

  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const toggle = one('.toggle-menu');
  function menu(open) {
    one('.mast').classList.toggle('expanded',open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', e => { if (!toggle.contains(e.target)) menu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && one('.mast.expanded')) { menu(false); toggle.focus(); }
  });
  if (!one('#lookup')) {
    for (const link of all('.example-link')) {
      link.setAttribute('role','button');
      link.tabIndex = 0;
      link.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); link.click(); }
      });
    }
    const input = one('.input-group input');
    if (input) {
      input.setAttribute('aria-label',one('h1').textContent);
      input.setAttribute('spellcheck','false');
    }
    return;
  }

  const pn = one('#pn'), status = one('#resolution'), choices = one('#choices');
  const fallbackBrands = [
    { id: 'parker', label: 'Parker' },
    { id: 'htms', label: 'HTMS' },
    { id: 'technetics', label: 'Technetics' },
    { id: 'garlock', label: 'Garlock' },
    { id: 'trelleborg', label: 'Trelleborg' },
    { id: 'eaton', label: 'Eaton' },
    { id: 'jetseal', label: 'JETSEAL' }
  ];
  function listBrands() {
    const scoreLinks = all('#brandScoreboard a[data-brand]');
    if (scoreLinks.length) {
      return scoreLinks.map(el => ({
        id: el.dataset.brand,
        label: (el.querySelector('.brand-score-name') || el).textContent.trim()
      }));
    }
    return fallbackBrands;
  }
  function clear() {
    status.textContent = '';
    choices.hidden = true;
    choices.replaceChildren();
  }
  pn.addEventListener('input',clear);
  const destination = (brand,code) => '/' + brand + '?pn=' + encodeURIComponent(code);
  one('#lookup').addEventListener('submit', e => {
    e.preventDefault();
    clear();
    const code = normalize(pn.value);
    if (!/^[A-Z0-9Ø()_. /+-]+$/.test(code) || !/[A-Z0-9]/.test(code)) {
      status.textContent = 'Enter a part number using the characters printed in the catalog.';
      pn.focus();
      return;
    }
    pn.value = code;
    const brand = detect(code);
    if (brand) {
      window.location.assign(destination(brand,code));
      return;
    }
    status.textContent = 'No unique format match. Check the code or choose its manufacturer to continue.';
    for (const item of listBrands()) {
      const a = document.createElement('a');
      a.textContent = item.label;
      a.href = destination(item.id,code);
      choices.append(a);
    }
    choices.hidden = false;
  });
  all('.try button').forEach(button => button.onclick = () => {
    pn.value = button.textContent;
    one('#lookup').requestSubmit();
  });

  const views = ['C-ring detail','Cutaway','Full ring'];
  const images = all('#object img');
  let current = 0;
  all('.instrument button').forEach((button,i) => {
    button.onclick = () => {
      current = (current + (i ? 1 : -1) + images.length) % images.length;
      images.forEach((img,n) => img.hidden = current !== n);
      one('#object').classList.toggle('other',current !== 0);
      one('figcaption b').textContent = '0' + (current + 1) + ' / 03';
      one('figcaption span').textContent = views[current];
    };
  });
  all('#segments button').forEach(button => {
    button.onclick = () => {
      one('#segments [aria-pressed="true"]').setAttribute('aria-pressed','false');
      button.setAttribute('aria-pressed','true');
      one('.reading strong').textContent = button.dataset.title;
      one('.reading span').textContent = button.dataset.note;
    };
  });

  all('.resources details').forEach(details => {
    const summary = details.querySelector('summary');
    if (!summary) return;
    const syncExpanded = () => summary.setAttribute('aria-expanded', String(details.open));
    syncExpanded();
    details.addEventListener('toggle', syncExpanded);
  });

  const dialog = one('#request');
  one('#review').onclick = () => {
    if (pn.value.trim()) one('#part').value = pn.value.trim();
    dialog.showModal();
  };
  one('#request .x').onclick = () => dialog.close();
  one('#draft').onsubmit = e => {
    e.preventDefault();
    const part = one('#part').value.trim();
    if (!part) return one('#part').focus();
    const details = one('#draft textarea').value.trim();
    const body = 'Hello Johnny,\n\nPlease review this metal seal for my application.\n\nPart number or type: ' +
      part + (details ? '\nApplication: ' + details : '') + '\n\nPlease let me know what further information you need.';
    window.location.href = 'mailto:johnny@sonkit.cn?subject=' + encodeURIComponent('Metal seal review — ' + part) +
      '&body=' + encodeURIComponent(body);
  };
})();
