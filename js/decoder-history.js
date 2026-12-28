/* Personal lookup history. Reading it never calls the shared query counter or API. */
(function () {
  'use strict';
  const KEY = 'metalseal.recent.v1';
  const LIMIT = 50;
  const brands = { parker:'Parker', htms:'HTMS', technetics:'Technetics', garlock:'Garlock',
    trelleborg:'Trelleborg', eaton:'Eaton', jetseal:'JETSEAL' };
  const valid = row => row && typeof row.brand === 'string' && Object.hasOwn(brands,row.brand)
    && typeof row.code === 'string' && row.code.length <= 160 && /[0-9]/.test(row.code)
    && /^[A-Z0-9Ø()_. /+-]+$/.test(row.code)
    && Number.isSafeInteger(row.at) && row.at > 0 && row.at < 8640000000000000;
  const keyFor = code => code.toUpperCase().replace(/[‐‑‒–—−]/g,'-').replace(/\s+/g,'');
  function createStore(getStorage) {
    let cache = [], temporary = false;
    function read() {
      if (temporary) return cache;
      let raw;
      try { raw = getStorage().getItem(KEY); }
      catch { temporary = true; return cache; }
      try {
        const rows = JSON.parse(raw);
        cache = Array.isArray(rows) ? rows.filter(valid).slice(0,LIMIT) : [];
      } catch { cache = []; }
      return cache;
    }
    function write(rows) {
      cache = rows;
      if (temporary) return;
      try {
        if (rows.length) getStorage().setItem(KEY,JSON.stringify(rows));
        else getStorage().removeItem(KEY);
      } catch { temporary = true; }
    }
    function save(brand,code) {
      if (typeof code !== 'string') return;
      const rows = read();
      const entry = { brand, code:code.trim().toUpperCase(), at:Math.max(Date.now(), (rows[0]?.at || 0)+1) };
      if (!valid(entry)) return;
      const others = rows.filter(r => r.brand !== brand || keyFor(r.code) !== keyFor(entry.code));
      write([entry,...others].slice(0,LIMIT));
    }
    return { read, save, remove:at=>write(read().filter(row=>row.at!==at)), clear:()=>write([]),
      get temporary() { return temporary; } };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createStore, KEY, LIMIT };
    return;
  }

  const strings = {
    en: ['History','Decode history','Last 50 distinct part numbers in this browser. Select one to reopen it.',
      'Search by part number or brand','No successful decodes yet','No matching part numbers','Remove','Clear history',
      'Clear all history in this browser?','Cancel','Clear all','Storage unavailable. Changes last only on this page.','Close'],
    zh: ['历史记录','解码历史','此浏览器保留最近 50 个不同的料号。点击料号即可重新查看。',
      '搜索料号或品牌','还没有成功解码的料号','没有匹配的料号','删除','清空历史记录',
      '要清空此浏览器中的全部解码历史吗？','取消','确认清空','浏览器存储不可用，更改仅在当前页面有效。','关闭'],
    fr: ['Historique','Historique de décodage','Les 50 dernières références distinctes de ce navigateur. Sélectionnez une référence pour la rouvrir.',
      'Rechercher une référence ou une marque','Aucun décodage réussi','Aucune référence trouvée','Supprimer','Effacer l’historique',
      'Effacer tout l’historique de ce navigateur ?','Annuler','Tout effacer','Stockage indisponible. Modifications limitées à cette page.','Fermer'],
    es: ['Historial','Historial de consultas','Las últimas 50 referencias distintas en este navegador. Selecciona una para abrirla.',
      'Buscar referencia o marca','Todavía no hay consultas válidas','Sin resultados','Eliminar','Borrar historial',
      '¿Borrar todo el historial de este navegador?','Cancelar','Borrar todo','Almacenamiento no disponible. Los cambios solo duran en esta página.','Cerrar'],
    ru: ['История','История расшифровок','Последние 50 уникальных артикулов в этом браузере. Выберите артикул для просмотра.',
      'Поиск по артикулу или бренду','Пока нет успешных расшифровок','Нет совпадений','Удалить','Очистить историю',
      'Очистить всю историю в этом браузере?','Отмена','Очистить всё','Хранилище недоступно. Изменения действуют только на этой странице.','Закрыть']
  };
  const store = createStore(() => window.localStorage);
  const path = document.body.dataset.translationFile;
  const icon = d => '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
  const clock = icon('M3 4v5h5M3.6 9a9 9 0 1 1 .2 6M12 7v5l3.3 2');
  const close = icon('M6 6l12 12M6 18L18 6');
  const trash = icon('M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7');
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'history-open';
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.innerHTML = clock + '<span></span>';
  document.querySelector('.mast nav').after(trigger);
  const dialog = document.createElement('dialog');
  dialog.id = 'recent-parts';
  dialog.setAttribute('aria-labelledby','recent-heading');
  dialog.innerHTML = '<div class="recent-top"><div><h2 id="recent-heading"></h2><p></p></div><button class="recent-close">'+close+'</button></div>' +
    '<label class="recent-search">'+icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6')+'<input type="search" autocomplete="off" spellcheck="false"></label>' +
    '<div class="recent-list"></div><div class="recent-bottom"><span role="status"></span><button class="recent-clear"></button></div>' +
    '<div class="recent-confirm" hidden><strong></strong><button class="recent-cancel"></button><button class="recent-yes"></button></div>';
  document.body.append(dialog);
  const get = selector => dialog.querySelector(selector);
  const list = get('.recent-list'), filter = get('input'), clear = get('.recent-clear');
  let lang, text;
  function syncLabel() {
    lang = document.documentElement.lang;
    if (!path) {
      try { lang = window.localStorage.getItem('selectedLanguage') || lang; } catch {}
    }
    if (!Object.hasOwn(strings,lang)) lang = 'en';
    text = strings[lang];
    dialog.lang = trigger.lang = lang;
    trigger.title = trigger.querySelector('span').textContent = text[0];
    trigger.setAttribute('aria-label',text[0]);
    trigger.classList.toggle('has-items',store.read().length > 0);
  }
  function confirmClear(on) {
    get('.recent-confirm').hidden = !on;
    get('.recent-bottom').hidden = on;
    if (on) get('.recent-cancel').focus();
  }
  // Remove the current deep link when its record is deleted. A refresh would
  // otherwise count it as a fresh lookup and immediately recreate the row.
  function forgetLink(row) {
    if (!path || (row && path !== row.brand)) return;
    const url = new URL(location.href);
    const pn = url.searchParams.get('pn');
    if (pn && (!row || keyFor(pn) === keyFor(row.code))) url.searchParams.delete('pn');
    if (url.hash.startsWith('#recent=') && (!row || url.hash === '#recent='+row.at)) url.hash = '';
    if (url.href !== location.href) history.replaceState(history.state,'',url.href);
  }
  function render() {
    const rows = store.read();
    const query = keyFor(filter.value);
    const found = rows.filter(r=>keyFor(r.code).includes(query) || keyFor(brands[r.brand]).includes(query));
    const dates = new Intl.DateTimeFormat(lang,{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'});
    list.replaceChildren();
    for (const row of found) {
      const item = document.createElement('div');
      item.className = 'recent-row';
      const open = document.createElement('a');
      // A browser-local timestamp keeps the original part out of navigation requests.
      open.href = '/' + row.brand + '#recent=' + row.at;
      open.innerHTML = '<code></code><span><b></b><time></time></span>';
      open.querySelector('code').textContent = row.code;
      open.querySelector('b').textContent = brands[row.brand];
      const date = new Date(row.at);
      open.querySelector('time').dateTime = date.toISOString();
      open.querySelector('time').textContent = dates.format(date);
      open.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        dialog.close();
        if (row.brand === path) {
          e.preventDefault();
          history.replaceState(null,'',open.href);
          restore();
        }
      });
      const del = document.createElement('button');
      del.innerHTML = trash;
      del.title = text[6];
      del.setAttribute('aria-label',text[6]+' '+brands[row.brand]+' '+row.code);
      del.onclick = () => {
        const index = Array.from(list.children).indexOf(item);
        store.remove(row.at);
        forgetLink(row);
        syncLabel();
        render();
        (list.children[index]?.querySelector('button') || list.lastElementChild?.querySelector('button') || get('.recent-close')).focus();
      };
      item.append(open,del);
      list.append(item);
    }
    if (!found.length) {
      const empty = document.createElement('p');
      empty.innerHTML = clock + '<span></span>';
      empty.querySelector('span').textContent = text[rows.length ? 5 : 4];
      list.append(empty);
    }
    get('.recent-top p').textContent = store.temporary ? text[11] : text[2];
    get('.recent-bottom span').textContent = (query ? found.length+' / '+rows.length : rows.length+' / '+LIMIT);
    clear.hidden = filter.parentElement.hidden = !rows.length;
    confirmClear(false);
  }
  trigger.onclick = () => {
    syncLabel();
    get('h2').textContent = text[1];
    get('.recent-close').setAttribute('aria-label',text[12]);
    filter.placeholder = text[3];
    filter.setAttribute('aria-label',text[3]);
    filter.value = '';
    clear.textContent = text[7];
    get('.recent-confirm strong').textContent = text[8];
    get('.recent-cancel').textContent = text[9];
    get('.recent-yes').textContent = text[10];
    render();
    dialog.showModal();
    list.scrollTop = 0;
  };
  filter.oninput = () => { render(); list.scrollTop = 0; };
  clear.onclick = () => confirmClear(true);
  get('.recent-cancel').onclick = () => { confirmClear(false); clear.focus(); };
  get('.recent-yes').onclick = () => { store.clear(); forgetLink(); syncLabel(); render(); get('.recent-close').focus(); };
  get('.recent-close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) dialog.close();
  });
  function restore() {
    const match = /^#recent=(\d+)$/.exec(location.hash);
    if (!match || !path || location.search) return;
    const row = store.read().find(r=>r.at===Number(match[1]) && r.brand===path);
    const input = document.querySelector('.input-group input');
    if (!row || !input) return;
    input.value = row.code;
    const decoders = {parker:'decodeParker', htms:'decodeHTMS', garlock:'decodeGarlockUI',
      trelleborg:'decodeTrelleborgUI', technetics:'decodeTechneticsUI', eaton:'decodeEatonUI', jetseal:'decodeJetsealUI'};
    window[decoders[path]]({record:false});
    input.scrollIntoView({block:'center'});
  }
  window.SealHistory = {
    save(brand,code) {
      store.save(brand,code);
      syncLabel();
    }
  };
  window.addEventListener('translationsReady',()=>{ syncLabel(); restore(); },{once:true});
  window.addEventListener('languageChanged',syncLabel);
  window.addEventListener('pageshow',syncLabel);
  window.addEventListener('storage',e=>{
    if (e.key === KEY || e.key === null || e.key === 'selectedLanguage') {
      if (e.key === KEY && e.oldValue) {
        const pn = new URLSearchParams(location.search).get('pn');
        if (!e.newValue || (pn && !store.read().some(r=>r.brand===path && keyFor(r.code)===keyFor(pn)))) forgetLink();
      }
      syncLabel();
      if (dialog.open) render();
    }
  });
  syncLabel();
})();
