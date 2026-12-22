# Angkea Ornament: website design mockup

Frontend prototype for internal review. No backend, database, API, checkout or payment.

## Run it
Double-click `index.html`. Or serve the folder:

    python3 -m http.server 8000      # then open http://localhost:8000

No build step and no external requests (fonts and images are local).

## Structure
    index.html, shop.html
    assets/css/   style.css (tokens, shared) · homepage.css · shop.css
    assets/js/    products.js (sample data) · components.js (header, footer, dialogs)
                  main.js (cards, bag, wishlist, search, quick view, newsletter) · shop.js (filters, sort, load more)
    assets/images/ banners/ categories/ lifestyle/ products/
    assets/fonts/  Marcellus and Figtree (SIL Open Font License)
    tools/render_images.py  script that generated the images (needs `pip install bpy`)

## Replace before this goes live
- **Images are 3D renders, not photographs** of Angkea pieces. There is no on-model photography.
  Keep the same file names and ratios and nothing else needs to change:
  products `<id>.jpg` and `<id>-detail.jpg` 4:5, categories 4:5, gallery 1:1,
  `hero.jpg` 2200×1240 (keep the left 40% calm), `hero-mobile.jpg` 96:110,
  `shop-banner.jpg` 2000×640 (subject on the right), `story.jpg` 11:13, `swatch-<color>.jpg` 1:1.
- **Sample data:** names, prices, materials, stock, badges and sales ranks are invented.
- **Placeholders:** email, phone, address, payment methods, policy and service pages, Facebook, TikTok.
- **To confirm:** the @angkeaornament Instagram link, the $50 free-shipping threshold, USD, and the
  "Secure Shopping" wording.

## Demo behaviour
Bag and wishlist are kept in `localStorage` (`angkea.cart`, `angkea.wish`). The newsletter form only validates.
Account, checkout and unbuilt pages show a "not part of the prototype" notice.

## Integration notes
- Turn the blocks in `components.js` into server templates (header, footer, drawers).
- Replace `products.js` with store data of the same shape; `card()` in `main.js` is the one card template.
- Cart actions are in the delegated click handler in `main.js`; swap them for the existing cart calls.
- Filter rules live in `GROUPS` and `SORTS` in `shop.js`, separate from the layout.
- `style.css` styles base elements (body, headings, links, buttons). Scope or merge these when
  adding it to the existing site, so the two sets of global styles don't collide.
- Cards are inserted by JavaScript. Render them on the server if search engines need them.
- `dialog` and CSS `:has()` need a current browser.

## Choices to review
- Secondary text uses #6B6B6B rather than #777777 on small text, for readability.
- On tablet and mobile the hero text sits below the image so it never covers the jewelry.
