function renderCheckoutSummary() {
  const emptyAlert = document.getElementById('checkoutEmptyAlert');
  const checkoutGrid = document.getElementById('checkoutGrid');
  const itemsList = document.getElementById('checkoutItemsList');
  const totalEl = document.getElementById('checkoutTotalAmount');

  const cart = getCart();
  if (cart.length === 0) {
    emptyAlert.classList.remove('d-none');
    checkoutGrid.classList.add('d-none');
    return;
  }

  emptyAlert.classList.add('d-none');
  checkoutGrid.classList.remove('d-none');

  let total = 0;
  itemsList.innerHTML = cart
    .map((item) => {
      const subtotal = Number(item.price) * Number(item.quantity);
      total += subtotal;
      return `
        <li class="list-group-item d-flex justify-content-between align-items-center px-0">
          <div>
            <div class="fw-semibold">${escapeHtml(item.name)}</div>
            <div class="small text-muted tabular-nums">
              Qty: ${item.quantity} &times; ₹${Number(item.price).toFixed(2)}
            </div>
          </div>
          <span class="fw-semibold tabular-nums">₹${subtotal.toFixed(2)}</span>
        </li>
      `;
    })
    .join('');

  totalEl.textContent = '₹' + total.toFixed(2);
}

function validateCheckoutForm(nameInput, phoneInput, addressInput) {
  let isValid = true;

  const name = nameInput.value.trim();
  if (name.length < 2) {
    nameInput.classList.add('is-invalid');
    isValid = false;
  } else {
    nameInput.classList.remove('is-invalid');
  }

  const phone = phoneInput.value.trim();
  if (!/^[0-9]{10,15}$/.test(phone)) {
    phoneInput.classList.add('is-invalid');
    isValid = false;
  } else {
    phoneInput.classList.remove('is-invalid');
  }

  const address = addressInput.value.trim();
  if (address.length < 5) {
    addressInput.classList.add('is-invalid');
    isValid = false;
  } else {
    addressInput.classList.remove('is-invalid');
  }

  return isValid;
}

document.addEventListener('DOMContentLoaded', () => {
  renderCheckoutSummary();

  const form = document.getElementById('checkoutForm');
  const errorBox = document.getElementById('checkoutError');
  const submitBtn = document.getElementById('placeOrderBtn');

  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.classList.add('d-none');

    const nameInput = document.getElementById('customerName');
    const phoneInput = document.getElementById('customerPhone');
    const addressInput = document.getElementById('customerAddress');

    if (!validateCheckoutForm(nameInput, phoneInput, addressInput)) {
      return;
    }

    const cart = getCart();
    if (cart.length === 0) {
      errorBox.textContent = 'Your cart is empty.';
      errorBox.classList.remove('d-none');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing Order...';

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: {
            name: nameInput.value.trim(),
            phone: phoneInput.value.trim(),
            address: addressInput.value.trim(),
          },
          items: cart.map((item) => ({
            food_id: Number(item.id),
            quantity: Number(item.quantity),
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not place order.');
      }

      clearCart();
      window.location.href = '/confirmation.html?orderId=' + encodeURIComponent(data.orderId);
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.remove('d-none');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Place Order';
    }
  });
});
