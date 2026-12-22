/* Shop All: filtering, sorting and load more over the sample data.
   Filter logic is separate from layout: the same <form> moves between sidebar and drawer. */
(() => {
  const {products, card, $, $$} = window.Angkea;
  const PAGE = 8;
  const GROUPS = {
    category:["Category",["Bracelets","Necklaces","Earrings","Rings"], (p,v) => p.category === v],
    material:["Material",["Natural Stone","Pearl","Stainless Steel","Other"], (p,v) => p.material === v],
    color:["Color",["Green","Blue","Purple","Black","White","Multi-color"], (p,v) => p.color === v],
    stock:["Availability",["In Stock","Out of Stock"], (p,v) => p.inStock === (v === "In Stock")],
    type:["Product Type",["New Arrivals","Best Sellers","Sale"], (p,v) => p.tags.includes({"New Arrivals":"new","Best Sellers":"best","Sale":"sale"}[v])]
  };
  const SWATCH = {Green:"green",Blue:"blue",Purple:"purple",Black:"black",White:"white","Multi-color":"multi"};
  const SORTS = {
    featured:null, best:(a,b) => b.sold-a.sold, newest:(a,b) => b.added-a.added,
    "price-asc":(a,b) => a.price-b.price, "price-desc":(a,b) => b.price-a.price, az:(a,b) => a.name.localeCompare(b.name)
  };
  const state = {min:null, max:null, shown:PAGE, sort:"featured", sel:Object.fromEntries(Object.keys(GROUPS).map(k => [k,new Set()]))};

  const params = new URLSearchParams(location.search);
  for (const k in GROUPS) params.getAll(k).forEach(v => GROUPS[k][1].includes(v) && state.sel[k].add(v));
  if (params.get("sort") in SORTS) state.sort = params.get("sort");

  const form = $("#filters");
  const option = (k,v) => {
    const n = products.filter(p => GROUPS[k][2](p,v)).length;
    return k === "color"
      ? `<label class="swatch"><input type="checkbox" name="${k}" value="${v}"><i style="background-image:url(assets/images/products/swatch-${SWATCH[v]}.jpg)"></i><span>${v}</span></label>`
      : `<label class="check"><input type="checkbox" name="${k}" value="${v}">${v}<span class="n">${n}</span></label>`;
  };
  const group = k => `<fieldset><legend>${GROUPS[k][0]}</legend><div${k==="color"?' class="swatches"':""}>${GROUPS[k][1].map(v => option(k,v)).join("")}</div></fieldset>`;
  const price = `<fieldset><legend>Price (USD)</legend><div>
      <div class="price-inputs"><label>Minimum<input type="number" name="min" min="0" inputmode="decimal" placeholder="0"></label><label>Maximum<input type="number" name="max" min="0" inputmode="decimal" placeholder="80"></label></div>
      <button type="submit" class="btn btn--outline btn--block">Apply</button><p class="price-error" role="alert"></p></div></fieldset>`;
  form.innerHTML = group("category") + price + group("material") + group("color") + group("stock") + group("type");

  function results() {
    const list = products.filter(p =>
      Object.entries(state.sel).every(([k,set]) => !set.size || [...set].some(v => GROUPS[k][2](p,v))) &&
      (state.min === null || p.price >= state.min) && (state.max === null || p.price <= state.max));
    return SORTS[state.sort] ? list.sort(SORTS[state.sort]) : list;
  }

  function render() {
    const list = results(), shown = list.slice(0, state.shown);
    $("#grid").innerHTML = shown.map(card).join("");
    const label = `${list.length} product${list.length===1?"":"s"}`;
    $("#count").textContent = label;
    $("#apply-filters").textContent = `Show ${label}`;
    $("#no-results").hidden = !!list.length;
    $("#more").hidden = !list.length;
    $("#more-note").textContent = `Showing ${shown.length} of ${list.length}`;
    Object.assign($("#more progress"), {max:list.length || 1, value:shown.length});
    $("#load-more").hidden = shown.length >= list.length;

    $$("input[type=checkbox]", form).forEach(i => i.checked = state.sel[i.name].has(i.value));
    form.elements.min.value = state.min ?? ""; form.elements.max.value = state.max ?? "";

    const chips = Object.entries(state.sel).flatMap(([k,set]) => [...set].map(v => [k,v,v]));
    if (state.min !== null || state.max !== null)
      chips.push(["price","", state.min === null ? `Up to $${state.max}` : state.max === null ? `From $${state.min}` : `$${state.min} to $${state.max}`]);
    $("#chips").hidden = !chips.length;
    $("#chips").innerHTML = chips.map(([k,v,t]) => `<button class="chip" data-chip="${k}" data-value="${v}" aria-label="Remove filter ${t}">${t}<span aria-hidden="true">&times;</span></button>`).join("")
      + '<button class="text-btn" data-clear>Clear All</button>';
    $("#filter-count").textContent = chips.length ? `(${chips.length})` : "";
  }
  const update = () => { state.shown = PAGE; render(); };
  function clearAll() {
    Object.values(state.sel).forEach(s => s.clear()); state.min = state.max = null; $(".price-error").textContent = ""; update();
  }

  form.addEventListener("change", e => {
    const i = e.target; if (i.type !== "checkbox") return;
    state.sel[i.name][i.checked ? "add" : "delete"](i.value); update();
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const read = n => form.elements[n].value === "" ? null : Math.max(0, +form.elements[n].value);
    const min = read("min"), max = read("max");
    const bad = min !== null && max !== null && min > max;
    $(".price-error").textContent = bad ? "Minimum is higher than maximum." : "";
    if (!bad) { state.min = min; state.max = max; update(); }
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-chip], [data-clear]"); if (!b) return;
    if ("clear" in b.dataset) clearAll();
    else if (b.dataset.chip === "price") { state.min = state.max = null; update(); }
    else { state.sel[b.dataset.chip].delete(b.dataset.value); update(); }
    if (!b.isConnected) $("#filter-toggle").focus();
  });

  const sort = $("#sort"); sort.value = state.sort;
  sort.addEventListener("change", () => { state.sort = sort.value; update(); });
  $("#load-more").addEventListener("click", () => {
    const first = state.shown; state.shown += PAGE; render();
    $$("#grid .card-title button")[first]?.focus({preventScroll:true});
  });

  /* Filter placement: sidebar on desktop, drawer below 1024px */
  const wide = matchMedia("(min-width:1024px)"), toggle = $("#filter-toggle"), layout = $(".shop-layout"), drawer = $("#filter-drawer");
  const place = () => {
    drawer.close();
    $(wide.matches ? ".sidebar" : "#filter-drawer .drawer-body").append(form);
    toggle.setAttribute("aria-expanded", wide.matches && !layout.classList.contains("no-sidebar"));
  };
  toggle.addEventListener("click", () => {
    if (!wide.matches) return drawer.showModal();
    toggle.setAttribute("aria-expanded", !layout.classList.toggle("no-sidebar"));
  });
  wide.addEventListener("change", place); place();

  /* Grid density: 4/3 columns on desktop, 2/1 on mobile */
  const density = $("#density"), grid = $("#grid");
  density.addEventListener("click", () => {
    const on = density.getAttribute("aria-pressed") !== "true";
    density.setAttribute("aria-pressed", on);
    grid.classList.toggle("cols-3", on); grid.classList.toggle("cols-1", on);
  });
  render();
})();
