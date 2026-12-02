(() => {
  "use strict";

  const STORAGE = {
    brand: "hz-essence-brand-v1",
    products: "hz-essence-products-v1",
    cart: "hz-essence-cart-v1"
  };
  const DEFAULT_BRAND = { name: "HZ ESSENCE", tagline: "La firma invisible de tu elegancia." };
  const INITIAL_PRODUCTS = Array.isArray(window.HZ_ESSENCE_INITIAL_PRODUCTS)
    ? window.HZ_ESSENCE_INITIAL_PRODUCTS
    : [];
  const PRODUCT_IMAGE_MIGRATIONS = {
    "pdf-009": { name: "9PM REBEL", from: "assets/products/pdf-009.jpg", to: "assets/products/web-9pm-rebel.png" },
    "pdf-094": { name: "BHARARA ROSE", from: "assets/products/pdf-094.jpg", to: "assets/products/web-bharara-rose.jpg" },
    "pdf-117": { name: "JPG ULTRA MALE", from: "assets/products/pdf-117.jpg", to: "assets/products/web-ultra-male.jpg" }
  };
  const usdNumber = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const currency = {
    ves: new Intl.NumberFormat("es-VE", { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  };

  const state = {
    brand: { ...DEFAULT_BRAND },
    products: [],
    cart: {},
    category: "Todas",
    query: "",
    sort: "featured",
    activeView: "store",
    toastTimer: null
  };
  const byId = (id) => document.getElementById(id);
  const app = document.body;

  function readStorage(key, fallback, validator) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      if (validator && !validator(parsed)) throw new Error("Formato de datos no válido.");
      return parsed;
    } catch (error) {
      console.error(`No se pudo leer ${key}:`, error);
      showToast(`No se pudieron leer algunos datos guardados. Se muestran valores vacíos o predeterminados. (${error.message})`);
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`No se pudo guardar ${key}:`, error);
      showToast(`No se pudieron guardar los cambios en este navegador. (${error.message})`);
      return false;
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function formatUsd(value) {
    return `$${usdNumber.format(value)}`;
  }

  function formatBs(value) {
    return `Bs. ${currency.ves.format(value)}`;
  }

  function showToast(message) {
    const toast = byId("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 4000);
  }

  function newId() {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") return globalThis.crypto.randomUUID();
    return `product-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function isProduct(value) {
    return value && typeof value === "object" &&
      typeof value.id === "string" && typeof value.name === "string" &&
      typeof value.description === "string" && typeof value.category === "string" &&
      typeof value.size === "string" && Number.isFinite(value.usdPrice) &&
      Number.isFinite(value.vesPrice) && value.usdPrice > 0 &&
      value.vesPrice > 0 && (value.image === undefined || typeof value.image === "string");
  }

  function normalizeProduct(value, index) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`El producto ${index + 1} no contiene un objeto válido.`);
    }
    if (value.image !== undefined && typeof value.image !== "string") {
      throw new Error(`La imagen del producto ${index + 1} debe ser una ruta de texto.`);
    }
    const usdPrice = Number(value.usdPrice ?? value.priceUSD ?? value.precioUSD);
    const vesPrice = Number(value.vesPrice ?? value.bsPrice ?? value.precioBs ?? value.priceVES);
    const product = {
      id: typeof value.id === "string" && value.id.trim() ? value.id : newId(),
      name: String(value.name ?? value.nombre ?? "").trim(),
      description: String(value.description ?? value.descripcion ?? "").trim(),
      category: String(value.category ?? value.categoria ?? "").trim(),
      size: String(value.size ?? value.tamano ?? value.tamaño ?? "").trim(),
      image: String(value.image ?? "").trim(),
      usdPrice,
      vesPrice
    };
    if (!product.name) throw new Error(`El producto ${index + 1} no tiene nombre.`);
    if (!Number.isFinite(usdPrice) || usdPrice <= 0) throw new Error(`El precio USD del producto ${index + 1} debe ser mayor que cero.`);
    if (!Number.isFinite(vesPrice) || vesPrice <= 0) throw new Error(`El precio en Bs del producto ${index + 1} debe ser mayor que cero.`);
    return product;
  }

  function loadState() {
    const brand = readStorage(STORAGE.brand, DEFAULT_BRAND, (value) =>
      value && typeof value.name === "string" && typeof value.tagline === "string");
    const storedProducts = readStorage(STORAGE.products, INITIAL_PRODUCTS, (value) =>
      Array.isArray(value) && value.every(isProduct));
    let productsChanged = false;
    const products = storedProducts.map((product) => {
      const migration = PRODUCT_IMAGE_MIGRATIONS[product.id];
      if (!migration || product.name !== migration.name || product.image !== migration.from) return product;
      productsChanged = true;
      return { ...product, image: migration.to };
    });
    const cart = readStorage(STORAGE.cart, {}, (value) =>
      value && typeof value === "object" && !Array.isArray(value) &&
      Object.entries(value).every(([id, quantity]) => typeof id === "string" && Number.isInteger(quantity) && quantity > 0));
    state.brand = brand;
    state.products = products;
    state.cart = cart;
    if (productsChanged) saveStorage(STORAGE.products, products);
  }

  function setBrand(brand) {
    state.brand = brand;
    document.querySelectorAll("[data-brand]").forEach((element) => { element.textContent = brand.name; });
    document.querySelectorAll("[data-tagline]").forEach((element) => { element.textContent = brand.tagline; });
    document.title = `${brand.name} — ${brand.tagline}`;
    byId("brand-name-input").value = brand.name;
    byId("brand-tagline-input").value = brand.tagline;
  }

  function productCard(product, index) {
    const image = product.image
      ? `<img class="product-photo" src="${escapeHtml(product.image)}" alt="Fotografía de ${escapeHtml(product.name)}" loading="lazy" decoding="async">`
      : "";
    return `<article class="product-card">
      <div class="product-image">
        <div class="product-silhouette" aria-hidden="true">
          <div class="product-cap"></div><div class="product-neck"></div>
          <div class="product-bottle"><span>H<span style="color:#b69055">✳</span>E</span><small>EAU DE PARFUM</small></div>
        </div>
        ${image}
        <span class="product-badge">Mayor · USD</span>
        <button class="product-quick-add" data-action="add-to-cart" data-id="${escapeHtml(product.id)}" aria-label="Agregar ${escapeHtml(product.name)} al carrito">+</button>
      </div>
      <div class="product-info">
        ${product.category ? `<p class="product-category">${escapeHtml(product.category)}</p>` : ""}
        <h3 class="product-title">${escapeHtml(product.name)}</h3>
        ${product.size ? `<p class="product-size">${escapeHtml(product.size)}</p>` : ""}
        ${product.description ? `<p class="product-description">${escapeHtml(product.description)}</p>` : ""}
        <div class="product-prices"><span class="product-price-usd">${formatUsd(product.usdPrice)}</span><span class="product-price-bs">${formatBs(product.vesPrice)}</span></div>
        <span class="price-caption">Tarifa Mayor en USD · precio Detal en Bs.</span>
      </div>
    </article>`;
  }

  function visibleProducts() {
    const query = state.query.trim().toLocaleLowerCase("es");
    const products = state.products.filter((product) => {
      const matchesCategory = state.category === "Todas" || product.category === state.category;
      const haystack = `${product.name} ${product.description} ${product.category} ${product.size}`.toLocaleLowerCase("es");
      return matchesCategory && (!query || haystack.includes(query));
    });
    const sorters = {
      featured: (a, b) => a.name.localeCompare(b.name, "es"),
      name: (a, b) => a.name.localeCompare(b.name, "es"),
      "price-low": (a, b) => a.usdPrice - b.usdPrice,
      "price-high": (a, b) => b.usdPrice - a.usdPrice
    };
    return products.sort(sorters[state.sort] || sorters.featured);
  }

  function renderCategories() {
    const categories = ["Todas", ...new Set(state.products.map((product) => product.category).filter(Boolean))];
    if (!categories.includes(state.category)) state.category = "Todas";
    byId("category-filters").innerHTML = categories.map((category) =>
      `<button class="filter-pill${category === state.category ? " is-selected" : ""}" data-action="filter-category" data-category="${escapeHtml(category)}">${escapeHtml(category)}</button>`
    ).join("");
  }

  function renderProducts() {
    renderCategories();
    const products = visibleProducts();
    byId("results-count").textContent = `${products.length} ${products.length === 1 ? "fragancia" : "fragancias"}`;
    byId("product-grid").innerHTML = products.map(productCard).join("");
    const empty = byId("catalog-empty");
    empty.hidden = products.length > 0;
    byId("empty-title").textContent = state.products.length === 0
      ? "Estamos preparando la colección."
      : "No encontramos esa fragancia.";
    byId("empty-description").textContent = state.products.length === 0
      ? "Muy pronto podrás explorar fragancias seleccionadas para ti."
      : "Prueba con otro nombre o familia olfativa.";
    byId("catalog-empty").querySelector(".text-button").hidden = state.products.length > 0;
  }

  function renderAdminProducts() {
    const body = byId("admin-products");
    const empty = byId("admin-empty");
    byId("admin-product-count").textContent = state.products.length;
    empty.hidden = state.products.length > 0;
    body.innerHTML = state.products.map((product) => `<tr>
      <td><span class="table-product-name">${escapeHtml(product.name)}</span><span class="table-category">${escapeHtml(product.category || "Sin familia")}</span></td>
      <td>${formatUsd(product.usdPrice)}</td>
      <td>${formatBs(product.vesPrice)}</td>
      <td><button class="table-action" data-action="edit-product" data-id="${escapeHtml(product.id)}">Editar</button><button class="table-action delete-action" data-action="delete-product" data-id="${escapeHtml(product.id)}">Eliminar</button></td>
    </tr>`).join("");
  }

  function cartProducts() {
    return Object.entries(state.cart).map(([id, quantity]) => {
      const product = state.products.find((item) => item.id === id);
      return product ? { product, quantity } : null;
    }).filter(Boolean);
  }

  function cartTotals() {
    return cartProducts().reduce((totals, line) => {
      totals.usd += line.product.usdPrice * line.quantity;
      totals.ves += line.product.vesPrice * line.quantity;
      totals.count += line.quantity;
      return totals;
    }, { usd: 0, ves: 0, count: 0 });
  }

  function renderCartCount() {
    const count = cartTotals().count;
    byId("cart-count").textContent = count;
    byId("mobile-cart-count").textContent = count;
  }

  function renderCart() {
    const lines = cartProducts();
    const totals = cartTotals();
    const dialog = byId("cart-dialog");
    const header = `<div class="dialog-content"><div class="dialog-header"><div><p class="eyebrow">TU SELECCIÓN</p><h2 id="cart-title">Mi bolsa <span class="product-total">(${totals.count})</span></h2></div><button class="dialog-close" data-action="close-dialog" aria-label="Cerrar">×</button></div>`;
    if (!lines.length) {
      dialog.innerHTML = `${header}<div class="cart-empty"><span aria-hidden="true">✳</span><h3>Tu bolsa está esperando.</h3><p>Explora la colección y agrega tus fragancias favoritas.</p><button class="button button-dark" data-action="close-and-shop">Explorar fragancias</button></div></div>`;
      return;
    }
    const rows = lines.map(({ product, quantity }) => `<div class="cart-line">
      <div><h3 class="cart-line-title">${escapeHtml(product.name)}</h3><span class="cart-line-subtitle">${escapeHtml(product.size || product.category || "Fragancia")}</span>
        <div class="cart-line-controls"><button class="qty-button" data-action="change-qty" data-id="${escapeHtml(product.id)}" data-delta="-1" aria-label="Quitar una unidad">−</button><span class="qty-value">${quantity}</span><button class="qty-button" data-action="change-qty" data-id="${escapeHtml(product.id)}" data-delta="1" aria-label="Agregar una unidad">+</button><button class="remove-line" data-action="remove-cart" data-id="${escapeHtml(product.id)}">Quitar</button></div>
      </div><div class="cart-line-price">${formatUsd(product.usdPrice * quantity)}<span>${formatBs(product.vesPrice * quantity)}</span></div>
    </div>`).join("");
    dialog.innerHTML = `${header}<div class="cart-lines">${rows}</div>
      <div class="cart-totals"><div class="cart-total-row offer"><span>Total Mayor en USD · oferta</span><strong>${formatUsd(totals.usd)}</strong></div><div class="cart-total-row"><span>Total Detal en bolívares</span><strong>${formatBs(totals.ves)}</strong></div></div>
      <p class="cart-note">Elige la tarifa Mayor en USD para aprovechar la oferta. Los importes se muestran como aparecen en el catálogo, sin conversión automática.</p>
      <div class="cart-footer"><button class="button button-dark" data-action="checkout">Preparar mi pedido <span aria-hidden="true">↗</span></button><button class="text-button" data-action="continue-shopping">Seguir explorando</button></div></div>`;
  }

  function renderAll() {
    setBrand(state.brand);
    renderProducts();
    renderAdminProducts();
    renderCartCount();
  }

  function navigate(view) {
    state.activeView = view === "admin" ? "admin" : "store";
    byId("store-view").hidden = state.activeView !== "store";
    byId("admin-view").hidden = state.activeView !== "admin";
    document.querySelectorAll(".nav-link").forEach((link) => {
      link.classList.toggle("is-active", link.dataset.view === state.activeView);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (state.activeView === "admin") renderAdminProducts();
  }

  function closeDialog(dialog) {
    if (dialog.open) dialog.close();
  }

  function openProductForm(product = null) {
    const editing = Boolean(product);
    const dialog = byId("product-dialog");
    dialog.innerHTML = `<div class="dialog-content">
      <div class="dialog-header"><div><p class="eyebrow">CATÁLOGO</p><h2 id="product-dialog-title">${editing ? "Editar fragancia" : "Agregar fragancia"}</h2></div><button class="dialog-close" data-action="close-dialog" aria-label="Cerrar">×</button></div>
      <form class="product-form" id="product-form" data-id="${editing ? escapeHtml(product.id) : ""}">
        <label class="full-width">Nombre del perfume<input name="name" maxlength="80" required value="${escapeHtml(product?.name || "")}" placeholder="Nombre exacto del catálogo"></label>
        <label>Familia olfativa<input name="category" maxlength="50" value="${escapeHtml(product?.category || "")}" placeholder="Ej. floral"></label>
        <label>Tamaño<input name="size" maxlength="30" value="${escapeHtml(product?.size || "")}" placeholder="Ej. 100 ml"></label>
        <label>Precio Mayor en USD · oferta<input name="usdPrice" type="number" min="0.01" step="0.01" required value="${editing ? product.usdPrice : ""}" placeholder="0.00"></label>
        <label>Precio Detal en bolívares<input name="vesPrice" type="number" min="0.02" step="0.01" required value="${editing ? product.vesPrice : ""}" placeholder="0.00"></label>
        <label class="full-width">Descripción (opcional)<textarea name="description" maxlength="240" placeholder="Notas, carácter o detalles de esta fragancia">${escapeHtml(product?.description || "")}</textarea></label>
        <p class="form-help">USD usa la tarifa Mayor y Bs la tarifa Detal del catálogo. Ambos importes se editan por separado; no se calcula una tasa de cambio.</p>
        <div class="form-buttons"><button class="button button-outline" type="button" data-action="close-dialog">Cancelar</button><button class="button button-dark" type="submit">${editing ? "Guardar cambios" : "Agregar al catálogo"}</button></div>
      </form></div>`;
    dialog.showModal();
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let value = "";
    let quoted = false;
    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];
      if (quoted) {
        if (character === '"' && text[index + 1] === '"') { value += '"'; index += 1; }
        else if (character === '"') quoted = false;
        else value += character;
      } else if (character === '"' && value.length === 0) quoted = true;
      else if (character === ",") { row.push(value.trim()); value = ""; }
      else if (character === "\n" || character === "\r") {
        if (character === "\r" && text[index + 1] === "\n") index += 1;
        row.push(value.trim());
        if (row.some((cell) => cell !== "")) rows.push(row);
        row = [];
        value = "";
      } else value += character;
    }
    row.push(value.trim());
    if (row.some((cell) => cell !== "")) rows.push(row);
    if (!rows.length) throw new Error("El archivo CSV está vacío.");
    const headers = rows.shift().map((header) => header.replace(/^\uFEFF/, "").toLocaleLowerCase("es"));
    return rows.map((cells, index) => {
      const entry = {};
      headers.forEach((header, column) => { entry[header] = cells[column] || ""; });
      return {
        name: entry.name || entry.nombre,
        description: entry.description || entry.descripcion,
        category: entry.category || entry.categoria,
        size: entry.size || entry.tamano || entry.tamaño,
        image: entry.image,
        usdPrice: entry.usdprice || entry.priceusd || entry.preciousd,
        vesPrice: entry.vesprice || entry.bsprice || entry.preciobs
      };
    });
  }

  async function importFile(file) {
    const text = await file.text();
    const isCsv = file.name.toLocaleLowerCase("es").endsWith(".csv");
    let imported;
    if (isCsv) imported = parseCsv(text);
    else {
      const parsed = JSON.parse(text);
      imported = Array.isArray(parsed) ? parsed : parsed.products;
    }
    if (!Array.isArray(imported) || imported.length === 0) throw new Error("El archivo no contiene productos. Usa un arreglo JSON o una propiedad products.");
    const products = imported.map(normalizeProduct);
    const existingIds = new Set(state.products.map((product) => product.id));
    const existingEntries = new Set(state.products.map((product) =>
      [product.name, product.category, product.size, product.usdPrice, product.vesPrice].join("\u0000")));
    const added = [];
    for (const product of products) {
      if (existingIds.has(product.id)) product.id = newId();
      existingIds.add(product.id);
      const signature = [product.name, product.category, product.size, product.usdPrice, product.vesPrice].join("\u0000");
      if (existingEntries.has(signature)) continue;
      existingEntries.add(signature);
      added.push(product);
    }
    if (!added.length) { showToast("No se importaron productos nuevos: todos ya están en el catálogo."); return; }
    const nextProducts = [...state.products, ...added];
    if (!saveStorage(STORAGE.products, nextProducts)) return;
    state.products = nextProducts;
    renderAll();
    showToast(`${added.length} ${added.length === 1 ? "fragancia importada" : "fragancias importadas"} al catálogo.`);
  }

  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJson() {
    download("hz-essence-catalogo.json", `${JSON.stringify({ brand: state.brand, products: state.products }, null, 2)}\n`, "application/json;charset=utf-8");
    showToast("Respaldo JSON descargado.");
  }

  function exportCsv() {
    const headers = ["name", "description", "category", "size", "image", "usdPrice", "vesPrice"];
    const rows = state.products.map((product) => headers.map((header) =>
      `"${String(product[header] ?? "").replace(/"/g, '""')}"`).join(","));
    download("hz-essence-catalogo.csv", [headers.join(","), ...rows].join("\r\n"), "text/csv;charset=utf-8");
    showToast("Catálogo CSV descargado.");
  }

  function orderSummary(name, contact, method) {
    const lines = cartProducts();
    const totals = cartTotals();
    const isUsd = method === "USD";
    const total = isUsd ? formatUsd(totals.usd) : formatBs(totals.ves);
    const text = [
      `Hola, quiero hacer un pedido en ${state.brand.name}.`,
      `Nombre: ${name}`,
      `Contacto: ${contact}`,
      "",
      ...lines.map(({ product, quantity }) =>
        `${quantity} × ${product.name} — ${isUsd ? formatUsd(product.usdPrice * quantity) : formatBs(product.vesPrice * quantity)}`),
      "",
      `Tarifa elegida: ${isUsd ? "Mayor en USD (oferta)" : "Detal en bolívares"}`,
      `Total: ${total}`
    ].join("\n");
    return {
      id: `HZ-${Date.now().toString(36).toUpperCase()}`,
      customer: { name, contact },
      currency: method,
      lines: lines.map(({ product, quantity }) => ({
        productId: product.id,
        name: product.name,
        quantity,
        usdUnitPrice: product.usdPrice,
        vesUnitPrice: product.vesPrice
      })),
      totals: { usd: totals.usd, ves: totals.ves },
      createdAt: new Date().toISOString(),
      message: text
    };
  }

  function openCheckout() {
    const totals = cartTotals();
    if (!totals.count) return;
    const dialog = byId("checkout-dialog");
    dialog.innerHTML = `<div class="dialog-content"><div class="dialog-header"><div><p class="eyebrow">ÚLTIMO PASO</p><h2 id="checkout-title">Prepara tu pedido</h2></div><button class="dialog-close" data-action="close-dialog" aria-label="Cerrar">×</button></div>
      <form class="checkout-form" id="checkout-form">
        <label>Tu nombre<input name="customerName" maxlength="80" required autocomplete="name" placeholder="Como te llamamos"></label>
        <label>Teléfono o medio de contacto<input name="contact" maxlength="80" required autocomplete="tel" placeholder="Tu número o usuario"></label>
        <div class="currency-options" role="group" aria-label="Moneda del pedido">
          <label class="currency-choice"><input type="radio" name="orderCurrency" value="USD" checked><span>USD · tarifa Mayor (oferta)</span><strong>${formatUsd(totals.usd)}</strong></label>
          <label class="currency-choice"><input type="radio" name="orderCurrency" value="VES"><span>Bs. · tarifa Detal</span><strong>${formatBs(totals.ves)}</strong></label>
        </div>
        <p class="cart-note">Al preparar el pedido se generará un resumen para copiar. No se realizará ningún pago automático.</p>
        <button class="button button-dark" type="submit">Generar resumen de pedido <span aria-hidden="true">↗</span></button>
      </form></div>`;
    byId("cart-dialog").close();
    dialog.showModal();
  }

  app.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "navigate") { navigate(button.dataset.view); if (button.hash) location.hash = button.hash; }
    else if (action === "open-cart") { renderCart(); byId("cart-dialog").showModal(); }
    else if (action === "close-dialog") closeDialog(button.closest("dialog"));
    else if (action === "close-and-shop" || action === "continue-shopping") { closeDialog(byId("cart-dialog")); navigate("store"); location.hash = "catalogo"; }
    else if (action === "new-product") openProductForm();
    else if (action === "edit-product") {
      const product = state.products.find((item) => item.id === id);
      if (product) openProductForm(product);
    } else if (action === "delete-product") {
      const product = state.products.find((item) => item.id === id);
      if (!product || !window.confirm(`¿Eliminar "${product.name}" del catálogo?`)) return;
      const products = state.products.filter((item) => item.id !== id);
      const cart = { ...state.cart };
      delete cart[id];
      if (!saveStorage(STORAGE.products, products) || !saveStorage(STORAGE.cart, cart)) return;
      state.products = products;
      state.cart = cart;
      renderAll();
      showToast("Producto eliminado del catálogo.");
    } else if (action === "add-to-cart") {
      const product = state.products.find((item) => item.id === id);
      if (!product) return;
      state.cart[id] = (state.cart[id] || 0) + 1;
      if (saveStorage(STORAGE.cart, state.cart)) { renderCartCount(); showToast(`${product.name} se agregó a tu bolsa.`); }
    } else if (action === "change-qty") {
      const next = (state.cart[id] || 0) + Number(button.dataset.delta);
      if (next < 1) delete state.cart[id]; else state.cart[id] = next;
      if (saveStorage(STORAGE.cart, state.cart)) { renderCartCount(); renderCart(); }
    } else if (action === "remove-cart") {
      delete state.cart[id];
      if (saveStorage(STORAGE.cart, state.cart)) { renderCartCount(); renderCart(); }
    } else if (action === "filter-category") {
      state.category = button.dataset.category;
      renderProducts();
    } else if (action === "import-file") byId("catalog-file").click();
    else if (action === "export-json") exportJson();
    else if (action === "export-csv") exportCsv();
    else if (action === "checkout") openCheckout();
  });

  app.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    if (form.id === "brand-form") {
      const data = new FormData(form);
      const brand = { name: String(data.get("brandName")).trim(), tagline: String(data.get("tagline")).trim() };
      if (!brand.name || !brand.tagline) return showToast("Completa el nombre y la frase de tu marca.");
      if (saveStorage(STORAGE.brand, brand)) { setBrand(brand); showToast("Identidad de marca guardada."); }
    } else if (form.id === "product-form") {
      const data = new FormData(form);
      const editingId = form.dataset.id;
      let product;
      try {
        product = normalizeProduct({
          id: editingId || newId(),
          name: data.get("name"),
          description: data.get("description"),
          category: data.get("category"),
          size: data.get("size"),
          image: editingId ? state.products.find((item) => item.id === editingId)?.image || "" : "",
          usdPrice: data.get("usdPrice"),
          vesPrice: data.get("vesPrice")
        }, 0);
      } catch (error) { showToast(error.message); return; }
      const products = editingId
        ? state.products.map((item) => item.id === editingId ? product : item)
        : [...state.products, product];
      if (saveStorage(STORAGE.products, products)) {
        state.products = products;
        closeDialog(byId("product-dialog"));
        renderAll();
        showToast(editingId ? "Fragancia actualizada." : "Fragancia agregada al catálogo.");
      }
    } else if (form.id === "checkout-form") {
      const data = new FormData(form);
      const order = orderSummary(String(data.get("customerName")).trim(), String(data.get("contact")).trim(), data.get("orderCurrency"));
      document.dispatchEvent(new CustomEvent("hz-essence:order-created", { detail: order }));
      const dialog = byId("checkout-dialog");
      dialog.innerHTML = `<div class="dialog-content"><div class="dialog-header"><div><p class="eyebrow">PEDIDO ${escapeHtml(order.id)}</p><h2 id="checkout-title">Tu resumen está listo.</h2></div><button class="dialog-close" data-action="close-dialog" aria-label="Cerrar">×</button></div>
        <div class="checkout-result"><strong>Un último paso</strong>Copia este resumen y compártelo con la tienda para confirmar disponibilidad y entrega.</div>
        <pre class="order-preview">${escapeHtml(order.message)}</pre>
        <button class="button button-dark copy-order" data-action="copy-order">Copiar resumen <span aria-hidden="true">↗</span></button></div>`;
      byId("checkout-dialog").dataset.orderMessage = order.message;
    }
  });

  app.addEventListener("change", async (event) => {
    if (event.target.id === "sort-products") {
      state.sort = event.target.value;
      renderProducts();
    } else if (event.target.id === "catalog-file") {
      const [file] = event.target.files;
      if (!file) return;
      try { await importFile(file); }
      catch (error) { console.error("No se pudo importar el catálogo:", error); showToast(`No se pudo importar el archivo: ${error.message}`); }
      finally { event.target.value = ""; }
    }
  });

  byId("catalog-search").addEventListener("input", (event) => {
    state.query = event.target.value;
    renderProducts();
  });

  byId("product-grid").addEventListener("error", (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.classList.contains("product-photo")) return;
    console.error(`No se pudo cargar la imagen del catálogo: ${image.src}`);
    image.hidden = true;
  }, true);

  document.addEventListener("click", async (event) => {
    const button = event.target.closest('[data-action="copy-order"]');
    if (!button) return;
    const text = byId("checkout-dialog").dataset.orderMessage || "";
    try {
      await navigator.clipboard.writeText(text);
      showToast("Resumen copiado. Envíalo al canal de atención de la tienda.");
      closeDialog(byId("checkout-dialog"));
      navigate("store");
    } catch (error) {
      console.error("No se pudo copiar el pedido:", error);
      showToast("No se pudo copiar automáticamente. Selecciona y copia el resumen de pedido.");
      const preview = byId("checkout-dialog").querySelector(".order-preview");
      if (preview) { const selection = window.getSelection(); const range = document.createRange(); range.selectNodeContents(preview); selection.removeAllRanges(); selection.addRange(range); }
    }
  });

  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  loadState();
  renderAll();
  byId("current-year").textContent = new Date().getFullYear();
})();
