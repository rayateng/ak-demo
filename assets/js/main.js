/* Shared behaviour: product cards, bag, wishlist, search, quick view, dialogs.
   State lives in localStorage for the demo only; swap `store` for the real cart at integration. */
(() => {
  const products = window.ANGKEA_PRODUCTS;
  const byId = id => products.find(p => p.id === id);
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => [...el.querySelectorAll(s)];
  const money = n => `$${n.toFixed(2)}`;
  const FREE_SHIPPING = 50, MAX_QTY = 10;

  const load = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: keep in memory */ } };
  let cart = load("angkea.cart", {}), wish = load("angkea.wish", []);
  const clean = () => {
    cart = Object.fromEntries(Object.entries(cart).filter(([id,q]) => byId(id)?.inStock && q > 0));
    wish = wish.filter(byId);
  };

  const priceHTML = p => p.compareAt
    ? `<span class="now-sale"><span class="sr-only">Sale price </span>${money(p.price)}</span><s><span class="sr-only">Original price </span>${money(p.compareAt)}</s>`
    : `<span>${money(p.price)}</span>`;
  const badges = p => [
    !p.inStock && '<span class="badge badge--out">Sold out</span>',
    p.tags.includes("sale") && '<span class="badge badge--sale">Sale</span>',
    p.tags.includes("new") ? '<span class="badge">New</span>' : p.tags.includes("best") && '<span class="badge">Best Seller</span>'
  ].filter(Boolean).join("");
  const wishBtn = (p, cls="icon-btn wish") =>
    `<button class="${cls}" data-wish="${p.id}" aria-pressed="${wish.includes(p.id)}" aria-label="Save ${p.name} to wishlist">${icon("heart")}</button>`;
  const addBtn = (p, cls="btn btn--outline btn--block") =>
    `<button class="${cls}" data-add="${p.id}" ${p.inStock ? "" : "disabled"}>${p.inStock ? "Add to bag" : "Sold out"}<span class="sr-only">: ${p.name}</span></button>`;

  const card = p => `
  <li class="card">
    <div class="card-media">
      <button class="card-open" data-view="${p.id}" tabindex="-1" aria-hidden="true">
        <img src="${p.image}" alt="${p.alt}" width="880" height="1100" loading="lazy">
        <img class="alt" src="${p.imageAlt}" alt="" width="880" height="1100" loading="lazy">
      </button>
      <span class="badges">${badges(p)}</span>${wishBtn(p)}
      <button class="quick" data-view="${p.id}" aria-label="Quick view ${p.name}">${icon("eye")}Quick view</button>
    </div>
    <div class="card-body">
      <h3 class="card-title"><button data-view="${p.id}">${p.name}</button></h3>
      <p class="price">${priceHTML(p)}</p>
      ${addBtn(p)}
    </div>
  </li>`;
  window.Angkea = { products, card, $, $$ };

  /* ---------- rendering ---------- */
  const lineImage = p => `<img src="${p.image}" alt="" width="76" height="95">`;
  function renderCart() {
    const lines = Object.entries(cart).map(([id,q]) => ({p:byId(id), q}));
    const count = lines.reduce((n,l) => n+l.q, 0), total = lines.reduce((n,l) => n+l.q*l.p.price, 0);
    const badge = $("[data-cart-count]"); badge.hidden = !count; badge.textContent = count;
    $('[data-open="cart"]').setAttribute("aria-label", `Shopping bag, ${count} item${count===1?"":"s"}`);
    $("[data-cart-items]").innerHTML = lines.length ? `<ul>${lines.map(({p,q}) => `
      <li class="line-item">${lineImage(p)}<div>
        <h3>${p.name}</h3><p class="price">${priceHTML(p)}</p>
        <div class="line-actions">
          <div class="qty"><button data-qty="${p.id}" data-step="-1" aria-label="Decrease quantity of ${p.name}" ${q<2?"disabled":""}>&minus;</button><output aria-label="Quantity">${q}</output><button data-qty="${p.id}" data-step="1" aria-label="Increase quantity of ${p.name}" ${q>=MAX_QTY?"disabled":""}>+</button></div>
          <button class="text-btn" data-remove="${p.id}">Remove<span class="sr-only"> ${p.name}</span></button>
        </div></div></li>`).join("")}</ul>`
      : `<div class="empty"><p>Your bag is empty.</p><a class="btn" href="shop.html">Shop all jewelry</a></div>`;
    const foot = $("[data-cart-foot]"); foot.hidden = !lines.length;
    foot.innerHTML = `
      <p class="note">${total > FREE_SHIPPING ? "Your order ships free." : `Add ${money(FREE_SHIPPING - total + .01)} more for free shipping.`}</p>
      <div class="ship-bar" aria-hidden="true"><i style="width:${Math.min(100,total/FREE_SHIPPING*100)}%"></i></div>
      <p class="total"><span>Subtotal</span><span>${money(total)}</span></p>
      <button class="btn btn--block" data-soon="Checkout">Checkout</button>`;
  }
  function renderWish() {
    const badge = $("[data-wish-count]"); badge.hidden = !wish.length; badge.textContent = wish.length;
    $('[data-open="wishlist"]').setAttribute("aria-label", `Wishlist, ${wish.length} saved`);
    $("[data-wish-items]").innerHTML = wish.length ? `<ul>${wish.map(byId).map(p => `
      <li class="line-item">${lineImage(p)}<div><h3>${p.name}</h3><p class="price">${priceHTML(p)}</p>
        <div class="line-actions">${addBtn(p,"btn btn--outline")}<button class="text-btn" data-wish="${p.id}">Remove<span class="sr-only"> ${p.name}</span></button></div></div></li>`).join("")}</ul>`
      : `<div class="empty"><p>Nothing saved yet. Tap the heart on any piece to keep it here.</p><a class="btn" href="shop.html">Shop all jewelry</a></div>`;
    $$("[data-wish][aria-pressed]").forEach(b => b.setAttribute("aria-pressed", wish.includes(b.dataset.wish)));
  }

  let toastTimer;
  const toast = msg => { const t = $(".toast"); t.textContent = msg; t.classList.add("is-on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("is-on"), 2200); };
  const open = id => { $$("dialog[open]").forEach(d => d.close()); $("#"+id).showModal(); };

  function quickView(id) {
    const p = byId(id), dlg = $("#quickview");
    dlg.innerHTML = `
      <button class="icon-btn close" data-close aria-label="Close">${icon("close")}</button>
      <div class="qv">
        <div class="qv-media"><img src="${p.image}" alt="${p.alt}" data-main>
          <div class="thumbs">${[p.image,p.imageAlt].map((src,i) => `<button data-thumb="${src}" aria-pressed="${!i}" aria-label="${i?"Show close-up":"Show full view"}"><img src="${src}" alt=""></button>`).join("")}</div></div>
        <div class="qv-info">
          <h2>${p.name}</h2><p class="price">${priceHTML(p)}</p>
          <dl><dt>Category</dt><dd>${p.category}</dd><dt>Material</dt><dd>${p.material}</dd><dt>Color</dt><dd>${p.color}</dd><dt>Availability</dt><dd>${p.inStock?"In stock":"Out of stock"}</dd></dl>
          <p class="note">Sample product for design review. Details are placeholders.</p>
          <div class="qv-actions">${addBtn(p,"btn")}${wishBtn(p,"icon-btn")}</div>
        </div>
      </div>`;
    open("quickview");
  }

  function search(q) {
    q = q.trim().toLowerCase();
    const hits = q ? products.filter(p => `${p.name} ${p.category} ${p.material} ${p.color}`.toLowerCase().includes(q)) : products.filter(p => p.tags.includes("best")).slice(0,4);
    $("[data-search-status]").textContent = !q ? "Popular pieces" : hits.length ? `${hits.length} result${hits.length===1?"":"s"}` : "No matches. Try a stone, a color or a category, such as “pearl” or “rings”.";
    $("[data-search-results]").innerHTML = hits.map(p => `<li><button data-view="${p.id}">${lineImage(p)}<span><strong>${p.name}</strong><span class="price">${priceHTML(p)}</span></span></button></li>`).join("");
  }

  /* ---------- events (delegated) ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("button, a, dialog");
    if (!t) return;
    const d = t.dataset;
    if (t.tagName === "DIALOG") { // click on backdrop
      const r = t.getBoundingClientRect();
      if (e.target === t && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) t.close();
    } else if (d.open) { if (d.open === "search") { $("#q").value = ""; search(""); } open(d.open); }
    else if ("close" in d) t.closest("dialog").close();
    else if (d.soon) { $("#soon-title").textContent = d.soon; open("soon"); }
    else if (d.view) quickView(d.view);
    else if (d.thumb) { $("[data-main]").src = d.thumb; $$("[data-thumb]").forEach(b => b.setAttribute("aria-pressed", b === t)); }
    else if (d.add) {
      const id = d.add; cart[id] = Math.min(MAX_QTY, (cart[id]||0)+1); save("angkea.cart", cart); renderCart();
      open("cart"); $("#cart-title").focus();
    } else if (d.qty) {
      cart[d.qty] = Math.max(1, Math.min(MAX_QTY, cart[d.qty] + +d.step)); save("angkea.cart", cart); renderCart();
      const again = $(`[data-qty="${d.qty}"][data-step="${d.step}"]`);
      (again.disabled ? $(`[data-qty="${d.qty}"]:not(:disabled)`) : again)?.focus();
    } else if (d.remove) { delete cart[d.remove]; save("angkea.cart", cart); renderCart(); $("#cart-title").focus(); }
    else if (d.wish) {
      const on = !wish.includes(d.wish); wish = on ? [...wish, d.wish] : wish.filter(x => x !== d.wish);
      save("angkea.wish", wish); const inDrawer = t.closest("#wishlist"); renderWish();
      if (inDrawer) $("#wish-title").focus(); else if (!t.closest("dialog")) toast(on ? "Saved to wishlist" : "Removed from wishlist");
    } else if (t.tagName === "A" && t.closest("#menu")) $("#menu").close();
  });
  $("#q").addEventListener("input", e => search(e.target.value));

  const header = $(".site-header");
  const stuck = () => header.classList.toggle("is-stuck", window.scrollY > 40);
  addEventListener("scroll", stuck, {passive:true}); stuck();
  matchMedia("(min-width:1024px)").addEventListener("change", e => e.matches && $("#menu").close());

  /* Homepage product rows: <ul data-products="id,id,id,id"> */
  $$("[data-products]").forEach(ul => ul.innerHTML = ul.dataset.products.split(",").map(byId).map(card).join(""));

  /* Newsletter: front-end validation only */
  const form = $("#newsletter-form");
  if (form) {
    const input = $("input", form), msg = $(".form-msg", form);
    const show = (text, error) => { msg.textContent = text; msg.classList.toggle("is-error", error); input.setAttribute("aria-invalid", error); };
    form.addEventListener("submit", e => {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) show("Enter your email address.", true);
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) show("Check the address. It should look like name@example.com.", true);
      else { show("Thanks. This is a demo, so nothing was sent or saved.", false); input.value = ""; return; }
      input.focus();
    });
    input.addEventListener("input", () => input.getAttribute("aria-invalid") === "true" && show("", false));
  }

  clean(); renderCart(); renderWish();
  addEventListener("storage", () => { cart = load("angkea.cart", {}); wish = load("angkea.wish", []); clean(); renderCart(); renderWish(); });
})();
