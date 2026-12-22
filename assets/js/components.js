/* Shared header, footer and dialogs, injected into both pages so they are written once.
   Runs from file:// (no fetch). At integration, turn each block into a server template. */
(() => {
  const paths = {
    search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    user:'<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1-4 4-5.6 7.5-5.6s6.500 1.6 7.5 5.6"/>',
    heart:'<path d="M12 20s-8-4.800-8-10.800A4.300 4.300 0 0 1 12 6.800a4.300 4.300 0 0 1 8 2.400C20 15.200 12 20 12 20Z"/>',
    bag:'<path d="M5 8.500h14l-1 12H6z"/><path d="M8.800 10V7a3.200 3.200 0 0 1 6.400 0v3"/>',
    menu:'<path d="M3.500 7h17M3.500 12h17M3.500 17h17"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    eye:'<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6Z"/><circle cx="12" cy="12" r="2.600"/>',
    gem:'<path d="M7 4h10l4 5.500L12 20 3 9.500z"/><path d="M3 9.500h18M8.500 9.500 12 20l3.500-10.500L12 4z"/>',
    check:'<circle cx="12" cy="12" r="8.500"/><path d="m8.300 12.300 2.600 2.600 4.900-5.300"/>',
    lock:'<rect x="5" y="10.500" width="14" height="10" rx="1.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>',
    chat:'<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.500h8M8 12.500h5"/>',
    sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    grid:'<path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z"/>'
  };
  const icon = n => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[n]}</svg>`;
  window.icon = icon;

  const page = document.body.dataset.page;
  const nav = [["Home","index.html","home"],["Shop","shop.html","shop"],["Collections","index.html#collections"],["About","index.html#story"],["Contact","#contact"]]
    .map(([t,h,p]) => `<li><a href="${h}"${p===page?' aria-current="page"':''}>${t}</a></li>`).join("");
  const wordmark = `<a class="wordmark" href="index.html" aria-label="Angkea Ornament, home">ANGKEA<small>ORNAMENT</small></a>`;
  const close = `<button class="icon-btn" data-close aria-label="Close">${icon("close")}</button>`;
  const later = t => `<li><button data-soon="${t}">${t}</button></li>`;
  const link = (t,h) => `<li><a href="${h}">${t}</a></li>`;

  document.querySelector("[data-header]").outerHTML = `
  <div class="announce"><span>Complimentary Shipping on Orders Over $50</span><span>Discover Your Everyday Elegance</span></div>
  <header class="site-header">
    <div class="wrap header-inner">
      <button class="icon-btn menu-btn" data-open="menu" aria-label="Open menu">${icon("menu")}</button>
      <nav class="main-nav" aria-label="Main"><ul class="main-nav">${nav}</ul></nav>
      ${wordmark}
      <div class="header-actions">
        <button class="icon-btn" data-open="search" aria-label="Search">${icon("search")}</button>
        <button class="icon-btn hide-sm" data-soon="Account sign-in" aria-label="Account">${icon("user")}</button>
        <button class="icon-btn" data-open="wishlist" aria-label="Wishlist">${icon("heart")}<span class="count" data-wish-count hidden></span></button>
        <button class="icon-btn" data-open="cart" aria-label="Shopping bag">${icon("bag")}<span class="count" data-cart-count hidden></span></button>
      </div>
    </div>
  </header>`;

  document.querySelector("[data-footer]").outerHTML = `
  <footer class="site-footer" id="contact">
    <div class="wrap">
      <div class="footer-grid">
        <div class="footer-about">${wordmark}<p>Thoughtfully selected jewelry that brings natural beauty and timeless elegance to everyday moments.</p></div>
        <nav aria-label="Shop"><h2>Shop</h2><ul>${link("All products","shop.html")}${link("Bracelets","shop.html?category=Bracelets")}${link("Necklaces","shop.html?category=Necklaces")}${link("Earrings","shop.html?category=Earrings")}${link("Rings","shop.html?category=Rings")}</ul></nav>
        <nav aria-label="Customer service"><h2>Customer service</h2><ul>${later("Shipping")}${later("Returns")}${later("Care guide")}${later("FAQ")}</ul></nav>
        <nav aria-label="About"><h2>About</h2><ul>${link("Our story","index.html#story")}${link("Collections","index.html#collections")}${later("Privacy policy")}${later("Terms of service")}</ul></nav>
        <div><h2>Contact</h2><address>Email: [email address]<br>Phone: [phone number]<br>Studio: [street address]</address>
          <ul><li><a href="https://www.instagram.com/angkeaornament/" target="_blank" rel="noopener">Instagram</a></li>${later("Facebook")}${later("TikTok")}</ul></div>
      </div>
      <div class="footer-bottom"><span>&copy; ${new Date().getFullYear()} Angkea Ornament. Design prototype with sample products.</span>
        <ul class="pay" aria-label="Payment methods (placeholders)"><li>Cards</li><li>Bank transfer</li><li>QR payment</li></ul></div>
    </div>
  </footer>`;

  document.body.insertAdjacentHTML("beforeend", `
  <dialog class="drawer drawer--left" id="menu" aria-label="Menu">
    <div class="drawer-head">${wordmark}${close}</div>
    <div class="drawer-body"><nav class="mobile-nav" aria-label="Mobile"><ul>${nav}</ul></nav>
      <button class="text-btn" data-soon="Account sign-in">Sign in to your account</button></div>
  </dialog>
  <dialog class="drawer" id="cart" aria-labelledby="cart-title">
    <div class="drawer-head"><h2 id="cart-title" tabindex="-1">Your bag</h2>${close}</div>
    <div class="drawer-body" data-cart-items></div><div class="drawer-foot" data-cart-foot></div>
  </dialog>
  <dialog class="drawer" id="wishlist" aria-labelledby="wish-title">
    <div class="drawer-head"><h2 id="wish-title" tabindex="-1">Wishlist</h2>${close}</div>
    <div class="drawer-body" data-wish-items></div>
  </dialog>
  <dialog class="search" id="search" aria-label="Search products">
    <div class="wrap">
      <div class="search-row">${icon("search")}<label class="sr-only" for="q">Search products</label><input id="q" type="search" placeholder="Search jewelry" autocomplete="off">${close}</div>
      <p class="note" data-search-status aria-live="polite"></p><ul class="search-results" data-search-results></ul>
    </div>
  </dialog>
  <dialog class="modal" id="quickview" aria-label="Quick view"></dialog>
  <dialog class="simple" id="soon" aria-labelledby="soon-title"><h3 id="soon-title"></h3><p>This isn't part of the design prototype. It will come from the existing Angkea website.</p><button class="btn" data-close>Keep browsing</button></dialog>
  <div class="toast" role="status"></div>`);
})();
