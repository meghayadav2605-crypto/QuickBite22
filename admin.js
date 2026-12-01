// Keep admin session token strictly in memory (never in localStorage)
let adminToken = null;
let loadedFoods = [];

function showAdminAlert(message, type = 'success') {
  const box = document.getElementById('adminMessage');
  if (!box) return;
  box.className = `alert alert-${type} mb-4`;
  box.textContent = message;
  box.classList.remove('d-none');
  setTimeout(() => box.classList.add('d-none'), 3500);
}

function adminHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };
}

async function initAdminAuth() {
  const authSection = document.getElementById('adminAuthSection');
  const dashSection = document.getElementById('adminDashboardSection');
  const setupForm = document.getElementById('adminSetupForm');
  const loginForm = document.getElementById('adminLoginForm');
  const heading = document.getElementById('authHeading');
  const subtext = document.getElementById('authSubtext');

  try {
    const res = await fetch('/api/admin/auth-status');
    const data = await res.json();

    if (data.configured) {
      heading.textContent = 'Admin Sign In';
      subtext.textContent =
        'Enter your admin credentials to manage menu items and orders.';
      loginForm.classList.remove('d-none');
      setupForm.classList.add('d-none');
      const userField = document.getElementById('loginUsername');
      if (userField && data.username) userField.value = data.username;
    } else {
      heading.textContent = 'Set Up Admin Password';
      subtext.textContent =
        'Choose an admin password for this session to unlock food and order management.';
      setupForm.classList.remove('d-none');
      loginForm.classList.add('d-none');
      const setupUserField = document.getElementById('setupUsername');
      if (setupUserField && data.username) setupUserField.value = data.username;
    }
  } catch {
    showAuthError('Unable to reach server.');
  }

  authSection.classList.remove('d-none');
  dashSection.classList.add('d-none');
}

function showAuthError(message) {
  const errBox = document.getElementById('authError');
  if (!errBox) return;
  errBox.textContent = message;
  errBox.classList.remove('d-none');
}

function enterDashboard() {
  document.getElementById('adminAuthSection').classList.add('d-none');
  document.getElementById('adminDashboardSection').classList.remove('d-none');
  loadAdminFoods();
  loadAdminOrders();
}

async function loadAdminFoods() {
  const tbody = document.getElementById('adminFoodsBody');
  const countText = document.getElementById('foodCountText');
  if (!tbody) return;

  try {
    const res = await fetch('/api/foods');
    loadedFoods = await res.json();

    countText.textContent = `${loadedFoods.length} items`;

    if (loadedFoods.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" class="text-center py-4 text-muted">No food items in menu.</td></tr>';
      return;
    }

    tbody.innerHTML = loadedFoods
      .map(
        (food) => `
        <tr>
          <td class="ps-3 tabular-nums">#${food.id}</td>
          <td>
            <div class="fw-semibold">${escapeHtml(food.name)}</div>
            <div class="small text-muted text-truncate" style="max-width: 240px;">
              ${escapeHtml(food.description)}
            </div>
          </td>
          <td>${escapeHtml(food.category)}</td>
          <td class="fw-semibold tabular-nums">₹${Number(food.price).toFixed(2)}</td>
          <td class="pe-3 text-end text-nowrap">
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary me-1 edit-food-btn"
              data-id="${food.id}"
            >
              Edit
            </button>
            <button
              type="button"
              class="btn btn-sm btn-outline-danger delete-food-btn"
              data-id="${food.id}"
            >
              Delete
            </button>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('.edit-food-btn').forEach((btn) => {
      btn.addEventListener('click', () => startEditFood(Number(btn.dataset.id)));
    });

    tbody.querySelectorAll('.delete-food-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteFood(btn));
    });
  } catch {
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center py-4 text-danger">Failed to load foods.</td></tr>';
  }
}

function startEditFood(foodId) {
  const food = loadedFoods.find((f) => Number(f.id) === foodId);
  if (!food) return;

  document.getElementById('editFoodId').value = String(food.id);
  document.getElementById('foodName').value = food.name;
  document.getElementById('foodCategory').value = food.category;
  document.getElementById('foodPrice').value = String(food.price);
  document.getElementById('foodImage').value = food.image;
  document.getElementById('foodDescription').value = food.description;

  document.getElementById('foodFormTitle').textContent = `Edit Food #${food.id}`;
  document.getElementById('saveFoodBtn').textContent = 'Update Food Item';
  document.getElementById('cancelEditBtn').classList.remove('d-none');
}

function resetFoodForm() {
  document.getElementById('foodForm').reset();
  document.getElementById('editFoodId').value = '';
  document.getElementById('foodFormTitle').textContent = 'Add New Food Item';
  document.getElementById('saveFoodBtn').textContent = 'Add Food Item';
  document.getElementById('cancelEditBtn').classList.add('d-none');
}

async function handleDeleteFood(btn) {
  const id = Number(btn.dataset.id);
  if (btn.dataset.confirm !== 'true') {
    btn.dataset.confirm = 'true';
    btn.textContent = 'Confirm?';
    btn.classList.remove('btn-outline-danger');
    btn.classList.add('btn-danger');
    setTimeout(() => {
      if (btn.isConnected && btn.dataset.confirm === 'true') {
        btn.dataset.confirm = 'false';
        btn.textContent = 'Delete';
        btn.classList.add('btn-outline-danger');
        btn.classList.remove('btn-danger');
      }
    }, 3000);
    return;
  }

  try {
    const res = await fetch(`/api/foods/${id}`, {
      method: 'DELETE',
      headers: adminHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Delete failed.');

    showAdminAlert('Food item deleted successfully.', 'success');
    loadAdminFoods();
  } catch (err) {
    showAdminAlert(err.message, 'danger');
  }
}

async function loadAdminOrders() {
  const tbody = document.getElementById('adminOrdersBody');
  if (!tbody) return;

  try {
    const res = await fetch('/api/orders', {
      headers: adminHeaders(),
    });
    const orders = await res.json();

    if (!res.ok) throw new Error(orders.error || 'Failed to load orders.');

    if (orders.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="6" class="text-center py-4 text-muted">No orders placed yet.</td></tr>';
      return;
    }

    tbody.innerHTML = orders
      .map((order) => {
        const statusClass =
          order.status === 'Delivered'
            ? 'qb-status-delivered'
            : order.status === 'Preparing'
            ? 'qb-status-preparing'
            : 'qb-status-pending';

        const itemsList = (order.items || [])
          .map((i) => `${escapeHtml(i.food_name)} &times; ${i.quantity}`)
          .join('<br />');

        return `
          <tr>
            <td class="ps-3 fw-semibold tabular-nums">#${order.id}</td>
            <td>
              <div class="fw-semibold">${escapeHtml(order.customer_name)}</div>
              <div class="small text-muted tabular-nums">${escapeHtml(order.customer_phone)}</div>
              <div class="small text-muted">${escapeHtml(order.customer_address)}</div>
            </td>
            <td class="small">${itemsList}</td>
            <td class="fw-semibold tabular-nums">₹${Number(order.total_amount).toFixed(2)}</td>
            <td>
              <span class="qb-status ${statusClass}">${escapeHtml(order.status)}</span>
            </td>
            <td class="pe-3">
              <div class="d-flex gap-2 align-items-center">
                <select class="form-select form-select-sm order-status-select" data-id="${order.id}" style="min-width: 120px;">
                  <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
                  <option value="Preparing" ${order.status === 'Preparing' ? 'selected' : ''}>Preparing</option>
                  <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                </select>
                <button
                  type="button"
                  class="btn btn-sm btn-qb-primary update-status-btn"
                  data-id="${order.id}"
                >
                  Save
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('.update-status-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const orderId = Number(btn.dataset.id);
        const select = tbody.querySelector(
          `.order-status-select[data-id="${orderId}"]`
        );
        const newStatus = select ? select.value : 'Pending';
        await updateOrderStatus(orderId, newStatus);
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">${escapeHtml(err.message)}</td></tr>`;
  }
}

async function updateOrderStatus(orderId, status) {
  try {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not update status.');

    showAdminAlert(`Order #${orderId} updated to ${status}.`, 'success');
    loadAdminOrders();
  } catch (err) {
    showAdminAlert(err.message, 'danger');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initAdminAuth();

  const setupForm = document.getElementById('adminSetupForm');
  const loginForm = document.getElementById('adminLoginForm');
  const foodForm = document.getElementById('foodForm');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const logoutBtn = document.getElementById('adminLogoutBtn');
  const refreshOrdersBtn = document.getElementById('refreshOrdersBtn');

  if (setupForm) {
    setupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      document.getElementById('authError').classList.add('d-none');
      const password = document.getElementById('setupPassword').value;

      try {
        const res = await fetch('/api/admin/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Setup failed.');
        adminToken = data.token;
        enterDashboard();
      } catch (err) {
        showAuthError(err.message);
      }
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      document.getElementById('authError').classList.add('d-none');
      const username = document.getElementById('loginUsername').value.trim();
      const password = document.getElementById('loginPassword').value;

      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Invalid credentials.');
        adminToken = data.token;
        enterDashboard();
      } catch (err) {
        showAuthError(err.message);
      }
    });
  }

  if (foodForm) {
    foodForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const editId = document.getElementById('editFoodId').value;
      const payload = {
        name: document.getElementById('foodName').value.trim(),
        category: document.getElementById('foodCategory').value,
        price: Number(document.getElementById('foodPrice').value),
        image: document.getElementById('foodImage').value.trim(),
        description: document.getElementById('foodDescription').value.trim(),
      };

      try {
        const url = editId ? `/api/foods/${editId}` : '/api/foods';
        const method = editId ? 'PUT' : 'POST';

        const res = await fetch(url, {
          method,
          headers: adminHeaders(),
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to save food item.');

        showAdminAlert(
          editId ? 'Food item updated!' : 'New food item added!',
          'success'
        );
        resetFoodForm();
        loadAdminFoods();
      } catch (err) {
        showAdminAlert(err.message, 'danger');
      }
    });
  }

  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', resetFoodForm);
  }

  if (refreshOrdersBtn) {
    refreshOrdersBtn.addEventListener('click', loadAdminOrders);
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: adminHeaders(),
        });
      } catch {
        // Ignore network errors on logout
      }
      adminToken = null;
      resetFoodForm();
      initAdminAuth();
    });
  }
});
