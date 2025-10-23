const CART_STORAGE_KEY = "buyolian_cart";

const getStoredCart = () => {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error("Failed to parse cart from storage", error);
    return [];
  }
};

const storeCart = (cart) => {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
};

const formatCurrency = (value) => `$${Number(value).toFixed(2)}`;

const updateCartBadge = (cart) => {
  const badge = document.querySelector("[data-cart-count]");
  if (!badge) return;
  const count = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  badge.textContent = count;
};

const attachAddToCartHandlers = (cart, onChange) => {
  const buttons = document.querySelectorAll("[data-add-to-cart]");
  buttons.forEach((button) => {
    if (button.dataset.cartBound) return;
    button.dataset.cartBound = "true";
    button.addEventListener("click", () => {
      const { productId, productName, productPrice, productImage } = button.dataset;
      if (!productId) return;
      const existing = cart.find((item) => item.id === productId);
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({
          id: productId,
          name: productName || "Untitled product",
          price: Number(productPrice || 0),
          imageUrl: productImage || "",
          quantity: 1
        });
      }
      storeCart(cart);
      updateCartBadge(cart);
      if (typeof onChange === "function") {
        onChange(cart);
      }
      button.classList.add("btn-success");
      button.classList.remove("btn-dark");
      window.setTimeout(() => {
        button.classList.remove("btn-success");
        button.classList.add("btn-dark");
      }, 600);
    });
  });
};

const renderCartPage = (cart, onChange) => {
  const cartList = document.querySelector("[data-cart-items]");
  if (!cartList) return;

  const emptyState = () => {
    cartList.innerHTML =
      '<div class="p-4 text-center text-muted" data-cart-empty>Your cart is empty. Browse the collections to add products.</div>';
  };

  const checkoutTotalEl = document.querySelector("[data-cart-total]");
  const checkoutButton = document.querySelector("[data-checkout-button]");
  const cartItemsInput = document.querySelector("[data-cart-items-input]");
  const checkoutForm = document.querySelector("[data-checkout-form]");

  const syncSummary = () => {
    const total = cart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
    if (checkoutTotalEl) {
      checkoutTotalEl.textContent = formatCurrency(total);
    }
    if (checkoutButton) {
      checkoutButton.disabled = cart.length === 0;
    }
    if (cartItemsInput) {
      cartItemsInput.value = JSON.stringify(
        cart.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          imageUrl: item.imageUrl
        }))
      );
    }
  };

  const render = () => {
    if (!cart.length) {
      emptyState();
      syncSummary();
      return;
    }
    const fragment = document.createDocumentFragment();
    cart.forEach((item) => {
      const row = document.createElement("div");
      row.className = "list-group-item py-3";
      row.dataset.cartItem = item.id;
      row.innerHTML = `
        <div class="d-flex gap-3">
          <div class="flex-shrink-0">
            <div class="ratio ratio-1x1" style="width:80px;">
              <img src="${item.imageUrl}" alt="${item.name}" class="object-fit-cover rounded" />
            </div>
          </div>
          <div class="flex-grow-1 d-flex flex-column">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="fw-semibold">${item.name}</div>
                <small class="text-muted">${formatCurrency(item.price)} each</small>
              </div>
              <button type="button" class="btn btn-link text-decoration-none text-danger small px-0" data-cart-action="remove" data-cart-id="${item.id}">Remove</button>
            </div>
            <div class="d-flex align-items-center gap-3 mt-3">
              <div class="btn-group btn-group-sm" role="group">
                <button type="button" class="btn btn-outline-dark" data-cart-action="decrement" data-cart-id="${item.id}">-</button>
                <span class="btn btn-light disabled">${item.quantity}</span>
                <button type="button" class="btn btn-outline-dark" data-cart-action="increment" data-cart-id="${item.id}">+</button>
              </div>
              <span class="fw-semibold ms-auto">${formatCurrency(item.price * item.quantity)}</span>
            </div>
          </div>
        </div>
      `;
      fragment.appendChild(row);
    });
    cartList.innerHTML = "";
    cartList.appendChild(fragment);
    syncSummary();
  };

  cartList._renderCartContents = render;
  cartList._syncCartSummary = syncSummary;

  if (!cartList.dataset.bound) {
    cartList.addEventListener("click", (event) => {
      const target = event.target.closest("[data-cart-action]");
      if (!target) return;
      const { cartAction: action, cartId: productId } = target.dataset;
      if (!productId) return;
      const item = cart.find((entry) => entry.id === productId);
      if (!item) return;

      if (action === "increment") {
        item.quantity += 1;
      } else if (action === "decrement") {
        item.quantity = Math.max(1, item.quantity - 1);
      } else if (action === "remove") {
        const index = cart.findIndex((entry) => entry.id === productId);
        if (index !== -1) {
          cart.splice(index, 1);
        }
      }
      storeCart(cart);
      updateCartBadge(cart);
      if (typeof cartList._renderCartContents === "function") {
        cartList._renderCartContents();
      }
      if (typeof onChange === "function") {
        onChange(cart);
      }
    });
    cartList.dataset.bound = "true";
  }

  if (checkoutForm) {
    checkoutForm.addEventListener("submit", (event) => {
      if (!cart.length) {
        event.preventDefault();
        window.alert("Your cart is empty.");
        return;
      }
      const submitButton = checkoutForm.querySelector('[type="submit"]');
      if (submitButton) {
        submitButton.setAttribute("disabled", "disabled");
        submitButton.innerText = "Processing...";
      }
    });
  }

  render();
};

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.querySelector("[data-current-year]");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  const revealElements = document.querySelectorAll(".reveal");
  if (revealElements.length) {
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.15,
          rootMargin: "0px 0px -40px 0px"
        }
      );
      revealElements.forEach((el) => observer.observe(el));
    } else {
      revealElements.forEach((el) => el.classList.add("is-visible"));
    }
  }

  const sliderEl = document.querySelector("[data-hero-slider]");
  if (sliderEl) {
    const slides = Array.from(sliderEl.querySelectorAll("[data-hero-slide]"));
    const dots = Array.from(document.querySelectorAll("[data-hero-dot]"));
    const prevBtn = document.querySelector("[data-hero-prev]");
    const nextBtn = document.querySelector("[data-hero-next]");

    let activeIndex = 0;
    let autoTimer = null;
    const AUTO_INTERVAL = 7000;

    const setActiveSlide = (index) => {
      slides.forEach((slide, idx) => {
        slide.classList.toggle("is-active", idx === index);
      });
      dots.forEach((dot, idx) => {
        dot.classList.toggle("is-active", idx === index);
        dot.setAttribute("aria-current", idx === index ? "true" : "false");
      });
      activeIndex = index;
    };

    const gotoRelative = (delta) => {
      const total = slides.length;
      const nextIndex = (activeIndex + delta + total) % total;
      setActiveSlide(nextIndex);
    };

    const startAutoSlide = () => {
      stopAutoSlide();
      autoTimer = window.setInterval(() => {
        gotoRelative(1);
      }, AUTO_INTERVAL);
    };

    const stopAutoSlide = () => {
      if (autoTimer) {
        window.clearInterval(autoTimer);
        autoTimer = null;
      }
    };

    if (slides.length > 1) {
      startAutoSlide();
      sliderEl.addEventListener("mouseenter", stopAutoSlide);
      sliderEl.addEventListener("mouseleave", startAutoSlide);
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        gotoRelative(-1);
        startAutoSlide();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        gotoRelative(1);
        startAutoSlide();
      });
    }

    dots.forEach((dot, idx) => {
      dot.addEventListener("click", () => {
        setActiveSlide(idx);
        startAutoSlide();
      });
    });
  }

  const cart = getStoredCart();
  updateCartBadge(cart);
  attachAddToCartHandlers(cart, () => {
    if (window.location.pathname === "/cart") {
      renderCartPage(cart);
    }
  });
  renderCartPage(cart, () => {
    storeCart(cart);
  });

  const clearCartMarker = document.querySelector("[data-clear-cart]");
  if (clearCartMarker) {
    window.localStorage.removeItem(CART_STORAGE_KEY);
    updateCartBadge([]);
  }
});
