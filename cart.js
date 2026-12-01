function renderCartPage() {
  const emptyBox = document.getElementById('emptyCartBox');
  const contentBox = document.getElementById('cartContentBox');
  const tbody = document.getElementById('cartTableBody');
  const countEl = document.getElementById('summaryItemCount');
  const totalEl = document.getElementById('summaryTotalAmount');

  const cart = getCart();

  if (cart.length === 0) {
    emptyBox.classList.remove('d-none');
    contentBox.classList.add('d-none');
    return;
  }

  emptyBox.classList.add('d-none');
  contentBox.classList.remove('d-none');

  let totalItems = 0;
  let totalAmount = 0;

  tbody.innerHTML = cart
    .map((item) => {
      const qty = Number(item.quantity);
      const price = Number(item.price);
      const subtotal = qty * price;
      totalItems += qty;
      totalAmount += subtotal;

      return `
        <tr>
          <td class="ps-4">
            <div class="d-flex align-items-center gap-3">
              <img
                src="${escapeHtml(safeImageSrc(item.image))}"
                alt="${escapeHtml(item.name)}"
                width="56"
                height="44"
                class="rounded object-fit-cover border"
                referrerpolicy="no-referrer"
              />
              <div>
                <div class="fw-semibold">${escapeHtml(item.name)}</div>
                <div class="small text-muted">${escapeHtml(item.category || '')}</div>
              </div>
            </div>
          </td>
          <td class="tabular-nums">₹${price.toFixed(2)}</td>
          <td>
            <div class="d-inline-flex align-items-center border rounded">
              <button
                type="button"
                class="btn btn-sm btn-link text-dark text-decoration-none px-2 qty-decrease-btn"
                data-id="${Number(item.id)}"
                aria-label="Decrease quantity"
              >
                <i class="bi bi-dash"></i>
              </button>
              <span class="px-2 fw-semibold tabular-nums">${qty}</span>
              <button
                type="button"
                class="btn btn-sm btn-link text-dark text-decoration-none px-2 qty-increase-btn"
                data-id="${Number(item.id)}"
                aria-label="Increase quantity"
              >
                <i class="bi bi-plus"></i>
              </button>
            </div>
          </td>
          <td class="fw-semibold tabular-nums">₹${subtotal.toFixed(2)}</td>
          <td class="pe-4 text-end">
            <button
              type="button"
              class="btn btn-sm btn-outline-danger remove-item-btn"
              data-id="${Number(item.id)}"
              aria-label="Remove item"
            >
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  countEl.textContent = String(totalItems);
  totalEl.textContent = '₹' + totalAmount.toFixed(2);

  tbody.querySelectorAll('.qty-increase-btn').forEach((btn) => {
    btn.addEventListener('click', () => changeCartQty(Number(btn.dataset.id), 1));
  });

  tbody.querySelectorAll('.qty-decrease-btn').forEach((btn) => {
    btn.addEventListener('click', () => changeCartQty(Number(btn.dataset.id), -1));
  });

  tbody.querySelectorAll('.remove-item-btn').forEach((btn) => {
    btn.addEventListener('click', () => removeCartItem(Number(btn.dataset.id)));
  });
}

function changeCartQty(foodId, delta) {
  const cart = getCart();
  const idx = cart.findIndex((item) => Number(item.id) === foodId);
  if (idx === -1) return;

  cart[idx].quantity += delta;
  if (cart[idx].quantity <= 0) {
    cart.splice(idx, 1);
  }

  saveCart(cart);
  renderCartPage();
}

function removeCartItem(foodId) {
  const cart = getCart().filter((item) => Number(item.id) !== foodId);
  saveCart(cart);
  showToast('Item removed from cart');
  renderCartPage();
}

document.addEventListener('DOMContentLoaded', renderCartPage);
