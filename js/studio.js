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

    // Add a dedicated Copy button that appears beside #btnConvertSonkit once a Sonkit PN is revealed.
    const sonkitBtn = one('#btnConvertSonkit');
    const sonkitText = one('#sonkitBtnText');
    if (sonkitBtn && sonkitText && !one('#btnCopySonkit')) {
      const COPY_I18N = {
        en: { copy: 'Copy', copied: 'Copied', aria: 'Copy Sonkit part number' },
        zh: { copy: '复制', copied: '已复制', aria: '复制 Sonkit 料号' },
        ru: { copy: 'Копировать', copied: 'Скопировано', aria: 'Копировать номер детали Sonkit' },
        fr: { copy: 'Copier', copied: 'Copié', aria: 'Copier la référence Sonkit' },
        es: { copy: 'Copiar', copied: 'Copiado', aria: 'Copiar referencia Sonkit' }
      };
      const getCopyLabels = () => {
        const raw = (typeof I18n !== 'undefined' && I18n.currentLang) || document.documentElement.lang || 'en';
        return COPY_I18N[String(raw).toLowerCase().slice(0, 2)] || COPY_I18N.en;
      };
      const COPY_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
      const CHECK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

      const row = document.createElement('div');
      row.className = 'sonkit-xref-row';
      sonkitBtn.parentNode.insertBefore(row, sonkitBtn);
      row.appendChild(sonkitBtn);

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.id = 'btnCopySonkit';
      copyBtn.className = 'sonkit-copy-btn';
      copyBtn.hidden = true;
      row.appendChild(copyBtn);

      let resetTimer = null;
      const setCopyState = copied => {
        const labels = getCopyLabels();
        copyBtn.classList.toggle('is-copied', copied);
        copyBtn.setAttribute('aria-label', labels.aria);
        copyBtn.title = labels.aria;
        copyBtn.innerHTML = (copied ? CHECK_SVG : COPY_SVG) + '<span class="sonkit-copy-label">' + (copied ? labels.copied : labels.copy) + '</span>';
      };
      setCopyState(false);

      const flashCopied = () => {
        if (resetTimer) clearTimeout(resetTimer);
        setCopyState(true);
        resetTimer = setTimeout(() => {
          resetTimer = null;
          setCopyState(false);
        }, 1600);
      };

      const copyText = text => {
        if (!text) return Promise.reject(new Error('empty'));
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          return navigator.clipboard.writeText(text);
        }
        return new Promise((resolve, reject) => {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try {
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            if (ok) resolve(); else reject(new Error('copy failed'));
          } catch (err) {
            document.body.removeChild(ta);
            reject(err);
          }
        });
      };

      const isConverted = () => Boolean(window.currentSonkitPN && sonkitText.textContent.trim() === window.currentSonkitPN);
      const syncCopyBtn = () => {
        const active = isConverted();
        copyBtn.hidden = !active;
        if (active) sonkitBtn.setAttribute('data-converted', 'true');
        else {
          sonkitBtn.removeAttribute('data-converted');
          if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }
          setCopyState(false);
        }
      };

      copyBtn.addEventListener('click', () => {
        const pnToCopy = window.currentSonkitPN || sonkitText.textContent.trim();
        if (!pnToCopy) return;
        copyText(pnToCopy).then(flashCopied).catch(err => console.error('Failed to copy Sonkit PN:', err));
      });

      let wasConvertedOnClick = false;
      sonkitBtn.addEventListener('click', () => {
        wasConvertedOnClick = isConverted();
      }, true);
      sonkitBtn.addEventListener('click', () => {
        syncCopyBtn();
        if (wasConvertedOnClick && isConverted()) flashCopied();
        wasConvertedOnClick = false;
      });

      if (typeof MutationObserver !== 'undefined') {
        const observer = new MutationObserver(syncCopyBtn);
        observer.observe(sonkitText, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['data-i18n'] });
      }
      window.addEventListener('translationsReady', () => setCopyState(copyBtn.classList.contains('is-copied')));
      syncCopyBtn();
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
