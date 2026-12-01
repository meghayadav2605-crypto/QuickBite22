const CART_STORAGE_KEY = 'quickbite_cart';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeImageSrc(url) {
  if (!url || typeof url !== 'string') return '/images/margherita-pizza.jpg';
  const trimmed = url.trim();
  if (trimmed.startsWith('/images/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    // Fall back to default local image
  }
  return '/images/margherita-pizza.jpg';
}

function handleImageError(imgEl, label) {
  const parent = imgEl.parentElement;
  if (!parent) return;
  const fallback = document.createElement('div');
  fallback.className = 'qb-img-fallback';
  fallback.innerHTML =
    '<i class="bi bi-cup-hot fs-2 mb-2" style="color: var(--qb-orange);"></i>' +
    '<div class="small fw-semibold">' +
    escapeHtml(label || 'QuickBite Dish') +
    '</div>';
  parent.replaceChild(fallback, imgEl);
}

function getCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  updateNavCartCount();
}

function clearCart() {
  localStorage.removeItem(CART_STORAGE_KEY);
  updateNavCartCount();
}

function addToCart(food) {
  const cart = getCart();
  const existing = cart.find((item) => Number(item.id) === Number(food.id));

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: Number(food.id),
      name: food.name,
      price: Number(food.price),
      category: food.category,
      image: safeImageSrc(food.image),
      quantity: 1,
    });
  }

  saveCart(cart);
  showToast(`Added "${food.name}" to cart`);
}

function updateNavCartCount() {
  const badge = document.getElementById('navCartCount');
  if (!badge) return;
  const cart = getCart();
  const totalQty = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  badge.textContent = String(totalQty);
}

function showToast(message) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'qb-toast mb-2';
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2400);
}

function createFoodCardHtml(food) {
  const safeName = escapeHtml(food.name);
  const safeCategory = escapeHtml(food.category);
  const safeDesc = escapeHtml(food.description);
  const safeImg = escapeHtml(safeImageSrc(food.image));
  const formattedPrice = Number(food.price).toFixed(2);

  return `
    <div class="col-md-6 col-lg-4">
      <article class="qb-card">
        <div class="qb-card-img-wrap">
          <img
            src="${safeImg}"
            alt="${safeName}"
            referrerpolicy="no-referrer"
            onerror="handleImageError(this, '${safeName}')"
          />
        </div>
        <div class="qb-card-body">
          <div class="qb-category-text">${safeCategory}</div>
          <h3 class="qb-food-title">${safeName}</h3>
          <p class="qb-food-desc">${safeDesc}</p>
          <div class="d-flex justify-content-between align-items-center pt-2 border-top">
            <span class="qb-price tabular-nums">₹${formattedPrice}</span>
            <button
              type="button"
              class="btn btn-qb-primary btn-sm add-to-cart-btn"
              data-food-id="${Number(food.id)}"
            >
              Add to Cart
            </button>
          </div>
        </div>
      </article>
    </div>
  `;
}

async function loadFeaturedFoods() {
  const grid = document.getElementById('featuredFoodsGrid');
  if (!grid) return;

  try {
    const response = await fetch('/api/foods');
    if (!response.ok) throw new Error('Unable to load featured dishes.');
    const foods = await response.json();

    const featured = foods.slice(0, 3);
    if (featured.length === 0) {
      grid.innerHTML =
        '<div class="col-12"><div class="qb-panel text-center py-4 text-muted">No dishes available yet.</div></div>';
      return;
    }

    const foodMap = new Map(featured.map((f) => [Number(f.id), f]));
    grid.innerHTML = featured.map(createFoodCardHtml).join('');

    grid.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const food = foodMap.get(Number(btn.dataset.foodId));
        if (food) addToCart(food);
      });
    });
  } catch (err) {
    grid.innerHTML = `
      <div class="col-12">
        <div class="alert alert-warning mb-0">${escapeHtml(err.message)}</div>
      </div>
    `;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updateNavCartCount();
  loadFeaturedFoods();
});
