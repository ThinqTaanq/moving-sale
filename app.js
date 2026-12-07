(function () {
  'use strict';

  const STATUS_LABEL = { available: 'Available', reserved: 'Reserved', sold: 'Sold' };
  const STATUS_ORDER = { available: 0, reserved: 1, sold: 2 };
  const money = (n, cents) => new Intl.NumberFormat('en-NZ', {
    style: 'currency', currency: 'NZD',
    minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0,
  }).format(n);

  let items = [];
  let settings = {};
  let filter = 'open';
  // Current photo gallery in the open item: step(+1) / step(-1) move through it.
  let gallery = { index: 0, count: 0, show: null };
  function step(delta) {
    if (gallery.count < 2 || !gallery.show) return;
    gallery.show((gallery.index + delta + gallery.count) % gallery.count);
  }

  const $ = (id) => document.getElementById(id);

  // Small DOM helper: text always goes through textContent, so nothing typed in the admin can inject HTML.
  function el(tag, props, children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'text') node.textContent = v;
      else if (k === 'class') node.className = v;
      else node.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach((c) => c && node.append(c));
    return node;
  }

  function slugify(s) {
    return String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-');
  }

  function priceText(item) {
    const p = Number(item.price);
    if (!p) return 'Free';
    return money(p, p % 1 !== 0) + (item.negotiable ? ' ono' : '');
  }

  function status(item) {
    return STATUS_LABEL[item.status] ? item.status : 'available';
  }

  function badge(item) {
    const s = status(item);
    return el('span', { class: 'badge ' + s, text: STATUS_LABEL[s] });
  }

  async function loadJSON(path) {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(path + ' ' + res.status);
    return res.json();
  }

  async function init() {
    try {
      const [itemData, settingData] = await Promise.all([loadJSON('data/items.json'), loadJSON('data/settings.json')]);
      settings = settingData || {};
      const seen = {};
      items = (itemData.items || []).filter((it) => it && it.title).map((it) => {
        let id = slugify(it.title) || 'item';
        if (seen[id]) id += '-' + (++seen[id]); else seen[id] = 1;
        return Object.assign({}, it, { id, photos: (it.photos || []).filter(Boolean).map((p) => (/^https?:/.test(p) ? p : String(p).replace(/^\/+/, ''))) });
      });
    } catch (err) {
      console.error(err);
      $('empty').hidden = false;
      $('empty').textContent = 'Could not load the listings. Please refresh.';
      return;
    }
    renderHeader();
    renderGrid();
    bindUI();
    openFromHash();
  }

  function renderHeader() {
    if (settings.title) { $('sale-title').textContent = settings.title; document.title = settings.title; }
    $('sale-intro').textContent = settings.intro || '';
    const facts = $('sale-facts');
    facts.replaceChildren();
    [
      settings.area && '📍 ' + settings.area,
      settings.pickup && '🚚 ' + settings.pickup,
      settings.payment && '💵 ' + settings.payment,
      settings.deadline && '📅 ' + settings.deadline,
    ].filter(Boolean).forEach((t) => facts.append(el('li', { text: t })));
  }

  function hasContact() {
    return Boolean(settings.whatsapp || settings.sms || settings.email);
  }

  function visibleItems() {
    return items
      .filter((it) => filter === 'all' || status(it) !== 'sold')
      .sort((a, b) => STATUS_ORDER[status(a)] - STATUS_ORDER[status(b)]);
  }

  function renderGrid() {
    const list = visibleItems();
    const grid = $('grid');
    grid.replaceChildren();
    list.forEach((item) => {
      const s = status(item);
      const thumb = el('div', { class: 'thumb' }, [
        item.photos[0]
          ? el('img', { src: item.photos[0], alt: item.title, loading: 'lazy' })
          : el('span', { class: 'no-photo', text: 'No photo yet' }),
        s !== 'available' ? badge(item) : null,
        item.photos.length > 1 ? el('span', { class: 'photo-count', text: item.photos.length + ' photos' }) : null,
      ]);
      const sub = [item.condition, item.dimensions].filter(Boolean).join(' · ');
      const card = el('button', { type: 'button', class: 'card' + (s === 'sold' ? ' is-sold' : ''), 'data-id': item.id }, [
        thumb,
        el('div', { class: 'card-body' }, [
          el('h3', { class: 'card-title', text: item.title }),
          el('p', { class: 'card-price', text: priceText(item) }),
          sub ? el('p', { class: 'card-sub', text: sub }) : null,
        ]),
      ]);
      grid.append(el('li', {}, [card]));
    });
    const open = items.filter((it) => status(it) !== 'sold').length;
    const sold = items.length - open;
    $('count').textContent = items.length
      ? open + ' for sale' + (sold ? ' · ' + sold + ' sold' : '')
      : '';
    $('empty').hidden = list.length > 0;
    if (!list.length && items.length) $('empty').textContent = 'Everything has sold. Thanks, everyone!';
  }

  function contactLinks(item) {
    const msg = 'Hi! Is the "' + item.title + '" (' + priceText(item) + ') from your moving sale still available?';
    const links = [];
    const wa = String(settings.whatsapp || '').replace(/\D/g, '');
    if (wa) links.push(el('a', { class: 'btn whatsapp', href: 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener', text: 'Message on WhatsApp' }));
    const sms = String(settings.sms || '').replace(/[^\d+]/g, '');
    // "?&body=" works on both iPhone and Android.
    if (sms) links.push(el('a', { class: 'btn', href: 'sms:' + sms + '?&body=' + encodeURIComponent(msg), text: 'Send a text' }));
    if (settings.email) {
      const href = 'mailto:' + settings.email.trim() + '?subject=' + encodeURIComponent('Moving sale: ' + item.title) + '&body=' + encodeURIComponent(msg);
      links.push(el('a', { class: 'btn', href, text: 'Email' }));
    }
    return links;
  }

  function openItem(id) {
    const item = items.find((it) => it.id === id);
    if (!item) return;
    const s = status(item);

    const photo = $('detail-photo');
    const thumbs = $('detail-thumbs');
    thumbs.replaceChildren();
    const show = (i) => {
      photo.src = item.photos[i];
      photo.alt = item.title + (item.photos.length > 1 ? ' (photo ' + (i + 1) + ' of ' + item.photos.length + ')' : '');
      thumbs.querySelectorAll('button').forEach((b, j) => {
        b.setAttribute('aria-current', String(i === j));
        if (i === j) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
      gallery.index = i;
      $('photo-pos').textContent = (i + 1) + ' / ' + item.photos.length;
    };
    gallery = { index: 0, count: item.photos.length, show };
    const many = item.photos.length > 1;
    $('photo-prev').hidden = !many;
    $('photo-next').hidden = !many;
    $('photo-pos').hidden = !many;
    if (item.photos.length) {
      photo.hidden = false;
      if (item.photos.length > 1) {
        item.photos.forEach((src, i) => {
          const b = el('button', { type: 'button', 'aria-label': 'Photo ' + (i + 1) }, [el('img', { src, alt: '' })]);
          b.addEventListener('click', () => show(i));
          thumbs.append(b);
        });
      }
      show(0);
    } else {
      photo.hidden = true;
      photo.removeAttribute('src');
    }

    $('detail-status').replaceWith(Object.assign(badge(item), { id: 'detail-status' }));
    $('detail-title').textContent = item.title;
    $('detail-price').textContent = priceText(item);

    const meta = $('detail-meta');
    meta.replaceChildren();
    [['Condition', item.condition], ['Size', item.dimensions]].forEach(([k, v]) => {
      if (v) meta.append(el('dt', { text: k }), el('dd', { text: v }));
    });
    $('detail-desc').textContent = item.description || '';

    const contact = $('detail-contact');
    contact.replaceChildren();
    if (s === 'sold') {
      contact.append(el('p', { text: 'This one has found a new home.' }));
    } else {
      const links = contactLinks(item);
      if (s === 'reserved') contact.append(el('p', { text: 'Someone has dibs on this, but get in touch to go on the backup list.' }));
      else if (links.length) contact.append(el('p', { text: 'Interested? Your message will mention this item.' }));
      if (!links.length) contact.append(el('p', { text: 'Contact details coming soon.' }));
      links.forEach((a) => contact.append(a));
    }

    const dlg = $('detail');
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    history.replaceState(null, '', '#' + item.id);
  }

  function closeItem() {
    const dlg = $('detail');
    if (dlg.open) dlg.close();
  }

  function openFromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) openItem(id);
  }

  function bindUI() {
    $('grid').addEventListener('click', (e) => {
      const card = e.target.closest('.card');
      if (card) openItem(card.dataset.id);
    });
    document.querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        filter = chip.dataset.filter;
        document.querySelectorAll('.chip').forEach((c) => {
          const on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        renderGrid();
      });
    });
    const dlg = $('detail');
    $('detail-close').addEventListener('click', closeItem);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) closeItem(); });
    dlg.addEventListener('close', () => history.replaceState(null, '', location.pathname + location.search));
    $('photo-prev').addEventListener('click', () => step(-1));
    $('photo-next').addEventListener('click', () => step(1));
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    // Swipe left/right on the photo (phones).
    let touchX = null;
    const main = $('gallery-main');
    main.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    main.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
    });
    window.addEventListener('hashchange', openFromHash);
  }

  init();
})();
