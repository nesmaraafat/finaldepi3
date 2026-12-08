/*!
 * shopping-cart-01 - Colorlib. No jQuery, no framework.
 * Behaviours: own-script
 */
/* The page's own script, unchanged: it never needed jQuery. */
(() => {
  'use strict';

  const root = document.querySelector('.cl-cart01');
  if (!root) return;

  const TAX_RATE = 0.08;
  const FREE_SHIPPING_FROM = 150;
  const SHIPPING = 9.95;
  const CODES = { SAVE10: 0.1 };

  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const $ = (sel) => root.querySelector(sel);
  const live = $('[data-live]');
  let discountRate = 0;

  const announce = (msg) => { if (live) live.textContent = msg; };
  const lines = () => Array.from(root.querySelectorAll('[data-line]'));

  const clampQty = (input) => {
    const min = Number(input.min) || 1;
    const max = Number(input.max) || 99;
    let v = Math.round(Number(input.value));
    if (!Number.isFinite(v) || v < min) v = min;
    if (v > max) v = max;
    input.value = v;
    return v;
  };

  const update = () => {
    let subtotal = 0;
    let count = 0;
    lines().forEach((line) => {
      const input = line.querySelector('input[type="number"]');
      const qty = clampQty(input);
      const lineTotal = qty * Number(line.dataset.price);
      subtotal += lineTotal;
      count += qty;
      line.querySelector('[data-line-total]').textContent = money.format(lineTotal);
      line.querySelector('[data-step="-1"]').disabled = qty <= Number(input.min);
      line.querySelector('[data-step="1"]').disabled = qty >= Number(input.max);
    });

    const discount = subtotal * discountRate;
    const afterDiscount = subtotal - discount;
    const shipping = count === 0 || afterDiscount >= FREE_SHIPPING_FROM ? 0 : SHIPPING;
    const tax = afterDiscount * TAX_RATE;
    const total = afterDiscount + shipping + tax;

    $('[data-subtotal]').textContent = money.format(subtotal);
    $('[data-discount]').textContent = '−' + money.format(discount);
    $('[data-discount-row]').hidden = discountRate === 0;
    $('[data-shipping]').textContent = shipping === 0 ? 'Free' : money.format(shipping);
    $('[data-tax]').textContent = money.format(tax);
    $('[data-total]').textContent = money.format(total);
    $('[data-count]').textContent = `(${count} ${count === 1 ? 'item' : 'items'})`;

    const free = $('[data-free]');
    if (count === 0) free.hidden = true;
    else {
      free.hidden = false;
      free.textContent = shipping === 0
        ? 'You qualify for free shipping.'
        : `Add ${money.format(FREE_SHIPPING_FROM - afterDiscount)} more for free shipping.`;
    }

    const empty = count === 0;
    $('[data-table]').hidden = empty;
    $('[data-empty]').hidden = !empty;
    const checkout = $('[data-checkout]');
    if (empty) checkout.setAttribute('aria-disabled', 'true');
    else checkout.removeAttribute('aria-disabled');
    return { total, count };
  };

  root.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    if (step) {
      const line = step.closest('[data-line]');
      const input = line.querySelector('input[type="number"]');
      input.value = Number(input.value) + Number(step.dataset.step);
      const { total } = update();
      announce(`${line.dataset.name}: quantity ${input.value}. Order total ${money.format(total)}.`);
      return;
    }
    const remove = e.target.closest('[data-remove]');
    if (remove) {
      const line = remove.closest('[data-line]');
      const name = line.dataset.name;
      const next = line.nextElementSibling || line.previousElementSibling;
      line.remove();
      const { total, count } = update();
      announce(count ? `${name} removed. Order total ${money.format(total)}.` : `${name} removed. Your cart is empty.`);
      const focusTarget = next ? next.querySelector('[data-remove]') : $('[data-empty] a');
      if (focusTarget) focusTarget.focus();
    }
  });

  root.addEventListener('change', (e) => {
    if (e.target.matches('input[type="number"]')) {
      const line = e.target.closest('[data-line]');
      const { total } = update();
      announce(`${line.dataset.name}: quantity ${e.target.value}. Order total ${money.format(total)}.`);
    }
  });

  const coupon = $('[data-coupon]');
  const msg = $('[data-code-msg]');
  coupon.addEventListener('submit', (e) => {
    e.preventDefault();
    const field = coupon.elements.code;
    const code = field.value.trim().toUpperCase();
    msg.classList.remove('cl-cart01__code-msg', 'is-ok', 'is-error');
    msg.classList.add('cl-cart01__code-msg');
    if (!code) {
      discountRate = 0;
      field.setAttribute('aria-invalid', 'true');
      msg.classList.add('is-error');
      msg.textContent = 'Enter a promo code first.';
    } else if (CODES[code]) {
      discountRate = CODES[code];
      field.removeAttribute('aria-invalid');
      msg.classList.add('is-ok');
      msg.textContent = `${code} applied: ${discountRate * 100}% off your items.`;
    } else {
      discountRate = 0;
      field.setAttribute('aria-invalid', 'true');
      msg.classList.add('is-error');
      msg.textContent = `"${code}" is not a valid code.`;
    }
    const { total } = update();
    announce(`${msg.textContent} Order total ${money.format(total)}.`);
  });

  update();
})();

