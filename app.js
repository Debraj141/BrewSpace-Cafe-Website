/**
 * ==========================================
 * 1. DATA & STATE (Configuration)
 * ==========================================
 */
const DEFAULT_PRODUCTS = [
  { id: "p1", name: "Flat White", category: "Hot Coffee", price: 180, description: "Velvety microfoam over a double espresso.", image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=700&q=80", popular: true },
  { id: "p2", name: "Caramel Latte", category: "Hot Coffee", price: 210, description: "Espresso, silky milk and a caramel swirl.", image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=700&q=80", popular: true },
  { id: "p3", name: "Iced Spanish Latte", category: "Cold Coffee", price: 230, description: "Bold espresso with chilled sweet milk.", image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=700&q=80", popular: true },
  { id: "p4", name: "Cold Brew", category: "Cold Coffee", price: 190, description: "Slow-steeped, smooth and refreshingly bright.", image: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=700&q=80", popular: false },
  { id: "p5", name: "Matcha Latte", category: "Tea", price: 220, description: "Earthy ceremonial-style matcha with milk.", image: "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=700&q=80", popular: false },
  { id: "p6", name: "Masala Chai", category: "Tea", price: 100, description: "Black tea simmered with warming spices.", image: "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=700&q=80", popular: false },
  { id: "p7", name: "Butter Croissant", category: "Bakes & Bites", price: 140, description: "Flaky, golden layers baked fresh each morning.", image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80", popular: true },
  { id: "p8", name: "Chocolate Brownie", category: "Bakes & Bites", price: 160, description: "Rich chocolate centre with a delicate crust.", image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=700&q=80", popular: false }
];

const imageFallback = "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=700&q=80";

// State Variables
let products = readStorage("brewspace_products", DEFAULT_PRODUCTS);
let cart = readStorage("brewspace_cart", []);
let activeCategory = "All";
let searchTerm = "";
let toastTimer;

/**
 * ==========================================
 * 2. UTILITIES (Helpers)
 * ==========================================
 */
// DOM Selectors
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Formatting & Storage
const formatMoney = (amount) => "₹" + Number(amount).toLocaleString("en-IN");
const saveProducts = () => localStorage.setItem("brewspace_products", JSON.stringify(products));
const saveCart = () => localStorage.setItem("brewspace_cart", JSON.stringify(cart));

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

// Security & Notifications
function safeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function showNotification(message) {
  const toastEl = $("#toast");
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2300);
}

/**
 * ==========================================
 * 3. MENU COMPONENT (Front Page)
 * ==========================================
 */
function renderCategories() {
  const categories = ["All", "Hot Coffee", "Cold Coffee", "Tea", "Bakes & Bites"];
  const tabsContainer = $("#categoryTabs");
  
  tabsContainer.innerHTML = categories.map(category => {
    const isActive = activeCategory === category ? "active" : "";
    return `<button class="category-tab ${isActive}" data-category="${safeHTML(category)}">${safeHTML(category)}</button>`;
  }).join("");
}

function renderMenu() {
  const menuContainer = $("#menuGrid");
  
  // Filter products based on category and search term
  const filteredProducts = products.filter(product => {
    const matchesCategory = activeCategory === "All" || product.category === activeCategory;
    const searchString = `${product.name} ${product.description} ${product.category}`.toLowerCase();
    const matchesSearch = searchString.includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  if (filteredProducts.length === 0) {
    menuContainer.innerHTML = `<div class="empty-state">No menu items found. Try another search.</div>`;
    return;
  }

  // Generate HTML for products
  menuContainer.innerHTML = filteredProducts.map(product => {
    const bestSellerBadge = product.popular ? '<span class="product-badge">Bestseller</span>' : "";
    const imageSrc = safeHTML(product.image || imageFallback);
    
    return `
      <article class="product-card">
        <div class="product-image-wrap">
          <img class="product-image" src="${imageSrc}" alt="${safeHTML(product.name)}" loading="lazy" onerror="this.onerror=null;this.src='${imageFallback}'">
          ${bestSellerBadge}
          <button class="add-button" data-add="${safeHTML(product.id)}" aria-label="Add ${safeHTML(product.name)} to bag">+</button>
        </div>
        <div class="product-meta">
          <h3>${safeHTML(product.name)}</h3>
          <span class="price">${formatMoney(product.price)}</span>
        </div>
        <p class="product-description">${safeHTML(product.description)}</p>
      </article>
    `;
  }).join("");
}

/**
 * ==========================================
 * 4. BAG / CART COMPONENT
 * ==========================================
 */
function getCartCount() {
  return cart.reduce((total, item) => total + item.qty, 0);
}

function getCartTotal() {
  return cart.reduce((total, item) => {
    const product = products.find(p => p.id === item.id);
    return total + (product ? product.price * item.qty : 0);
  }, 0);
}

function renderCart() {
  $("#cartCount").textContent = getCartCount();
  
  // Clean up invalid items that might have been deleted by admin
  const validCartItems = cart.filter(cartItem => products.some(product => product.id === cartItem.id));
  if (validCartItems.length !== cart.length) {
    cart = validCartItems;
    saveCart();
  }

  const cartContainer = $("#cartItems");
  const cartBottom = $("#cartBottom");

  if (validCartItems.length === 0) {
    cartContainer.innerHTML = `
      <div class="empty-state">
        <p>Your bag is taking a little coffee break.</p>
        <button class="button button-outline" id="emptyBrowse">Explore the menu</button>
      </div>`;
    cartBottom.innerHTML = "";
    return;
  }

  // Generate HTML for cart items
  cartContainer.innerHTML = validCartItems.map(item => {
    const product = products.find(p => p.id === item.id);
    return `
      <div class="cart-line">
        <img src="${safeHTML(product.image || imageFallback)}" alt="">
        <div>
          <h3>${safeHTML(product.name)}</h3>
          <p>${formatMoney(product.price)} each</p>
          <div class="quantity">
            <button data-qty="${safeHTML(product.id)}" data-delta="-1" aria-label="Decrease ${safeHTML(product.name)}">−</button>
            <span>${item.qty}</span>
            <button data-qty="${safeHTML(product.id)}" data-delta="1" aria-label="Increase ${safeHTML(product.name)}">+</button>
          </div>
        </div>
        <span class="cart-line-price">${formatMoney(product.price * item.qty)}</span>
      </div>
    `;
  }).join("");

  // Generate HTML for cart checkout summary
  cartBottom.innerHTML = `
    <div class="subtotal-row">
      <span>Subtotal</span>
      <span>${formatMoney(getCartTotal())}</span>
    </div>
    <button class="button button-dark button-full" id="checkoutOpen">Continue to checkout <span>↗</span></button>
    <p class="fine-print">Taxes and payment are not included in this demo.</p>
  `;
}

function addToCart(productId) {
  if (!products.some(p => p.id === productId)) return;
  
  const existingItem = cart.find(item => item.id === productId);
  if (existingItem) {
    existingItem.qty++;
  } else {
    cart.push({ id: productId, qty: 1 });
  }
  
  saveCart();
  renderCart();
  showNotification("Added to your bag.");
}

function changeQuantity(productId, delta) {
  const item = cart.find(i => i.id === productId);
  if (!item) return;
  
  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== productId);
  }
  
  saveCart();
  renderCart();
}

/**
 * ==========================================
 * 5. ADMIN & PRODUCT DETAILS COMPONENT
 * ==========================================
 */
function renderAdminList() {
  const adminListContainer = $("#adminList");
  $("#adminProductCount").textContent = `${products.length} items`;
  
  adminListContainer.innerHTML = products.map(product => `
    <div class="admin-row">
      <img src="${safeHTML(product.image || imageFallback)}" alt="">
      <div class="admin-row-info">
        <strong>${safeHTML(product.name)} · ${formatMoney(product.price)}</strong>
        <small>${safeHTML(product.category)}${product.popular ? " · Bestseller" : ""}</small>
      </div>
      <button data-edit="${safeHTML(product.id)}">Edit</button>
      <button data-delete="${safeHTML(product.id)}">Delete</button>
    </div>
  `).join("");
}

function clearProductForm() {
  $("#productForm").reset();
  $('#productForm [name="id"]').value = "";
  $("#saveProduct").textContent = "Add product";
}

function populateEditForm(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;
  
  const form = $("#productForm");
  form.elements.id.value = product.id;
  form.elements.name.value = product.name;
  form.elements.price.value = product.price;
  form.elements.category.value = product.category;
  form.elements.description.value = product.description;
  form.elements.image.value = product.image || "";
  form.elements.popular.checked = !!product.popular;
  
  $("#saveProduct").textContent = "Save changes";
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * ==========================================
 * 6. UI MODALS & OVERLAYS COMPONENT
 * ==========================================
 */
function openLayer(layerId) {
  closeLayers();
  $("#overlay").classList.add("open");
  const layer = $("#" + layerId);
  layer.classList.add("open");
  layer.setAttribute("aria-hidden", "false");
  
  if (layerId === "cartDrawer") renderCart();
}

function closeLayers() {
  ["cartDrawer", "checkoutModal", "adminModal"].forEach(id => {
    const el = $("#" + id);
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  });
  $("#overlay").classList.remove("open");
}

function generateOrderId() {
  return "BS-" + Math.random().toString(36).slice(2, 7).toUpperCase();
}

/**
 * ==========================================
 * 7. EVENT LISTENERS & INITIALIZATION
 * ==========================================
 */
function setupEventListeners() {
  // Navigation & UI Triggers
  $("#categoryTabs").addEventListener("click", e => {
    const button = e.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    renderCategories();
    renderMenu();
  });

  $("#menuSearch").addEventListener("input", e => {
    searchTerm = e.target.value;
    renderMenu();
  });

  $("#menuGrid").addEventListener("click", e => {
    const addButton = e.target.closest("[data-add]");
    if (addButton) addToCart(addButton.dataset.add);
  });

  $("#cartOpen").addEventListener("click", () => openLayer("cartDrawer"));
  $("#adminOpen").addEventListener("click", () => { renderAdminList(); openLayer("adminModal"); });
  $("#visitMenu").addEventListener("click", () => $("#menu").scrollIntoView({ behavior: "smooth" }));
  $("#mobileMenu").addEventListener("click", () => $(".desktop-nav").classList.toggle("open"));
  
  $$(".desktop-nav a").forEach(link => link.addEventListener("click", () => $(".desktop-nav").classList.remove("open")));
  
  // Modal Interactions
  $("#overlay").addEventListener("click", closeLayers);
  $$("[data-close]").forEach(btn => btn.addEventListener("click", closeLayers));
  
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      closeLayers();
      $("#confirmation").classList.remove("open");
      $("#confirmation").setAttribute("aria-hidden", "true");
    }
  });

  // Cart Interactions
  $("#cartItems").addEventListener("click", e => {
    const qtyBtn = e.target.closest("[data-qty]");
    if (qtyBtn) changeQuantity(qtyBtn.dataset.qty, Number(qtyBtn.dataset.delta));
    
    if (e.target.id === "emptyBrowse") {
      closeLayers();
      $("#menu").scrollIntoView({ behavior: "smooth" });
    }
  });

  $("#cartBottom").addEventListener("click", e => {
    if (e.target.closest("#checkoutOpen")) {
      if (!cart.length) return;
      $("#checkoutTotal").textContent = formatMoney(getCartTotal());
      openLayer("checkoutModal");
    }
  });

  // Checkout Form Submission
  $("#checkoutForm").addEventListener("submit", e => {
    e.preventDefault();
    if (!cart.length) {
      showNotification("Your bag is empty.");
      return;
    }
    
    const form = new FormData(e.currentTarget);
    const orderId = generateOrderId();
    const orderItems = cart.map(item => {
      const product = products.find(p => p.id === item.id);
      return { name: product.name, price: product.price, qty: item.qty };
    });
    const totalAmount = getCartTotal();
    
    const newOrder = {
      id: orderId,
      customer: form.get("customer"),
      orderType: form.get("orderType"),
      table: form.get("table"),
      notes: form.get("notes"),
      items: orderItems,
      total: totalAmount,
      createdAt: new Date().toISOString()
    };
    
    const history = readStorage("brewspace_orders", []);
    history.unshift(newOrder);
    localStorage.setItem("brewspace_orders", JSON.stringify(history.slice(0, 30)));
    
    // Build Receipt HTML
    $("#confirmationText").textContent = `Thanks, ${newOrder.customer}. Your ${newOrder.orderType.toLowerCase()} demo order is ready in the local receipt.`;
    
    const itemsHTML = orderItems.map(item => `
      <div class="receipt-row">
        <span>${safeHTML(item.name)} × ${item.qty}</span>
        <span>${formatMoney(item.price * item.qty)}</span>
      </div>
    `).join("");

    $("#receipt").innerHTML = `
      <div class="receipt-row">
        <span>Order number</span>
        <strong>${safeHTML(orderId)}</strong>
      </div>
      <div class="receipt-row">
        <span>Order type</span>
        <span>${safeHTML(newOrder.orderType)}${newOrder.table ? ` · ${safeHTML(newOrder.table)}` : ""}</span>
      </div>
      ${itemsHTML}
      ${newOrder.notes ? `<p>Note: ${safeHTML(newOrder.notes)}</p>` : ""}
      <div class="receipt-row receipt-total">
        <span>Total</span>
        <strong>${formatMoney(totalAmount)}</strong>
      </div>
    `;
    
    // Reset and show confirmation
    cart = [];
    saveCart();
    renderCart();
    closeLayers();
    $("#checkoutForm").reset();
    
    const confirmModal = $("#confirmation");
    confirmModal.classList.add("open");
    confirmModal.setAttribute("aria-hidden", "false");
  });

  $("#finishOrder").addEventListener("click", () => {
    $("#confirmation").classList.remove("open");
    $("#confirmation").setAttribute("aria-hidden", "true");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Admin Form Submission
  $("#productForm").addEventListener("submit", e => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const productId = formData.get("id") || "p" + Date.now();
    const existingProduct = products.find(p => p.id === productId);
    
    const newProduct = {
      id: productId,
      name: String(formData.get("name")).trim(),
      price: Number(formData.get("price")),
      category: formData.get("category"),
      description: String(formData.get("description")).trim(),
      image: String(formData.get("image")).trim() || imageFallback,
      popular: formData.get("popular") === "on"
    };
    
    if (!newProduct.name || !Number.isFinite(newProduct.price) || newProduct.price < 1) {
      showNotification("Enter a valid name and price.");
      return;
    }
    
    if (existingProduct) {
      products = products.map(p => p.id === productId ? newProduct : p);
    } else {
      products.push(newProduct);
    }
    
    saveProducts();
    renderMenu();
    renderAdminList();
    renderCart();
    clearProductForm();
    showNotification(existingProduct ? "Product updated." : "Product added.");
  });

  $("#adminList").addEventListener("click", e => {
    const editBtn = e.target.closest("[data-edit]");
    const deleteBtn = e.target.closest("[data-delete]");
    
    if (editBtn) populateEditForm(editBtn.dataset.edit);
    
    if (deleteBtn) {
      const product = products.find(p => p.id === deleteBtn.dataset.delete);
      if (!product || !confirm(`Delete ${product.name} from the menu?`)) return;
      
      products = products.filter(p => p.id !== product.id);
      cart = cart.filter(item => item.id !== product.id);
      
      saveProducts();
      saveCart();
      renderMenu();
      renderAdminList();
      renderCart();
      showNotification("Product deleted.");
    }
  });

  $("#cancelEdit").addEventListener("click", clearProductForm);

  $("#resetMenu").addEventListener("click", () => {
    if (!confirm("Reset the menu to the original sample products?")) return;
    
    products = structuredClone(DEFAULT_PRODUCTS);
    saveProducts();
    renderMenu();
    renderAdminList();
    renderCart();
    clearProductForm();
    showNotification("Sample menu restored.");
  });
}

function init() {
  $("#year").textContent = new Date().getFullYear();
  
  // Render Initial UI Components
  renderCategories();
  renderMenu();
  renderCart();
  renderAdminList();
  
  // Boot up logic
  setupEventListeners();
}

// Start application
init();