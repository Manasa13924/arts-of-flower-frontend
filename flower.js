// ==========================================
// 1. API & Global State Configuration
// ==========================================
const API_URL = "https://arts-of-flower-backend-1.onrender.com/api/products?page=0&size=100";
const DEFAULT_FLOWER_IMG = "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=600&auto=format&fit=crop&q=80";

window.flowerCatalog = [];
let currentPage = 1;
const itemsPerPage = 12;

function getCatalog() {
  return window.flowerCatalog || [];
}

/**
 * Image URL Resolver
 */
function getValidImageUrl(item) {
  if (!item) return DEFAULT_FLOWER_IMG;

  let rawImg = item.image || item.imageUrl || item.image_url;

  if (rawImg && typeof rawImg === 'string') {
    let strImg = rawImg.trim();
    if (strImg.startsWith("http://") || strImg.startsWith("https://")) {
      return strImg;
    }
  }

  return DEFAULT_FLOWER_IMG;
}

// Storage Helpers
function getCart() {
  return JSON.parse(localStorage.getItem('flower_cart')) || [];
}

function saveCart(cart) {
  localStorage.setItem('flower_cart', JSON.stringify(cart));
  updateBadges();
}

function getWishlist() {
  return JSON.parse(localStorage.getItem('flower_wishlist')) || [];
}

function saveWishlist(wishlist) {
  localStorage.setItem('flower_wishlist', JSON.stringify(wishlist));
  updateBadges();
}

function getOrderHistory() {
  return JSON.parse(localStorage.getItem('flower_order_history')) || [];
}

// Action Handlers
function handleAddToCart(flowerId, event) {
  if (event) event.stopPropagation();

  const catalog = getCatalog();
  const cart = getCart();
  const flower = catalog.find(f => f.id == flowerId);
  if (!flower) return;

  const item = cart.find(i => i.id == flowerId);
  if (item) item.quantity += 1;
  else cart.push({ ...flower, quantity: 1 });

  saveCart(cart);

  const proceed = confirm(`"${flower.name}" added to cart!\n\nDo you want to proceed to payment now?`);
  if (proceed) {
    window.location.href = 'cart.html';
  }
}

function buyAgainPrompt(flowerId) {
  const catalog = getCatalog();
  const flower = catalog.find(f => f.id === flowerId);
  if (!flower) return;

  const confirmBuy = confirm(`Do you want to buy "${flower.name}" again?`);
  if (confirmBuy) {
    handleAddToCart(flowerId);
  }
}

function toggleWishlist(flowerId, event) {
  if (event) event.stopPropagation();
  let wishlist = getWishlist();
  const idx = wishlist.indexOf(flowerId);
  if (idx > -1) wishlist.splice(idx, 1);
  else wishlist.push(flowerId);

  saveWishlist(wishlist);
  updateHomeWishlistHearts();
  initShopPage();
  initWishlistPage();
}

function updateBadges() {
  const cart = getCart();
  let wishlistIds = getWishlist();
  const catalog = getCatalog();

  // If catalog is loaded, clean up deleted IDs from localStorage
  if (catalog && catalog.length > 0) {
    const validCatalogIds = catalog.map(f => f.id);
    const cleanedWishlist = wishlistIds.filter(id => validCatalogIds.includes(id));

    // Auto-remove deleted items permanently if a mismatch is found
    if (cleanedWishlist.length !== wishlistIds.length) {
      wishlistIds = cleanedWishlist;
      localStorage.setItem('flower_wishlist', JSON.stringify(wishlistIds));
    }
  }

  const cBadge = document.getElementById('cart-count');
  const wBadge = document.getElementById('wishlist-count');

  if (cBadge) cBadge.textContent = cart.reduce((s, i) => s + i.quantity, 0);
  if (wBadge) wBadge.textContent = wishlistIds.length;
}

function updateHomeWishlistHearts() {
  const wishlist = getWishlist();

  [1, 2, 3].forEach(id => {
    const btn = document.getElementById(`wish-btn-${id}`);
    if (btn) btn.textContent = wishlist.includes(id) ? '❤️' : '🤍';
  });

  [1, 2, 3].forEach(id => {
    const imgEl = document.querySelector(`#featured-${id} img, [data-home-id="${id}"] img`);
    if (imgEl) {
      imgEl.style.cursor = 'pointer';
      imgEl.onclick = () => openProductModal(id);
    }

    const cartBtn = document.querySelector(`#home-cart-btn-${id}, [onclick*="addToCart(${id})"]`);
    if (cartBtn) {
      cartBtn.onclick = (e) => handleAddToCart(id, e);
    }
  });
}

// ==========================================
// 2. Product Information Modal
// ==========================================
function openProductModal(flowerIdentifier) {
  const catalog = getCatalog();
  const history = getOrderHistory();

  // Try finding in catalog by ID (number or string) or by exact Name
  let flower = catalog.find(f => f.id == flowerIdentifier || f.name === flowerIdentifier);

  // If not found in live catalog, look inside past order history
  if (!flower) {
    flower = history.find(h => h.id == flowerIdentifier || h.name === flowerIdentifier);
  }

  if (!flower) {
    alert("Sorry, detailed info for this item is currently unavailable.");
    return;
  }

  let modal = document.getElementById('product-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'product-modal';
    modal.className = 'modal-overlay';
    document.body.appendChild(modal);
  }

  const priceVal = typeof flower.price === 'number' ? flower.price.toFixed(2) : parseFloat(flower.price) || '0.00';
  const imgUrl = getValidImageUrl(flower);
  const descriptionText = flower.description || flower.desc || 'Freshly handpicked blooms prepared with care. Perfect for gifts, occasions, or adding a vibrant touch to your space.';

  modal.innerHTML = `
    <div class="modal-content">
      <button class="modal-close" onclick="closeProductModal()">×</button>
      <img class="modal-img" src="${imgUrl}" alt="${flower.name}" onerror="this.onerror=null; this.src='${DEFAULT_FLOWER_IMG}';">
      <div class="modal-body">
        <h2 style="font-family:'Playfair Display', serif; margin-bottom:0.5rem;">${flower.name}</h2>
        <p style="color:#f39c12; margin-bottom:0.8rem;">⭐ ${flower.rating || 5} (${flower.reviewsCount || 10} reviews)</p>
        <p style="font-size:1.3rem; font-weight:600; color:#ba6870; margin-bottom:1rem;">₹${priceVal}</p>
        <p style="color:#666; font-size:0.95rem; margin-bottom:1.5rem; line-height:1.6;">
          ${descriptionText}
        </p>
        <button class="btn-primary" onclick="handleAddToCart('${flower.id}'); closeProductModal();">Add to Cart</button>
      </div>
    </div>
  `;

  setTimeout(() => modal.classList.add('active'), 10);
}

function closeProductModal() {
  const modal = document.getElementById('product-modal');
  if (modal) modal.classList.remove('active');
}

// ==========================================
// 3. Page Logic Handlers
// ==========================================
function increaseQuantity(flowerId) {
  const cart = getCart();
  const item = cart.find(i => i.id === flowerId);
  if (item) {
    item.quantity += 1;
    saveCart(cart);
    initCartPage();
    initCheckoutPage();
  }
}

function decreaseQuantity(flowerId) {
  let cart = getCart();
  const item = cart.find(i => i.id === flowerId);
  if (item) {
    if (item.quantity > 1) {
      item.quantity -= 1;
    } else {
      cart = cart.filter(i => i.id !== flowerId);
    }
    saveCart(cart);
    initCartPage();
    initCheckoutPage();
  }
}

function removeFromCart(flowerId) {
  let cart = getCart();
  cart = cart.filter(i => i.id !== flowerId);
  saveCart(cart);
  initCartPage();
  initCheckoutPage();
}

// --- Shop / Products Page ---
function initShopPage() {
  const grid = document.getElementById('shop-grid');
  const searchInput = document.getElementById('search-input');
  if (!grid) return;

  const catalog = getCatalog();
  if (!catalog || catalog.length === 0) {
    grid.innerHTML = `<p style="grid-column: 1 / -1; text-align:center; padding: 2rem;">No products found in database.</p>`;
    return;
  }

  let activeList = [...catalog];

  function renderPage(page) {
    currentPage = page;
    const wishlist = getWishlist();
    const start = (page - 1) * itemsPerPage;
    const paginatedItems = activeList.slice(start, start + itemsPerPage);

    grid.innerHTML = paginatedItems.map(f => {
      const priceVal = typeof f.price === 'number' ? f.price.toFixed(2) : f.price;
      const origPriceVal = f.originalPrice ? (typeof f.originalPrice === 'number' ? f.originalPrice.toFixed(2) : f.originalPrice) : null;
      const imgUrl = getValidImageUrl(f);

      return `
        <div class="flower-card" onclick="openProductModal(${f.id})">
          <button class="wishlist-btn" onclick="toggleWishlist(${f.id}, event)">${wishlist.includes(f.id) ? '❤️' : '🤍'}</button>
          <img src="${imgUrl}" alt="${f.name}" title="Click to view detailed info" onerror="this.onerror=null; this.src='${DEFAULT_FLOWER_IMG}';">
          <div class="card-details">
