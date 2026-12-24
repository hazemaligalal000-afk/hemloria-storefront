(()=>{const OPEN='.lunya-sticky-atc__toggle[aria-expanded="true"]',close=except=>{document.querySelectorAll(OPEN).forEach(toggle=>{toggle!==except&&toggle.setAttribute("aria-expanded","false")})},restoreStickyFocus=id=>{const deadline=Date.now()+1e3,attempt=()=>{if(document.activeElement&&document.activeElement!==document.body)return;const toggle=document.getElementById(id);toggle?.matches("sticky-atc .lunya-sticky-atc__toggle")&&(toggle.focus({preventScroll:!0}),document.activeElement!==toggle&&Date.now()<deadline&&requestAnimationFrame(attempt))};attempt()},refocusAfterChange=id=>{const expires=Date.now()+1e4;document.addEventListener("on:variant:change",()=>{Date.now()<=expires&&restoreStickyFocus(id)},{once:!0})};window.addEventListener("pageshow",()=>{const state=window.history.state;if(!state?.lunyaGiftCardStickyFocus)return;const{lunyaGiftCardStickyFocus,...otherState}=state;window.history.replaceState(Object.keys(otherState).length?otherState:null,""),restoreStickyFocus(lunyaGiftCardStickyFocus)});const select=value=>{const toggle=value.closest(".lunya-sticky-atc__option")?.querySelector(".lunya-sticky-atc__toggle");if(close(),toggle?.focus({preventScroll:!0}),value.getAttribute("aria-current")==="true")return;const picker=value.closest(".section-main-product")?.querySelector("variant-picker"),valueId=CSS.escape(value.dataset.lunyaStickyValueId),input=picker?.querySelector(`input.js-option[data-value-id="${valueId}"]`);if(input){toggle&&refocusAfterChange(toggle.id),input.checked=!0,input.dispatchEvent(new CustomEvent("change",{bubbles:!0,detail:{noFocus:!0}}));return}const option=picker?.querySelector(`.custom-select__option[data-value-id="${valueId}"]`);option?.closest("custom-select")?.selectOption(option)};document.addEventListener("click",event=>{const toggle=event.target.closest(".lunya-sticky-atc__toggle");if(toggle){const expanded=toggle.getAttribute("aria-expanded")==="true";close(toggle),toggle.setAttribute("aria-expanded",String(!expanded));return}const value=event.target.closest(".lunya-sticky-atc__value");if(value){select(value);return}close()});const hidden=new MutationObserver(records=>{records.some(({target})=>target.classList.contains("sticky-atc--out"))&&close()}),observeBars=()=>document.querySelectorAll("sticky-atc").forEach(bar=>hidden.observe(bar,{attributes:!0,attributeFilter:["class"]}));observeBars(),document.addEventListener("on:variant:change",observeBars),document.addEventListener("shopify:section:load",observeBars),document.addEventListener("keydown",event=>{if(event.key!=="Escape")return;const open=document.querySelector(OPEN);open&&(open.setAttribute("aria-expanded","false"),open.focus({preventScroll:!0}))})})();
//# sourceMappingURL=/cdn/shop/t/1338/assets/lunya-pdp.js.map?v=105943213390291937961795197038


/* hemloria-pdp-checkout-bridge */
(()=>{
  const getBasePath = () => {
    if (location.protocol === "file:") {
      return location.pathname.includes("/products/") ? "../" : "";
    }
    return "/";
  };
  const checkoutUrl = (buyNow) => {
    const base = getBasePath();
    const page = location.protocol === "file:" ? base + "checkout.html" : "/checkout";
    return buyNow ? page + "?mode=buy" : page;
  };
  const cartUrl = () => (location.protocol === "file:" ? getBasePath() + "cart.html" : "/cart");

  const readBag = () => {
    try { return JSON.parse(localStorage.getItem("hemloria_bag") || "[]"); }
    catch (_) { return []; }
  };
  const writeBag = (bag) => {
    try { localStorage.setItem("hemloria_bag", JSON.stringify(bag)); } catch (_) {}
    updateBagBadges(bag);
  };
  const updateBagBadges = (bag) => {
    const count = (bag || readBag()).reduce((s, i) => s + (parseInt(i.qty, 10) || 1), 0);
    document.querySelectorAll(".cart-link__count").forEach(el => {
      el.textContent = count > 0 ? String(count) : "";
    });
  };

  const extractProductData = (root) => {
    const scope = root?.closest(".section-main-product, .quickbuy-content, main") || document;
    const titleEl = scope.querySelector("h1.product-title, .product-info__title, h1");
    const ogTitle = document.querySelector('meta[property="og:title"]')?.content;
    const title = (titleEl?.textContent || ogTitle || document.title.split("–")[0] || "Hemloria Item").trim();

    let price = "";
    const priceEl = scope.querySelector(".price__current span:last-child, .product-price .price__current");
    if (priceEl) {
      const m = priceEl.textContent.replace(/,/g, "").match(/[\d]+(?:\.\d+)?/);
      if (m) price = parseFloat(m[0]).toFixed(2);
    }
    if (!price) {
      const pMeta = document.querySelector('meta[property="product:price:amount"], meta[property="og:price:amount"]')?.content;
      if (pMeta) price = parseFloat(pMeta).toFixed(2);
    }
    if (!price) price = "0.00";

    const imgEl = scope.querySelector(".product-media-wrapper img, .product-media img, img.theme-img");
    let image = imgEl?.getAttribute("src") || imgEl?.getAttribute("data-src") || "";
    if (image && location.protocol !== "file:") {
      try { image = new URL(image, location.href).pathname; } catch (_) {}
    }

    const opts = [];
    scope.querySelectorAll("variant-picker .option-selector").forEach(sel => {
      const checked = sel.querySelector("input.js-option:checked");
      const custom = sel.querySelector('.custom-select .js-option[aria-selected="true"]');
      const val = checked?.value || custom?.dataset?.value || custom?.textContent?.trim();
      if (val) opts.push(val.trim());
    });
    if (!opts.length) {
      const legendVal = scope.querySelector(".lunya-option-legend__value")?.textContent?.trim();
      if (legendVal) opts.push(legendVal);
    }

    const slug = (location.pathname.split("/").pop() || "product").replace(/\.html$/i, "");
    const qtyInput = scope.querySelector('input[name="quantity"]');
    const qty = Math.max(1, parseInt(qtyInput?.value || "1", 10) || 1);

    return {
      title,
      slug,
      price,
      image,
      variant: opts.join(" / ") || "Standard",
      qty
    };
  };

  const addItemToBag = (item) => {
    const bag = readBag();
    const existing = bag.find(i => i.slug === item.slug && (i.variant || "") === (item.variant || ""));
    if (existing) existing.qty = (parseInt(existing.qty, 10) || 1) + (item.qty || 1);
    else bag.push(item);
    writeBag(bag);
  };

  const showToast = (anchor) => {
    if (!anchor) return;
    const parent = anchor.closest(".quantity-submit-row, .product-form") || anchor.parentElement;
    if (!parent) return;
    let toast = parent.querySelector(".hemloria-bag-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "hemloria-bag-toast";
      parent.appendChild(toast);
    }
    toast.innerHTML = `<span>Added to your Hemloria bag.</span>
      <span class="hemloria-bag-toast__links">
        <a href="${cartUrl()}">View Bag</a>
        <a href="${checkoutUrl(false)}">Complete Order →</a>
      </span>`;
  };

  const injectButtons = () => {
    document.querySelectorAll(".quantity-submit-row").forEach(row => {
      if (row.querySelector(".hemloria-checkout-btn")) return;
      const isSticky = !!row.closest("sticky-atc");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = isSticky ? "btn hemloria-checkout-btn hemloria-checkout-btn--compact" : "btn btn--large hemloria-checkout-btn";
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>${isSticky ? "Checkout" : "Complete Order — Checkout"}</span>`;
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const item = extractProductData(row);
        try { localStorage.setItem("hemloria_checkout_now", JSON.stringify(item)); } catch (_) {}
        addItemToBag({ ...item });
        location.href = checkoutUrl(true);
      });
      if (isSticky) {
        row.appendChild(btn);
      } else {
        const wrap = document.createElement("div");
        wrap.className = "hemloria-checkout-wrap";
        wrap.appendChild(btn);
        const submitBox = row.querySelector(".quantity-submit-row__submit");
        if (submitBox && submitBox.nextSibling) row.insertBefore(wrap, submitBox.nextSibling);
        else row.appendChild(wrap);
      }
    });
  };

  // Intercept Add to Bag form submits so static hosting never fails on POST /cart/add
  document.addEventListener("submit", (e) => {
    const form = e.target.closest('form[action*="/cart/add"]');
    if (!form) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const item = extractProductData(form);
    addItemToBag(item);
    showToast(form.querySelector(".quantity-submit-row") || form);
  }, true);

  // Ensure cart icon goes directly to /cart
  document.addEventListener("click", (e) => {
    const cartLink = e.target.closest("a.cart-link");
    if (!cartLink) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    location.href = cartUrl();
  }, true);

  const boot = () => {
    injectButtons();
    updateBagBadges();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  document.addEventListener("on:variant:change", () => setTimeout(injectButtons, 50));
})();


/* hemloria-quickbuy-and-variant-fix */
(()=>{
  const triggerInject = () => {
    document.dispatchEvent(new CustomEvent("on:variant:change"));
  };
  document.addEventListener("on:quickbuy:after-open", () => setTimeout(triggerInject, 40));
  document.addEventListener("click", (e) => {
    if (e.target.closest(".quickbuy-toggle")) {
      setTimeout(triggerInject, 350);
      setTimeout(triggerInject, 900);
    }
  });
})();
