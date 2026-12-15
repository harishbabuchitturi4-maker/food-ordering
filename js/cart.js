/**
 * SpiceCraft — Shopping Cart, Wishlist, Coupons & LocalStorage Manager
 */

window.SpiceCraftStore = (function () {
  const KEYS = {
    CART: 'spicecraft_cart_v1',
    WISHLIST: 'spicecraft_wishlist_v1',
    COUPON: 'spicecraft_coupon_v1',
    LAST_ORDER: 'spicecraft_last_order_v1',
    NEWSLETTER: 'spicecraft_newsletter_v1'
  };

  const DELIVERY_FEE = 40;
  const FREE_DELIVERY_THRESHOLD = 499;

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Ignore storage quota errors gracefully
    }
  }

  function getCart() {
    const raw = safeRead(KEYS.CART, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (entry) {
      return entry && Number(entry.id) > 0 && Number(entry.qty) > 0;
    });
  }

  function saveCart(cart) {
    safeWrite(KEYS.CART, cart);
    syncBadges();
    document.dispatchEvent(new CustomEvent('spicecraft:cartUpdated', { detail: cart }));
  }

  function addItem(itemId, quantity) {
    const id = Number(itemId);
    const qtyToAdd = Math.max(1, Number(quantity) || 1);
    const item = window.SpiceCraftData.getItemById(id);
    if (!item) return null;

    const cart = getCart();
    const existing = cart.find(function (entry) {
      return entry.id === id;
    });

    if (existing) {
      existing.qty = Math.min(20, existing.qty + qtyToAdd);
    } else {
      cart.push({ id: id, qty: Math.min(20, qtyToAdd) });
    }

    saveCart(cart);
    return item;
  }

  function updateQuantity(itemId, newQty) {
    const id = Number(itemId);
    const qty = Number(newQty);
    let cart = getCart();

    if (qty <= 0) {
      cart = cart.filter(function (entry) {
        return entry.id !== id;
      });
    } else {
      const existing = cart.find(function (entry) {
        return entry.id === id;
      });
      if (existing) {
        existing.qty = Math.min(20, qty);
      }
    }

    saveCart(cart);
  }

  function removeItem(itemId) {
    const id = Number(itemId);
    const cart = getCart().filter(function (entry) {
      return entry.id !== id;
    });
    saveCart(cart);
  }

  function clearCart() {
    saveCart([]);
    removeCoupon();
  }

  function getCartCount() {
    return getCart().reduce(function (sum, entry) {
      return sum + Number(entry.qty || 0);
    }, 0);
  }

  function getDetailedCartItems() {
    const cart = getCart();
    return cart
      .map(function (entry) {
        const product = window.SpiceCraftData.getItemById(entry.id);
        if (!product) return null;
        return Object.assign({}, product, {
          qty: entry.qty,
          lineTotal: product.price * entry.qty
        });
      })
      .filter(Boolean);
  }

  function getAppliedCouponCode() {
    return safeRead(KEYS.COUPON, null);
  }

  function removeCoupon() {
    try {
      localStorage.removeItem(KEYS.COUPON);
    } catch (err) {
      // Ignore
    }
  }

  function applyCoupon(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    const coupons = window.SpiceCraftData.COUPONS;
    if (!code) {
      return { valid: false, message: 'Please enter a coupon code.' };
    }
    const coupon = coupons[code];
    if (!coupon) {
      return { valid: false, message: 'Invalid coupon code. Try SPICE20, WELCOME50, or FREEDEL.' };
    }

    const subtotal = getSubtotal();
    if (subtotal === 0) {
      return { valid: false, message: 'Add items to your cart before applying a coupon.' };
    }

    if (subtotal < coupon.minOrder) {
      return {
        valid: false,
        message: 'Minimum order of ₹' + coupon.minOrder + ' required for ' + coupon.code + '.'
      };
    }

    safeWrite(KEYS.COUPON, coupon.code);
    return {
      valid: true,
      coupon: coupon,
      message: 'Coupon ' + coupon.code + ' applied: ' + coupon.description
    };
  }

  function getSubtotal() {
    return getDetailedCartItems().reduce(function (sum, item) {
      return sum + item.lineTotal;
    }, 0);
  }

  function getTotals() {
    const items = getDetailedCartItems();
    const subtotal = items.reduce(function (sum, item) {
      return sum + item.lineTotal;
    }, 0);

    if (subtotal === 0) {
      return {
        items: [],
        subtotal: 0,
        discount: 0,
        deliveryFee: 0,
        finalTotal: 0,
        freeDeliveryRemaining: FREE_DELIVERY_THRESHOLD,
        coupon: null,
        couponRemovedReason: null
      };
    }

    let deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    let discount = 0;
    let activeCoupon = null;
    let couponRemovedReason = null;

    const savedCode = getAppliedCouponCode();
    if (savedCode && window.SpiceCraftData.COUPONS[savedCode]) {
      const coupon = window.SpiceCraftData.COUPONS[savedCode];
      if (subtotal < coupon.minOrder) {
        removeCoupon();
        couponRemovedReason = coupon.code + ' removed (min order ₹' + coupon.minOrder + ').';
      } else {
        activeCoupon = coupon;
        if (coupon.type === 'percent') {
          discount = Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount);
        } else if (coupon.type === 'flat') {
          discount = Math.min(coupon.value, subtotal);
        } else if (coupon.type === 'free_delivery') {
          deliveryFee = 0;
        }
      }
    }

    const finalTotal = Math.max(0, subtotal - discount + deliveryFee);
    const freeDeliveryRemaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

    return {
      items: items,
      subtotal: subtotal,
      discount: discount,
      deliveryFee: deliveryFee,
      finalTotal: finalTotal,
      freeDeliveryRemaining: freeDeliveryRemaining,
      coupon: activeCoupon,
      couponRemovedReason: couponRemovedReason
    };
  }

  // ==================== WISHLIST ====================
  function getWishlist() {
    const raw = safeRead(KEYS.WISHLIST, []);
    return Array.isArray(raw) ? raw.map(Number) : [];
  }

  function isWishlisted(itemId) {
    return getWishlist().indexOf(Number(itemId)) !== -1;
  }

  function toggleWishlist(itemId) {
    const id = Number(itemId);
    let list = getWishlist();
    let added = false;

    if (list.indexOf(id) !== -1) {
      list = list.filter(function (entry) {
        return entry !== id;
      });
      added = false;
    } else {
      list.push(id);
      added = true;
    }

    safeWrite(KEYS.WISHLIST, list);
    syncBadges();
    document.dispatchEvent(new CustomEvent('spicecraft:wishlistUpdated', { detail: list }));
    return added;
  }

  // ==================== ORDERS & NEWSLETTER ====================
  function saveLastOrder(order) {
    safeWrite(KEYS.LAST_ORDER, order);
  }

  function getLastOrder() {
    return safeRead(KEYS.LAST_ORDER, null);
  }

  function saveNewsletterEmail(email) {
    const list = safeRead(KEYS.NEWSLETTER, []);
    if (list.indexOf(email) === -1) {
      list.push(email);
      safeWrite(KEYS.NEWSLETTER, list);
    }
  }

  // ==================== UI BADGE SYNC ====================
  function syncBadges() {
    const cartCount = getCartCount();
    const wishlistCount = getWishlist().length;

    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = cartCount;
    });

    document.querySelectorAll('[data-wishlist-count]').forEach(function (el) {
      el.textContent = wishlistCount;
      el.style.display = wishlistCount > 0 ? 'inline-flex' : 'none';
    });
  }

  return {
    DELIVERY_FEE: DELIVERY_FEE,
    FREE_DELIVERY_THRESHOLD: FREE_DELIVERY_THRESHOLD,
    getCart: getCart,
    addItem: addItem,
    updateQuantity: updateQuantity,
    removeItem: removeItem,
    clearCart: clearCart,
    getCartCount: getCartCount,
    getDetailedCartItems: getDetailedCartItems,
    applyCoupon: applyCoupon,
    removeCoupon: removeCoupon,
    getAppliedCouponCode: getAppliedCouponCode,
    getTotals: getTotals,
    getWishlist: getWishlist,
    isWishlisted: isWishlisted,
    toggleWishlist: toggleWishlist,
    saveLastOrder: saveLastOrder,
    getLastOrder: getLastOrder,
    saveNewsletterEmail: saveNewsletterEmail,
    syncBadges: syncBadges
  };
})();
