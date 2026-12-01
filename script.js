/* ==========================================================================
   NOVA — tienda conceptual
   ========================================================================== */

'use strict';

const STORAGE_KEY = 'nova-lang';
const SUPPORTED = ['es', 'en'];

const uiText = {
  es: {
    added: 'Añadido al carrito',
    cart: 'Carrito',
    remove: 'Quitar una unidad de',
    increase: 'Añadir una unidad de'
  },
  en: {
    added: 'Added to cart',
    cart: 'Cart',
    remove: 'Remove one unit of',
    increase: 'Add one unit of'
  }
};

let lang = 'es';
const description = document.querySelector('meta[name="description"]');
const descriptionEs = description?.content;
try {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (SUPPORTED.includes(saved)) lang = saved;
} catch (error) {
  /* Se mantiene el idioma por defecto. */
}

function t(key) {
  return (uiText[lang] && uiText[lang][key]) || key;
}

function applyLang(next) {
  lang = SUPPORTED.includes(next) ? next : 'es';
  document.documentElement.lang = lang;
  if (description) {
    description.content = (lang === 'en' && description.dataset.enDescription) || descriptionEs;
  }

  document.querySelectorAll('[data-es]').forEach((el) => {
    const value = el.dataset[lang];
    if (typeof value === 'string') el.textContent = value;
  });

  document.querySelectorAll('[data-es-aria]').forEach((el) => {
    const value = el.dataset[lang + 'Aria'];
    if (typeof value === 'string') el.setAttribute('aria-label', value);
  });

  document.querySelectorAll('[data-es-alt]').forEach((el) => {
    const value = el.dataset[lang + 'Alt'];
    if (typeof value === 'string') el.setAttribute('alt', value);
  });

  document.querySelectorAll('[data-demo-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.demoLang === lang));
  });

  if (document.body.dataset['title' + (lang === 'es' ? 'Es' : 'En')]) {
    document.title = document.body.dataset['title' + (lang === 'es' ? 'Es' : 'En')];
  }

  const cartLabel = document.querySelector('[data-cart-label]');
  if (cartLabel) cartLabel.textContent = t('cart');

  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch (error) {
    /* Sin persistencia el cambio de idioma sigue funcionando. */
  }
  document.dispatchEvent(new Event('demo-language-change'));
}

/* ---------- Notificación ---------- */
let toastTimer = null;

function toast(message) {
  const box = document.getElementById('demo-toast');
  const text = document.getElementById('demo-toast-text');
  if (!box || !text) return;

  text.textContent = message;
  box.classList.add('is-on');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => box.classList.remove('is-on'), 2800);
}

/* ---------- Aparición al desplazarse ---------- */
function initReveal() {
  const items = Array.from(document.querySelectorAll('.reveal'));
  if (!items.length) return;

  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !('IntersectionObserver' in window)
  ) {
    items.forEach((item) => item.classList.add('is-in'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.03 }
  );

  document.documentElement.classList.add('has-reveal');
  items.forEach((item) => observer.observe(item));
}

/* ---------- Tienda ---------- */
function initStore() {
  const grid = document.getElementById('store-grid');
  if (!grid) return;

  const filters = Array.from(document.querySelectorAll('[data-filter]'));
  const products = Array.from(grid.querySelectorAll('[data-cat]'));
  const cartButton = document.getElementById('cart-button');
  const dialog = document.getElementById('cart-dialog');
  const cartCount = document.getElementById('cart-count');
  const list = dialog.querySelector('[data-cart-items]');
  const empty = dialog.querySelector('[data-cart-empty]');
  const total = dialog.querySelector('[data-cart-total]');
  const basket = new Map();

  function renderCart() {
    const active = document.activeElement;
    const activeRow = active.closest('[data-cart-row]');
    const activeAction = active.dataset.cartAction;
    const currency = new Intl.NumberFormat(lang === 'es' ? 'es-US' : 'en-US', {
      style: 'currency', currency: 'USD', maximumFractionDigits: 0
    });
    let count = 0;
    let amount = 0;
    list.replaceChildren();

    for (const [product, quantity] of basket) {
      const heading = product.querySelector('h3');
      const name = heading.dataset[lang] || heading.textContent;
      const price = Number(product.querySelector('[data-price]').dataset.price);
      count += quantity;
      amount += price * quantity;

      const item = document.createElement('li');
      item.dataset.cartRow = String(products.indexOf(product));
      const details = document.createElement('div');
      const title = document.createElement('b');
      title.textContent = name;
      const subtotal = document.createElement('p');
      subtotal.textContent = currency.format(price * quantity);
      details.append(title, subtotal);
      const controls = document.createElement('div');
      controls.className = 'basket-quantity';
      const units = document.createElement('span');
      units.textContent = String(quantity);
      controls.append(
        quantityButton(product, name, -1), units, quantityButton(product, name, 1)
      );
      item.append(details, controls);
      list.append(item);
    }

    cartCount.textContent = String(count);
    total.textContent = currency.format(amount);
    empty.hidden = count > 0;
    if (activeRow) {
      const matching = list.querySelector(
        `[data-cart-row="${activeRow.dataset.cartRow}"] [data-cart-action="${activeAction}"]`
      );
      (matching || list.querySelector('button') || dialog.querySelector('button')).focus();
    }
  }

  function changeQuantity(product, step) {
    const quantity = (basket.get(product) || 0) + step;
    if (quantity > 0) basket.set(product, quantity);
    else basket.delete(product);
    renderCart();
  }

  function quantityButton(product, name, step) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'basket-control';
    button.dataset.cartAction = String(step);
    button.textContent = step < 0 ? '−' : '+';
    button.setAttribute('aria-label', `${t(step < 0 ? 'remove' : 'increase')} ${name}`);
    button.addEventListener('click', () => changeQuantity(product, step));
    return button;
  }

  cartButton.addEventListener('click', () => dialog.showModal());
  document.addEventListener('demo-language-change', renderCart);
  renderCart();

  filters.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      filters.forEach((btn) =>
        btn.setAttribute('aria-pressed', String(btn === button))
      );
      products.forEach((product) => {
        const show = filter === 'all' || product.dataset.cat === filter;
        product.hidden = !show;
      });
    });
  });

  grid.querySelectorAll('[data-add]').forEach((button) => {
    button.addEventListener('click', () => {
      changeQuantity(button.closest('[data-cat]'), 1);
      toast(t('added'));
    });
  });
}

/* ---------- Inicio ---------- */
function init() {
  if (new URLSearchParams(window.location.search).has('preview')) {
    document.body.classList.add('is-preview');
  }

  document.querySelectorAll('[data-demo-lang]').forEach((button) => {
    button.addEventListener('click', () => applyLang(button.dataset.demoLang));
  });

  applyLang(lang);
  initReveal();
  initStore();
}

init();
