/* ============================================================
   Titan3D – App Logic (v2)
   + Mega menu, mobile bottom nav/sheet, PWA registration
   + products.json with built-in fallback
   ============================================================ */

(function () {
  'use strict';

  const WHATSAPP_NUMBER = '989017375373';
  const STORAGE = { cart: 'titan3d_cart', favs: 'titan3d_favs', theme: 'titan3d_theme' };

  let products = [];
  let cart = loadJSON(STORAGE.cart, {});
  let favs = loadJSON(STORAGE.favs, []);
  let activeCategory = 'all';
  let searchQuery = '';
  let sortMode = 'featured';

  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  function loadJSON(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  function toFaNum(n) { return String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]); }
  function formatPrice(n) { if (n == null) return 'استعلام قیمت'; return toFaNum(n.toLocaleString('en-US')) + ' تومان'; }
  function productImage(p) { return p.image ? `assets/images/${p.image}` : ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  // Toast
  const toastStack = $('#toastStack');
  function toast(msg, type = 'ok') {
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.textContent = msg;
    toastStack.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(10px)'; setTimeout(() => el.remove(), 300); }, 2400);
  }

  // Welcome popup: show once per browser unless storage is unavailable.
  const welcomeModal = $('#welcomeModal');
  function closeWelcome() { welcomeModal.classList.remove('is-open'); welcomeModal.setAttribute('aria-hidden','true'); }
  $$('[data-close-welcome]').forEach(el => el.addEventListener('click', () => { try { sessionStorage.setItem('titan3d_welcome_seen','1'); } catch {} closeWelcome(); }));
  if (welcomeModal) {
    let seen = false; try { seen = sessionStorage.getItem('titan3d_welcome_seen') === '1'; } catch {}
    if (!seen) setTimeout(() => { welcomeModal.classList.add('is-open'); welcomeModal.setAttribute('aria-hidden','false'); }, 450);
  }

  // Theme
  function applyTheme(t) { document.documentElement.setAttribute('data-theme', t); saveJSON(STORAGE.theme, t); }
  function initTheme() {
    const saved = loadJSON(STORAGE.theme, null);
    if (saved === 'light' || saved === 'dark') applyTheme(saved);
    else {
      const light = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
      applyTheme(light ? 'light' : 'dark');
    }
  }
  $('#themeToggle').addEventListener('click', () => {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  // Header scroll
  const header = $('#header');
  window.addEventListener('scroll', () => header.classList.toggle('is-scrolled', window.scrollY > 10), { passive: true });

  // ===== Mega menu =====
  const megaTrigger = $('#megaTrigger');
  const megaBtn = $('.nav__link--mega', megaTrigger);
  let megaTimer;
  function openMega() {
    clearTimeout(megaTimer);
    megaTrigger.classList.add('is-open');
    megaBtn.setAttribute('aria-expanded', 'true');
  }
  function closeMega() {
    megaTrigger.classList.remove('is-open');
    megaBtn.setAttribute('aria-expanded', 'false');
  }
  megaTrigger.addEventListener('mouseenter', openMega);
  megaTrigger.addEventListener('mouseleave', () => { megaTimer = setTimeout(closeMega, 150); });
  megaBtn.addEventListener('click', e => {
    e.preventDefault();
    megaTrigger.classList.contains('is-open') ? closeMega() : openMega();
  });
  document.addEventListener('click', e => { if (!megaTrigger.contains(e.target)) closeMega(); });

  // Mega menu category links
  $$('[data-cat-link]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    activeCategory = a.dataset.catLink;
    closeMega();
    closeMobileSheet();
    renderFilters();
    renderProducts();
    document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
  }));

  // ===== Mobile sheet =====
  const mobileSheet = $('#mobileSheet');
  function openMobileSheet() { mobileSheet.classList.add('is-open'); mobileSheet.setAttribute('aria-hidden', 'false'); }
  function closeMobileSheet() { mobileSheet.classList.remove('is-open'); mobileSheet.setAttribute('aria-hidden', 'true'); }

  $$('[data-close-sheet]').forEach(el => el.addEventListener('click', closeMobileSheet));

  // Bottom nav active state
  $$('.bottom-nav__item[data-nav]').forEach(a => { a.addEventListener('click', () => { $$('.bottom-nav__item').forEach(x => x.classList.remove('is-active')); a.classList.add('is-active'); }); });
  $('#mobileMegaBtn').addEventListener('click', () => { openMobileSheet(); $$('.bottom-nav__item').forEach(x => x.classList.remove('is-active')); $('#mobileMegaBtn').classList.add('is-active'); });
  $('#bottomCart').addEventListener('click', e => { e.preventDefault(); renderCart(); openDrawer(cartDrawer); });
  $('#bottomFav').addEventListener('click', e => { e.preventDefault(); renderFavDrawer(); openDrawer(favDrawer); });

  // ===== Products =====
  const FALLBACK_PRODUCTS = [
    { id:"p1", name:"فیگور اژدهای چاپ سه‌بعدی", nameEn:"3D Printed Dragon Figure", category:"figures", categoryLabel:"فیگورهای چاپ سه‌بعدی", description:"فیگور اژدهای کلکسیونی با جزئیات بالا، مناسب دکور و هدیه.", price:850000, oldPrice:1100000, image:"p1.jpg", emoji:"🐉", badge:"پرفروش", featured:true, isNew:false, inquiry:false, colors:["مشکی","قرمز","طلایی"], dimensions:"۲۰×۱۵×۱۰ سانتی‌متر", material:"PLA+", availability:"موجود", model3d:null },
    { id:"p2", name:"اژدهای فلکسی مفصل‌دار", nameEn:"Articulated Flexi Dragon", category:"figures", categoryLabel:"فیگورهای چاپ سه‌بعدی", description:"اژدهای مفصل‌دار چاپ سه‌بعدی که کامل حرکت می‌کند.", price:420000, oldPrice:550000, image:"p2.jpg", emoji:"🐲", badge:"جدید", featured:true, isNew:true, inquiry:false, colors:["سبز","آبی","مشکی"], dimensions:"۳۰ سانتی‌متر", material:"PLA", availability:"موجود", model3d:null },
    { id:"p3", name:"استند دسته بازی", nameEn:"Gaming Controller Stand", category:"gaming", categoryLabel:"اکسسوری گیمینگ", description:"استند اختصاصی برای دسته‌های PS5، Xbox و PC.", price:320000, oldPrice:null, image:"p3.jpg", emoji:"🎮", badge:null, featured:true, isNew:false, inquiry:false, colors:["مشکی","سفید"], dimensions:"۱۵×۱۰×۸ سانتی‌متر", material:"PETG", availability:"موجود", model3d:null },
    { id:"p4", name:"جاکلیدی اسم سفارشی", nameEn:"Custom Name Keychain", category:"keychains", categoryLabel:"جاکلیدی", description:"جاکلیدی با اسم یا لوگوی دلخواه شما.", price:95000, oldPrice:130000, image:"p4.jpg", emoji:"🔑", badge:"پرفروش", featured:false, isNew:false, inquiry:false, colors:["مشکی","سفید","قرمز"], dimensions:"۶×۳ سانتی‌متر", material:"PLA", availability:"سفارشی‌سازی ۲ روزه", model3d:null },
    { id:"p5", name:"نگهدارنده هدفون", nameEn:"Headphone Holder", category:"tools", categoryLabel:"ابزار کاربردی", description:"نگهدارنده رومیزی هدفون با طراحی مینیمال.", price:280000, oldPrice:null, image:"p5.jpg", emoji:"🎧", badge:null, featured:false, isNew:false, inquiry:false, colors:["مشکی","خاکستری"], dimensions:"۲۵×۱۲ سانتی‌متر", material:"PLA+", availability:"موجود", model3d:null },
    { id:"p6", name:"چراغ ماه دکوری", nameEn:"Decorative Moon Lamp", category:"decor", categoryLabel:"دکوراسیون خانه", description:"چراغ ماه با بافت واقعی و نور گرم قابل تنظیم.", price:650000, oldPrice:850000, image:"p6.jpg", emoji:"🌙", badge:"ویژه", featured:true, isNew:false, inquiry:false, colors:["سفید"], dimensions:"قطر ۱۵ سانتی‌متر", material:"PLA + LED", availability:"موجود", model3d:null },
    { id:"p7", name:"سازمان‌دهنده کابل", nameEn:"Desk Cable Organizer", category:"tools", categoryLabel:"ابزار کاربردی", description:"نگهدارنده کابل‌های شارژ و هدفون.", price:120000, oldPrice:null, image:"p7.jpg", emoji:"🔌", badge:null, featured:false, isNew:false, inquiry:false, colors:["مشکی","سفید"], dimensions:"۱۰×۵ سانتی‌متر", material:"PLA", availability:"موجود", model3d:null },
    { id:"p8", name:"فیگور مینیاتوری کلکسیونی", nameEn:"Miniature Figures", category:"figures", categoryLabel:"فیگورهای چاپ سه‌بعدی", description:"ست فیگورهای مینیاتوری با جزئیات بالا.", price:380000, oldPrice:480000, image:"p8.jpg", emoji:"🗿", badge:"محدود", featured:false, isNew:true, inquiry:false, colors:["خاکستری","سفید"], dimensions:"۱۰ سانتی‌متر", material:"رزین", availability:"موجود محدود", model3d:null },
    { id:"p9", name:"اکسسوری مکانیکی", nameEn:"Mechanical Desk Accessories", category:"special", categoryLabel:"محصولات ویژه", description:"مجموعه اکسسوری‌های مکانیکی چاپ سه‌بعدی.", price:450000, oldPrice:null, image:"p9.jpg", emoji:"⚙️", badge:null, featured:false, isNew:false, inquiry:false, colors:["مشکی","نقره‌ای"], dimensions:"متغیر", material:"PETG", availability:"موجود", model3d:null },
    { id:"p10", name:"قطعه سفارشی چاپ سه‌بعدی", nameEn:"Custom Parts", category:"custom", categoryLabel:"چاپ سفارشی", description:"ارسال فایل خود و دریافت قطعه چاپ‌شده.", price:null, oldPrice:null, image:"p10.jpg", emoji:"🛠️", badge:null, featured:false, isNew:false, inquiry:true, colors:[], dimensions:"بر اساس سفارش", material:"انتخابی", availability:"استعلامی", model3d:null },
    { id:"p11", name:"قرقره فیلامنت PLA+", nameEn:"PLA+ Filament", category:"filament", categoryLabel:"فیلامنت و مواد", description:"قرقره فیلامنت PLA+ با کیفیت بالا.", price:520000, oldPrice:null, image:"p11.jpg", emoji:"🧵", badge:null, featured:false, isNew:false, inquiry:false, colors:["مشکی","سفید","قرمز"], dimensions:"۱ کیلوگرم", material:"PLA+", availability:"موجود", model3d:null },
    { id:"p12", name:"اکسسوری پرینتر سه‌بعدی", nameEn:"Printer Accessories", category:"printer", categoryLabel:"لوازم پرینتر", description:"نازل، فن‌داکت، نگهدارنده اسپول و...", price:180000, oldPrice:null, image:"p12.jpg", emoji:"🖨️", badge:null, featured:false, isNew:false, inquiry:false, colors:["مشکی"], dimensions:"متغیر", material:"PETG", availability:"موجود", model3d:null }
  ];

  async function loadProducts() {
    try {
      const res = await fetch('products.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!Array.isArray(data) || !data.length) throw new Error('Invalid JSON');
      products = data;
      console.info('✅ products.json loaded');
    } catch (err) {
      console.warn('⚠️ fallback:', err.message);
      products = FALLBACK_PRODUCTS;
    }
    renderFilters();
    renderProducts();
    updateBadges();
  }

  // Filters (chips) — categories still available via chips & mega menu
  const CATEGORIES = [
    { key: 'figures', label: 'فیگورها' },
    { key: 'keychains', label: 'جاکلیدی' },
    { key: 'gaming', label: 'گیمینگ' },
    { key: 'decor', label: 'دکوراسیون' },
    { key: 'tools', label: 'ابزار' },
    { key: 'printer', label: 'لوازم پرینتر' },
    { key: 'filament', label: 'فیلامنت' },
    { key: 'custom', label: 'سفارشی' },
    { key: 'special', label: 'ویژه' },
  ];

  function renderFilters() {
    const wrap = $('#filterChips');
    const dynamic = products.map(p => ({key:p.category, label:p.categoryLabel || p.category})).filter(x => x.key);
    const merged = [...CATEGORIES]; dynamic.forEach(x => { if (!merged.some(c => c.key === x.key)) merged.push(x); });
    const all = [{ key: 'all', label: 'همه' }, ...merged];
    wrap.innerHTML = all.map(c => `<button class="chip ${activeCategory === c.key ? 'is-active' : ''}" data-cat="${c.key}">${esc(c.label)}</button>`).join('');
    $$('.chip', wrap).forEach(btn => btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      renderFilters();
      renderProducts();
    }));
  }

  function badgeClass(b) {
    if (b === 'جدید') return 'product-card__badge--new';
    if (b === 'پرفروش' || b === 'محبوب') return 'product-card__badge--popular';
    if (b === 'محدود') return 'product-card__badge--limited';
    return '';
  }

  function getFiltered() {
    let list = products.slice();
    if (activeCategory !== 'all') list = list.filter(p => p.category === activeCategory);
    if (searchQuery) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(p => `${p.name||''} ${p.nameEn||''} ${p.description||''}`.toLowerCase().includes(q));
    }
    switch (sortMode) {
      case 'priceAsc': list.sort((a,b) => (a.price ?? Infinity) - (b.price ?? Infinity)); break;
      case 'priceDesc': list.sort((a,b) => (b.price ?? -Infinity) - (a.price ?? -Infinity)); break;
      case 'alpha': list.sort((a,b) => String(a.name).localeCompare(String(b.name), 'fa')); break;
      case 'newest': list.sort((a,b) => (b.isNew?1:0) - (a.isNew?1:0)); break;
      default: list.sort((a,b) => (b.featured?1:0) - (a.featured?1:0));
    }
    return list;
  }

  function renderProducts() {
    const grid = $('#productGrid');
    const empty = $('#emptyState');
    const list = getFiltered();
    if (!list.length) { grid.innerHTML = ''; empty.hidden = false; return; }
    empty.hidden = true;

    grid.innerHTML = list.map(p => {
      const img = productImage(p);
      const isFav = favs.includes(p.id);
      const off = (p.oldPrice && p.price) ? Math.round((1 - p.price/p.oldPrice)*100) : 0;
      return `
        <article class="product-card" data-id="${p.id}">
          <div class="product-card__media">
            ${img
              ? `<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
                 <div class="product-card__fallback" style="display:none">${esc(p.emoji || '📦')}</div>`
              : `<div class="product-card__fallback">${esc(p.emoji || '📦')}</div>`}
            ${p.badge ? `<span class="product-card__badge ${badgeClass(p.badge)}">${esc(p.badge)}</span>` : ''}
            <button class="product-card__fav ${isFav ? 'is-active' : ''}" data-fav="${p.id}" aria-label="علاقه‌مندی">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.35-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.65 12 20 12 20Z"/></svg>
            </button>
          </div>
          <div class="product-card__body">
            <div class="product-card__cat">${esc(p.categoryLabel || '')}</div>
            <h3 class="product-card__name">${esc(p.name)}</h3>
            <p class="product-card__desc">${esc(p.description || '')}</p>
            <div class="product-card__price-row">
              ${p.inquiry || p.price == null
                ? `<span class="product-card__price">استعلام قیمت</span>`
                : `<span class="product-card__price">${formatPrice(p.price)}</span>
                   ${p.oldPrice ? `<span class="product-card__old">${formatPrice(p.oldPrice)}</span>` : ''}
                   ${off > 0 ? `<span class="product-card__off">${toFaNum(off)}٪</span>` : ''}`}
            </div>
            <div class="product-card__actions">
              <button class="btn btn--ghost btn--sm" data-details="${p.id}">جزئیات</button>
              <button class="btn btn--primary btn--sm" data-add="${p.id}">افزودن</button>
            </div>
          </div>
        </article>`;
    }).join('');

    $$('.product-card').forEach(card => {
      const id = card.dataset.id;
      $('[data-fav]', card).addEventListener('click', e => { e.stopPropagation(); toggleFav(id); });
      $('[data-add]', card).addEventListener('click', e => { e.stopPropagation(); addToCart(id); });
      $('[data-details]', card).addEventListener('click', e => { e.stopPropagation(); openProduct(id); });
      card.addEventListener('click', () => openProduct(id));
    });
  }

  // Search & sort
  const searchInput = $('#searchInput');
  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { searchQuery = searchInput.value; renderProducts(); }, 200);
  });
  $('#sortSelect').addEventListener('change', e => { sortMode = e.target.value; renderProducts(); });
  $('#clearFilters').addEventListener('click', () => {
    activeCategory = 'all'; searchQuery = ''; searchInput.value = '';
    sortMode = 'featured'; $('#sortSelect').value = 'featured';
    renderFilters(); renderProducts();
  });

  // Favorites
  function toggleFav(id) {
    const i = favs.indexOf(id);
    if (i >= 0) { favs.splice(i, 1); toast('از علاقه‌مندی‌ها حذف شد'); }
    else { favs.push(id); toast('به علاقه‌مندی‌ها اضافه شد'); }
    saveJSON(STORAGE.favs, favs);
    updateBadges(); renderProducts(); renderFavDrawer();
  }

  // Cart
  function addToCart(id, qty = 1, color = null, options = "") {
    const p = products.find(x => x.id === id);
    if (!p) return;
    if (p.inquiry || p.price == null) { toast('این محصول نیاز به استعلام قیمت دارد.', 'err'); openProduct(id); return; }
    const key = `${id}::${color || ''}::${options || ''}`;
    if (!cart[key]) cart[key] = { id, qty: 0, color: color || null, options: options || '' };
    cart[key].qty += qty;
    saveJSON(STORAGE.cart, cart);
    updateBadges(); renderCart();
    toast('به سبد خرید اضافه شد');
  }
  function changeQty(key, d) {
    if (!cart[key]) return;
    cart[key].qty += d;
    if (cart[key].qty <= 0) delete cart[key];
    saveJSON(STORAGE.cart, cart); updateBadges(); renderCart();
  }
  function removeFromCart(key) { delete cart[key]; saveJSON(STORAGE.cart, cart); updateBadges(); renderCart(); }
  function cartTotals() {
    let count = 0, total = 0;
    Object.values(cart).forEach(item => {
      const p = products.find(x => x.id === item.id); if (!p) return;
      count += item.qty; total += (p.price || 0) * item.qty;
    });
    return { count, total };
  }
  function updateBadges() {
    const { count } = cartTotals();
    $('#cartCount').textContent = toFaNum(count);
    $('#favCount').textContent = toFaNum(favs.length);
    if ($('#bottomCartCount')) $('#bottomCartCount').textContent = toFaNum(count);
    if ($('#bottomFavCount')) $('#bottomFavCount').textContent = toFaNum(favs.length);
  }

  // Drawers
  const cartDrawer = $('#cartDrawer');
  const favDrawer = $('#favDrawer');
  function openDrawer(el) {
    closeDrawer(el === cartDrawer ? favDrawer : cartDrawer);
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('has-open-drawer');
  }
  function closeDrawer(el) {
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (!cartDrawer.classList.contains('is-open') && !favDrawer.classList.contains('is-open')) {
      document.body.classList.remove('has-open-drawer');
    }
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeDrawer(cartDrawer); closeDrawer(favDrawer); }
  });
  $('#cartBtn').addEventListener('click', () => { renderCart(); openDrawer(cartDrawer); });
  $('#favBtn').addEventListener('click', () => { renderFavDrawer(); openDrawer(favDrawer); });
  $$('[data-close-drawer]').forEach(el => el.addEventListener('click', () => { closeDrawer(cartDrawer); closeDrawer(favDrawer); }));

  function renderCart() {
    const wrap = $('#cartItems');
    const entries = Object.entries(cart);
    if (!entries.length) wrap.innerHTML = `<div class="empty-mini">سبد خرید خالی است.</div>`;
    else {
      wrap.innerHTML = entries.map(([key, item]) => {
        const p = products.find(x => x.id === item.id); if (!p) return '';
        const img = productImage(p);
        return `
          <div class="cart-item" data-key="${esc(key)}">
            <div class="cart-item__img">
              ${img ? `<img src="${esc(img)}" alt="${esc(p.name)}" onerror="this.style.display='none'" />` : esc(p.emoji || '📦')}
            </div>
            <div>
              <div class="cart-item__name">${esc(p.name)}${item.color ? ` <small>(${esc(item.color)})</small>` : ''}</div>
              <div class="cart-item__price">${formatPrice(p.price)}</div>
              ${item.options ? `<small class="cart-item__options">${esc(item.options)}</small>` : ''}
              <div class="cart-item__qty">
                <button data-qty="-1" data-key="${esc(key)}">−</button>
                <span>${toFaNum(item.qty)}</span>
                <button data-qty="1" data-key="${esc(key)}">+</button>
              </div>
            </div>
            <button class="cart-item__remove" data-remove="${esc(key)}">حذف</button>
          </div>`;
      }).join('');
    }
    $('#cartTotal').textContent = formatPrice(cartTotals().total);
    $$('[data-qty]', wrap).forEach(b => b.addEventListener('click', () => changeQty(b.dataset.key, parseInt(b.dataset.qty, 10))));
    $$('[data-remove]', wrap).forEach(b => b.addEventListener('click', () => removeFromCart(b.dataset.remove)));
  }

  function renderFavDrawer() {
    const wrap = $('#favItems');
    if (!favs.length) { wrap.innerHTML = `<div class="empty-mini">هنوز محصولی اضافه نکرده‌اید.</div>`; return; }
    wrap.innerHTML = favs.map(id => {
      const p = products.find(x => x.id === id); if (!p) return '';
      const img = productImage(p);
      return `
        <div class="cart-item" data-id="${esc(id)}">
          <div class="cart-item__img">
            ${img ? `<img src="${img}" alt="${esc(p.name)}" onerror="this.style.display='none'" />` : esc(p.emoji || '📦')}
          </div>
          <div>
            <div class="cart-item__name">${esc(p.name)}</div>
            <div class="cart-item__price">${formatPrice(p.price)}</div>
          </div>
          <button class="cart-item__remove" data-unfav="${esc(id)}">حذف</button>
        </div>`;
    }).join('');
    $$('[data-unfav]', wrap).forEach(b => b.addEventListener('click', () => toggleFav(b.dataset.unfav)));
  }

  // Invoice details -> channel selection. Instagram opens the profile and copies the invoice text.
  const channelModal = $('#channelModal');
  const customerModal = $('#customerModal');
  let pendingOrderText = '';
  let pendingBaseOrder = '';
  function closeChannelModal() { channelModal.classList.remove('is-open'); channelModal.setAttribute('aria-hidden','true'); }
  function openChannelModal(message) { pendingOrderText = message; channelModal.classList.add('is-open'); channelModal.setAttribute('aria-hidden','false'); }
  function closeCustomerModal() { customerModal.classList.remove('is-open'); customerModal.setAttribute('aria-hidden','true'); }
  function openCustomerModal(orderText) { pendingBaseOrder = orderText; customerModal.classList.add('is-open'); customerModal.setAttribute('aria-hidden','false'); }
  $$('[data-close-channel]').forEach(el => el.addEventListener('click', closeChannelModal));
  $$('[data-close-customer]').forEach(el => el.addEventListener('click', closeCustomerModal));
  function openTelegram(text) { window.open(`https://t.me/share/url?url=${encodeURIComponent('https://titan3d.ir')}&text=${encodeURIComponent(text)}`, '_blank', 'noopener'); }
  function openWhatsApp(text) { window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); }
  $('#customerForm').addEventListener('submit', e => {
    e.preventDefault();
    const first=$('#buyerFirst').value.trim(), last=$('#buyerLast').value.trim(), phone=$('#buyerPhone').value.trim(), address=$('#buyerAddress').value.trim(), note=$('#buyerNote').value.trim();
    if (!first || !last || !phone || !address) { toast('لطفاً همه اطلاعات ضروری فاکتور را وارد کنید.','err'); return; }
    pendingOrderText = ['🧾 فاکتور سفارش Titan3D','',`نام و نام خانوادگی: ${first} ${last}`,`شماره تماس: ${phone}`,`آدرس ارسال: ${address}`,note ? `توضیحات ارسال: ${note}` : '', '', 'جزئیات سفارش:', pendingBaseOrder, '', 'این سفارش جهت بررسی و تأیید ارسال شده است.'].filter(Boolean).join('\n');
    closeCustomerModal(); openChannelModal(pendingOrderText);
  });
  $$('[data-channel]').forEach(btn => btn.addEventListener('click', async () => {
    const channel = btn.dataset.channel; closeChannelModal();
    if (channel === 'whatsapp') openWhatsApp(pendingOrderText);
    else if (channel === 'telegram') openTelegram(pendingOrderText);
    else if (channel === 'instagram') {
      try { await navigator.clipboard.writeText(pendingOrderText); toast('متن فاکتور کپی شد؛ آن را در دایرکت اینستاگرام Paste کنید.'); } catch { toast('متن فاکتور را از پنجره سفارش کپی کنید.','err'); }
      window.open('https://www.instagram.com/titan3d.ir/','_blank','noopener');
    } else { openWhatsApp(pendingOrderText); openTelegram(pendingOrderText); }
  }));
  $('#checkoutBtn').addEventListener('click', () => {
    const entries = Object.entries(cart);
    if (!entries.length) { toast('سبد خرید خالی است', 'err'); return; }
    const lines = ['🛒 سفارش جدید از Titan3D', '']; let total = 0;
    entries.forEach(([key, item]) => {
      const p = products.find(x => x.id === item.id); if (!p) return;
      const sub = (p.price || 0) * item.qty; total += sub;
      lines.push(`• ${p.name}${item.color ? ` | رنگ: ${item.color}` : ''}${item.options ? ` | سفارشی‌سازی: ${item.options}` : ''}`);
      lines.push(`  ${item.qty} × ${formatPrice(p.price)} = ${formatPrice(sub)}`);
    });
    lines.push('', `مجموع: ${formatPrice(total)}`, '', 'لطفاً سفارش من را تأیید کنید.');
    openCustomerModal(lines.join('\n'));
  });

  // Product modal
  const modal = $('#productModal');
  const modalContent = $('#modalContent');

  function renderProductField(label, config, kind, index) {
    const cfg = Array.isArray(config) ? { type: 'select', values: config } : (config && typeof config === 'object' ? config : { type: 'text', placeholder: String(config || '') });
    const type = String(cfg.type || (kind === 'custom' ? 'text' : 'select')).toLowerCase();
    const required = cfg.required ? 'required' : '';
    const key = kind === 'option' ? 'data-product-option' : 'data-custom-field';
    const attrs = `${key}="${index}" data-field-label="${esc(label)}"`;
    const values = Array.isArray(cfg.values) ? cfg.values : (Array.isArray(cfg.options) ? cfg.options : []);
    let control = '';
    if (['select','dropdown'].includes(type)) control = `<select ${attrs} ${required}>${cfg.placeholder ? `<option value="">${esc(cfg.placeholder)}</option>` : ''}${values.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`;
    else if (['textarea','longtext'].includes(type)) control = `<textarea ${attrs} rows="3" placeholder="${esc(cfg.placeholder||'توضیحات را وارد کنید')}" ${required}></textarea>`;
    else if (type === 'checkbox') control = `<input ${attrs} type="checkbox" value="بله" ${required}>`;
    else if (type === 'radio') control = `<select ${attrs} ${required}>${values.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`;
    else control = `<input ${attrs} type="${['number','date','color','email','tel'].includes(type)?type:'text'}" placeholder="${esc(cfg.placeholder||'وارد کنید')}" ${cfg.min!=null?`min="${esc(cfg.min)}"`:''} ${cfg.max!=null?`max="${esc(cfg.max)}"`:''} ${required}>`;
    return `<label class="field pd__custom-option"><span>${esc(label)}${cfg.required?' *':''}</span>${control}${cfg.help?`<small>${esc(cfg.help)}</small>`:''}</label>`;
  }

  function openProduct(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    let qty = 1;
    let color = (p.colors && p.colors.length) ? p.colors[0] : null;
    const img = productImage(p);
    const off = (p.oldPrice && p.price) ? Math.round((1 - p.price/p.oldPrice)*100) : 0;

    modalContent.innerHTML = `
      <button class="icon-btn modal__close" data-close-modal aria-label="بستن">✕</button>
      <div class="pd">
        <div class="pd__media">
          ${p.model3d ? `<model-viewer src="${esc(p.model3d)}" ${img ? `poster="${esc(img)}"` : ''} camera-controls auto-rotate shadow-intensity="1" alt="مدل سه‌بعدی ${esc(p.name)}"></model-viewer>` : (img ? `<img src="${esc(img)}" alt="${esc(p.name)}" onerror="this.parentElement.innerHTML='<div class=&quot;pd__media-fallback&quot;>${esc(p.emoji||'📦')}</div>'" />` : `<div class="pd__media-fallback">${esc(p.emoji || '📦')}</div>`)}
        </div>
        <div class="pd__body">
          <div class="pd__cat">${esc(p.categoryLabel || '')}</div>
          <h2 class="pd__name">${esc(p.name)}</h2>
          <div class="pd__price-row">
            ${p.inquiry || p.price == null
              ? `<span class="pd__price">استعلام قیمت</span>`
              : `<span class="pd__price">${formatPrice(p.price)}</span>
                 ${p.oldPrice ? `<span class="pd__old">${formatPrice(p.oldPrice)}</span>` : ''}
                 ${off > 0 ? `<span class="product-card__off">${toFaNum(off)}٪ تخفیف</span>` : ''}`}
          </div>
          <p class="pd__desc">${esc(p.description || '')}</p>
          <div class="pd__meta">
            ${p.material ? `<div><span>متریال:</span> ${esc(p.material)}</div>` : ''}
            ${p.dimensions ? `<div><span>ابعاد:</span> ${esc(p.dimensions)}</div>` : ''}
            ${p.availability ? `<div><span>وضعیت:</span> ${esc(p.availability)}</div>` : ''}
            ${p.categoryLabel ? `<div><span>دسته:</span> ${esc(p.categoryLabel)}</div>` : ''}
          </div>
          ${p.colors && p.colors.length ? `
            <div><div style="font-size:.82rem;color:var(--text-dim);margin-bottom:.4rem;">رنگ:</div>
            <div class="pd__colors">${p.colors.map((c,i) => `<button class="pd__color ${i===0?'is-active':''}" data-color="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>` : ''}
          ${(p.options && Object.keys(p.options).length) ? Object.entries(p.options).map(([label,config],oi) => renderProductField(label,config,'option',oi)).join('') : ''}
          ${p.customFields ? `<div class="pd__custom-fields">${p.customFields.map((f,i)=>renderProductField(f.label||`فیلد ${i+1}`,f,'custom',i)).join('')}</div>` : ''}
          ${!(p.inquiry || p.price == null) ? `
            <div class="pd__qty"><span style="font-size:.82rem;color:var(--text-dim);">تعداد:</span>
              <button data-pdqty="-1">−</button><span id="pdQty">۱</span><button data-pdqty="1">+</button></div>` : ''}
          <div class="pd__actions">
            ${!(p.inquiry || p.price == null)
              ? `<button class="btn btn--primary" id="pdAdd">افزودن به سبد</button>`
              : `<a class="btn btn--primary" href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('سلام، درباره قیمت: ' + p.name)}" target="_blank" rel="noopener">استعلام واتساپ</a>`}
            <a class="btn btn--ghost" href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('سلام، سؤال دارم: ' + p.name)}" target="_blank" rel="noopener">واتساپ</a>
          </div>
        </div>
      </div>
    `;
    $('[data-close-modal]', modalContent).addEventListener('click', closeModal);
    $$('.pd__color', modalContent).forEach(b => b.addEventListener('click', () => {
      $$('.pd__color', modalContent).forEach(x => x.classList.remove('is-active'));
      b.classList.add('is-active'); color = b.dataset.color;
    }));
    const pdQty = $('#pdQty');
    $$('[data-pdqty]', modalContent).forEach(b => b.addEventListener('click', () => {
      qty = Math.max(1, qty + parseInt(b.dataset.pdqty, 10));
      if (pdQty) pdQty.textContent = toFaNum(qty);
    }));
    const pdAdd = $('#pdAdd');
    if (pdAdd) pdAdd.addEventListener('click', () => { const requiredMissing = $$('[data-custom-field][required], [data-product-option][required]',modalContent).some(el => el.type === 'checkbox' ? !el.checked : !String(el.value || '').trim()); if (requiredMissing) { toast('لطفاً فیلدهای سفارشی ضروری را تکمیل کنید.','err'); return; } const readField = el => el.type === 'checkbox' ? (el.checked ? 'بله' : 'خیر') : String(el.value || '').trim(); const opts = $$('[data-product-option]',modalContent).map(el => `${el.dataset.fieldLabel || el.closest('label').querySelector('span').textContent}: ${readField(el)}`).filter(x => !x.endsWith(': ')); const extras = $$('[data-custom-field]',modalContent).map(el => `${el.dataset.fieldLabel || el.closest('label').querySelector('span').textContent}: ${readField(el)}`).filter(x => !x.endsWith(': ')); addToCart(p.id, qty, color, [...opts,...extras].join(' | ')); closeModal(); renderCart(); openDrawer(cartDrawer); });

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    modalContent.innerHTML = '';
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeMobileSheet(); closeMega(); } });
  const modalOverlay = $('.modal__overlay', modal);
  if (modalOverlay) modalOverlay.addEventListener('click', closeModal);

  // Custom print order -> invoice information -> selected social channel.
  $('#customForm').addEventListener('submit', e => {
    e.preventDefault();
    const desc=$('#customDesc').value.trim(), color=$('#customColor').value, size=$('#customSize').value.trim(), f=$('#customFile').files[0];
    const length=$('#customLength').value, width=$('#customWidth').value, height=$('#customHeight').value;
    const material=$('#customMaterial').value, quality=$('#customQuality').value, qty=$('#customQty').value || '1';
    const dimensions=[length?`طول ${length}cm`:'',width?`عرض ${width}cm`:'',height?`ارتفاع ${height}cm`:''].filter(Boolean).join(' × ');
    const msg=['🧩 درخواست چاپ سفارشی – Titan3D','',desc?`توضیحات: ${desc}`:'','رنگ: '+color,size?`اندازه تقریبی: ${size} cm`:'',dimensions?`ابعاد: ${dimensions}`:'',`متریال: ${material}`,`کیفیت: ${quality}`,`تعداد: ${qty}`,f?`فایل انتخاب‌شده: ${f.name}`:'فایل: انتخاب نشده','','توجه: فایل انتخاب‌شده باید پس از بازشدن گفتگو به‌صورت دستی پیوست شود.'].filter(Boolean).join('\n');
    openCustomerModal(msg); toast('اطلاعات فاکتور را تکمیل کنید.');
  });

  // Benefits
  const BENEFITS = [
    { icon: '🎯', title: 'دقت بالا', desc: 'چاپ با دقت ابعادی بالا.' },
    { icon: '🛡️', title: 'متریال باکیفیت', desc: 'PLA+، PETG و رزین‌های مقاوم.' },
    { icon: '🎨', title: 'سفارشی‌سازی', desc: 'انتخاب رنگ، اندازه و شخصی‌سازی.' },
    { icon: '🚚', title: 'ارسال سراسری', desc: 'ارسال ایمن به سراسر ایران.' },
    { icon: '💬', title: 'پشتیبانی', desc: 'پاسخگویی در واتساپ و تلگرام.' },
    { icon: '🔄', title: 'ضمانت کیفیت', desc: 'تضمین سالم‌بودن محصول.' },
  ];
  $('#benefitGrid').innerHTML = BENEFITS.map(b => `
    <div class="benefit"><div class="benefit__icon">${b.icon}</div><div class="benefit__title">${b.title}</div><div class="benefit__desc">${b.desc}</div></div>
  `).join('');

  // Footer category links
  $$('[data-footer-cat]').forEach(a => a.addEventListener('click', () => {
    activeCategory = a.dataset.footerCat;
    renderFilters(); renderProducts();
  }));

  // Year
  $('#year').textContent = toFaNum(new Date().getFullYear());

  // ===== PWA: register service worker =====
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW registration failed:', err));
    });
  }


  // ===== Cross-platform PWA install =====
  let deferredInstallPrompt = null;
  const pwaRibbon = $('#pwaRibbon');
  const pwaInstallBtn = $('#pwaInstallBtn');
  const pwaHint = $('#pwaHint');
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone) pwaRibbon.hidden = true;
  $('#pwaDismiss').addEventListener('click', () => { pwaRibbon.hidden = true; });
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); deferredInstallPrompt = event;
    pwaHint.textContent = 'قابل نصب روی این دستگاه؛ برای افزودن به صفحه اصلی بزنید.';
    pwaInstallBtn.textContent = 'نصب اپ';
  });
  pwaInstallBtn.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') pwaRibbon.hidden = true;
      deferredInstallPrompt = null;
      return;
    }
    if (isIOS) {
      pwaHint.textContent = 'در Safari: دکمه Share را بزنید و Add to Home Screen را انتخاب کنید.';
      toast('برای نصب در آیفون: Share سپس Add to Home Screen', 'ok');
    } else if (window.matchMedia('(display-mode: standalone)').matches) {
      pwaRibbon.hidden = true;
    } else {
      pwaHint.textContent = 'از منوی مرورگر گزینه Install app یا Add to Home Screen را انتخاب کنید.';
      toast('از منوی مرورگر گزینه نصب اپ را انتخاب کنید.', 'ok');
    }
  });
  window.addEventListener('appinstalled', () => { pwaRibbon.hidden = true; toast('Titan3D با موفقیت نصب شد.'); });

  // Init
  initTheme();
  loadProducts();
})();