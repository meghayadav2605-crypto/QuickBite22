let currentCategory = 'All';
let searchTimer = null;

async function fetchAndRenderMenu() {
  const grid = document.getElementById('menuGrid');
  const searchInput = document.getElementById('searchInput');
  if (!grid) return;

  const search = searchInput ? searchInput.value.trim() : '';
  const params = new URLSearchParams();
  if (currentCategory && currentCategory !== 'All') {
    params.set('category', currentCategory);
  }
  if (search) {
    params.set('search', search);
  }

  try {
    const queryStr = params.toString();
    const url = '/api/foods' + (queryStr ? '?' + queryStr : '');
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to load food menu.');

    const foods = await response.json();
    if (foods.length === 0) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="qb-panel text-center py-5">
            <h2 class="h5 mb-2">No dishes found</h2>
            <p class="text-muted mb-0">Try another keyword or switch category filters.</p>
          </div>
        </div>
      `;
      return;
    }

    const foodMap = new Map(foods.map((f) => [Number(f.id), f]));
    grid.innerHTML = foods.map(createFoodCardHtml).join('');

    grid.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const food = foodMap.get(Number(btn.dataset.foodId));
        if (food) addToCart(food);
      });
    });
  } catch (err) {
    grid.innerHTML = `
      <div class="col-12">
        <div class="alert alert-danger mb-0">${escapeHtml(err.message)}</div>
      </div>
    `;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const filterContainer = document.getElementById('categoryFilters');
  const searchInput = document.getElementById('searchInput');

  if (filterContainer) {
    filterContainer.querySelectorAll('.qb-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterContainer
          .querySelectorAll('.qb-filter-btn')
          .forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.category || 'All';
        fetchAndRenderMenu();
      });
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(fetchAndRenderMenu, 200);
    });
  }

  fetchAndRenderMenu();
});
