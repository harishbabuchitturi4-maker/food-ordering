/**
 * SpiceCraft — Main Application Controller
 * Handles shared UI chrome, reusable card rendering, and page controllers
 * (Home, Menu, Food Details, Cart, Contact).
 */

window.SpiceCraftApp = (function () {
  const Data = window.SpiceCraftData;
  const Store = window.SpiceCraftStore;

  // ==================== UTILITIES ====================
  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN');
  }

  const FALLBACK_PATHS = {
    'heart': '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    'shopping-bag': '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    'menu': '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'star': '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'trash-2': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    'trash': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'search': '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    'flame': '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    'tag': '<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>',
    'check-circle-2': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'alert-circle': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    'sparkles': '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
    'home': '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    'truck': '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    'bike': '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
    'send': '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    'mail': '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    'user': '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    'eye': '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
    'bot': '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'
  };

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
      return;
    }
    // Offline fallback when Lucide CDN is unreachable
    document.querySelectorAll('i[data-lucide]').forEach(function (el) {
      const name = el.getAttribute('data-lucide');
      const paths = FALLBACK_PATHS[name] || FALLBACK_PATHS['sparkles'];
      const w = el.getAttribute('width') || '18';
      const h = el.getAttribute('height') || '18';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('width', w);
      svg.setAttribute('height', h);
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.innerHTML = paths;
      el.parentNode.replaceChild(svg, el);
    });
  }

  // ==================== TOAST NOTIFICATIONS ====================
  function showToast(message, type) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }

    const toastType = type || 'info';
    const iconName =
      toastType === 'success' ? 'check-circle-2' : toastType === 'error' ? 'alert-circle' : 'sparkles';

    const toast = document.createElement('div');
    toast.className = 'toast ' + toastType;
    toast.innerHTML =
      '<i data-lucide="' + iconName + '" width="18" height="18"></i>' +
      '<span>' + escapeHTML(message) + '</span>';

    container.appendChild(toast);
    refreshIcons();

    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 220ms ease';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 240);
    }, 2800);
  }

  // ==================== SHARED CHROME ====================
  function initSharedChrome() {
    Store.syncBadges();

    // Header scroll elevation
    const header = document.querySelector('.site-header');
    if (header) {
      window.addEventListener('scroll', function () {
        if (window.scrollY > 12) {
          header.classList.add('scrolled');
        } else {
          header.classList.remove('scrolled');
        }
      }, { passive: true });
    }

    // Mobile drawer navigation
    const menuToggle = document.getElementById('mobile-menu-toggle');
    const drawer = document.getElementById('mobile-drawer');
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    const drawerClose = document.getElementById('mobile-drawer-close');

    function setDrawer(open) {
      if (!drawer || !backdrop) return;
      drawer.classList.toggle('open', open);
      backdrop.classList.toggle('open', open);
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.style.overflow = open ? 'hidden' : '';
    }

    if (menuToggle) {
      menuToggle.addEventListener('click', function () { setDrawer(true); });
    }
    if (drawerClose) {
      drawerClose.addEventListener('click', function () { setDrawer(false); });
    }
    if (backdrop) {
      backdrop.addEventListener('click', function () { setDrawer(false); });
    }

    // Back to top button
    const backToTop = document.getElementById('back-to-top');
    if (backToTop) {
      window.addEventListener('scroll', function () {
        backToTop.classList.toggle('visible', window.scrollY > 380);
      }, { passive: true });

      backToTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Coupon quick copy chips
    document.querySelectorAll('[data-copy-coupon]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const code = btn.getAttribute('data-copy-coupon');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(function () {});
        }
        showToast('Coupon ' + code + ' copied! Apply it in your cart.', 'success');
      });
    });

    // Wishlist Modal
    initWishlistModal();

    // Newsletter form
    initNewsletterForm();

    // Global delegated clicks for Add to Cart & Wishlist Heart buttons
    document.addEventListener('click', function (e) {
      const addBtn = e.target.closest('[data-add-to-cart]');
      if (addBtn) {
        const id = Number(addBtn.getAttribute('data-add-to-cart'));
        const qtyAttr = Number(addBtn.getAttribute('data-qty')) || 1;
        const added = Store.addItem(id, qtyAttr);
        if (added) {
          showToast(added.name + ' added to cart!', 'success');
          updateAllCardButtons();
          if (window.SpiceCraftActivity) {
            window.SpiceCraftActivity.log('add_to_cart', 'Added ' + added.name + ' to cart', {
              dish: added.name,
              qty: qtyAttr,
              price: '₹' + added.price
            });
          }
        }
        return;
      }

      const wishBtn = e.target.closest('[data-toggle-wishlist]');
      if (wishBtn) {
        const id = Number(wishBtn.getAttribute('data-toggle-wishlist'));
        const item = Data.getItemById(id);
        const nowAdded = Store.toggleWishlist(id);
        updateAllWishlistButtons();
        if (item) {
          showToast(
            nowAdded ? item.name + ' saved to wishlist' : item.name + ' removed from wishlist',
            nowAdded ? 'success' : 'info'
          );
          if (window.SpiceCraftActivity) {
            window.SpiceCraftActivity.log('wishlist_toggle', (nowAdded ? 'Saved ' : 'Removed ') + item.name + (nowAdded ? ' to wishlist' : ' from wishlist'), {
              dish: item.name,
              action: nowAdded ? 'saved' : 'removed'
            });
          }
        }
        renderWishlistModalItems();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        setDrawer(false);
        closeWishlistModal();
      }
    });

    refreshIcons();
  }

  // ==================== WISHLIST MODAL ====================
  function ensureWishlistModalExists() {
    if (document.getElementById('wishlist-modal-backdrop')) return;
    const modal = document.createElement('div');
    modal.id = 'wishlist-modal-backdrop';
    modal.className = 'modal-backdrop';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
      '<div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="wishlist-modal-title">' +
        '<div class="modal-header">' +
          '<h3 id="wishlist-modal-title">Your Saved Dishes</h3>' +
          '<button type="button" class="icon-btn" id="wishlist-modal-close" aria-label="Close wishlist">' +
            '<i data-lucide="x" width="18" height="18"></i>' +
          '</button>' +
        '</div>' +
        '<div class="modal-body" id="wishlist-modal-body"></div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeWishlistModal();
    });
    document.getElementById('wishlist-modal-close').addEventListener('click', closeWishlistModal);
    refreshIcons();
  }

  function openWishlistModal() {
    ensureWishlistModalExists();
    renderWishlistModalItems();
    const modal = document.getElementById('wishlist-modal-backdrop');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeWishlistModal() {
    const modal = document.getElementById('wishlist-modal-backdrop');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function renderWishlistModalItems() {
    const body = document.getElementById('wishlist-modal-body');
    if (!body) return;
    const ids = Store.getWishlist();
    const items = ids.map(Data.getItemById).filter(Boolean);

    if (items.length === 0) {
      body.innerHTML =
        '<div class="empty-state" style="padding: 36px 20px; border: none;">' +
          '<div class="empty-state-icon"><i data-lucide="heart" width="28" height="28"></i></div>' +
          '<h3>No saved dishes yet</h3>' +
          '<p>Tap the heart icon on any dish to bookmark your favorites here.</p>' +
          '<a href="menu.html" class="btn btn-primary btn-sm">Explore Menu</a>' +
        '</div>';
      refreshIcons();
      return;
    }

    body.innerHTML = items.map(function (item) {
      return (
        '<div class="wishlist-item-row">' +
          '<div class="wishlist-item-left">' +
            '<img src="' + escapeHTML(item.image) + '" alt="' + escapeHTML(item.name) + '">' +
            '<div>' +
              '<a href="food-details.html?id=' + item.id + '" style="font-weight:700;display:block;">' + escapeHTML(item.name) + '</a>' +
              '<span style="font-size:0.85rem;color:var(--text-muted);">' + formatINR(item.price) + ' • ' + escapeHTML(item.category) + '</span>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<button type="button" class="btn btn-primary btn-sm" data-add-to-cart="' + item.id + '">Add</button>' +
            '<button type="button" class="icon-btn" style="width:34px;height:34px;" data-toggle-wishlist="' + item.id + '" aria-label="Remove from wishlist">' +
              '<i data-lucide="trash-2" width="15" height="15"></i>' +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
    refreshIcons();
  }

  function initWishlistModal() {
    document.querySelectorAll('[data-open-wishlist]').forEach(function (btn) {
      btn.addEventListener('click', openWishlistModal);
    });
  }

  const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
  const WEB3FORMS_ACCESS_KEY = '1bfe6be3-2db5-40ef-9038-25ef4214356a';

  /**
   * Submits a payload object to the Web3Forms REST API.
   */
  async function submitToWeb3Forms(payload) {
    const response = await fetch(WEB3FORMS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(Object.assign({ access_key: WEB3FORMS_ACCESS_KEY }, payload))
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Unable to submit form right now.');
    }
    return result;
  }

  // ==================== NEWSLETTER VALIDATION ====================
  function initNewsletterForm() {
    const form = document.getElementById('newsletter-form');
    if (!form) return;
    const input = document.getElementById('newsletter-email');
    const errorEl = document.getElementById('newsletter-error');
    const submitBtn = document.getElementById('newsletter-submit-btn');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const email = String(input.value || '').trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!email) {
        errorEl.textContent = 'Please enter your email address.';
        input.focus();
        return;
      }
      if (!emailRegex.test(email)) {
        errorEl.textContent = 'Please enter a valid email (e.g., name@example.com).';
        input.focus();
        return;
      }

      errorEl.textContent = '';
      const originalText = submitBtn ? submitBtn.textContent : 'Subscribe';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Joining...';
      }

      try {
        await submitToWeb3Forms({
          subject: 'New SpiceCraft Newsletter Subscription',
          from_name: 'SpiceCraft Newsletter',
          email: email,
          message: 'New newsletter subscriber: ' + email
        });
        Store.saveNewsletterEmail(email);
        input.value = '';
        showToast('Subscribed! Welcome gift code SPICE20 unlocked.', 'success');
      } catch (err) {
        errorEl.textContent = err.message || 'Subscription failed. Please try again.';
        showToast('Could not subscribe right now. Please try again.', 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      }
    });
  }

  // ==================== CARD RENDERING ====================
  function getCartQtyForItem(itemId) {
    const match = Store.getCart().find(function (entry) {
      return entry.id === itemId;
    });
    return match ? match.qty : 0;
  }

  function createFoodCardHTML(item) {
    const isVeg = item.diet === 'veg';
    const wishActive = Store.isWishlisted(item.id);
    const qtyInCart = getCartQtyForItem(item.id);

    return (
      '<article class="food-card" data-food-id="' + item.id + '">' +
        '<div class="food-card-media">' +
          '<a href="food-details.html?id=' + item.id + '" aria-label="View details for ' + escapeHTML(item.name) + '">' +
            '<img src="' + escapeHTML(item.image) + '" alt="' + escapeHTML(item.name) + '" loading="lazy">' +
          '</a>' +
          '<div class="food-card-badges">' +
            (item.bestseller
              ? '<span class="badge-tag bestseller"><i data-lucide="flame" width="12" height="12"></i> Bestseller</span>'
              : '<span class="badge-tag">' + escapeHTML(item.category) + '</span>') +
            '<button type="button" class="wishlist-btn ' + (wishActive ? 'active' : '') + '" data-toggle-wishlist="' + item.id + '" aria-label="Save ' + escapeHTML(item.name) + ' to wishlist">' +
              '<i data-lucide="heart" width="16" height="16"></i>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="food-card-body">' +
          '<div class="food-card-meta-row">' +
            '<span class="diet-indicator ' + (isVeg ? 'veg' : 'non-veg') + '">' +
              '<img src="assets/icons/' + (isVeg ? 'veg.svg' : 'non-veg.svg') + '" alt="' + (isVeg ? 'Vegetarian' : 'Non-Vegetarian') + '">' +
              (isVeg ? 'Veg' : 'Non-Veg') +
            '</span>' +
            '<span class="rating-pill" aria-label="Rated ' + item.rating + ' out of 5">' +
              '<i data-lucide="star"></i>' +
              item.rating.toFixed(1) +
            '</span>' +
          '</div>' +
          '<h3 class="food-card-title">' +
            '<a href="food-details.html?id=' + item.id + '">' + escapeHTML(item.name) + '</a>' +
          '</h3>' +
          '<p class="food-card-desc">' + escapeHTML(item.shortDesc) + '</p>' +
          '<div class="food-card-footer">' +
            '<div class="food-price-wrap">' +
              '<span class="food-price">' + formatINR(item.price) + '</span>' +
              '<span class="food-prep-time">' + escapeHTML(item.prepTime) + '</span>' +
            '</div>' +
            '<button type="button" class="add-cart-btn ' + (qtyInCart > 0 ? 'in-cart' : '') + '" data-add-to-cart="' + item.id + '">' +
              '<i data-lucide="' + (qtyInCart > 0 ? 'check' : 'plus') + '" width="15" height="15"></i>' +
              '<span>' + (qtyInCart > 0 ? 'Added (' + qtyInCart + ')' : 'Add') + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function updateAllCardButtons() {
    document.querySelectorAll('[data-add-to-cart]').forEach(function (btn) {
      if (btn.hasAttribute('data-static-label')) return;
      const id = Number(btn.getAttribute('data-add-to-cart'));
      const qty = getCartQtyForItem(id);
      const isDetailsBtn = btn.classList.contains('btn-lg');
      if (isDetailsBtn) return;
      if (btn.closest('.wishlist-item-row')) return;

      btn.classList.toggle('in-cart', qty > 0);
      btn.innerHTML =
        '<i data-lucide="' + (qty > 0 ? 'check' : 'plus') + '" width="15" height="15"></i>' +
        '<span>' + (qty > 0 ? 'Added (' + qty + ')' : 'Add') + '</span>';
    });
    refreshIcons();
  }

  function updateAllWishlistButtons() {
    document.querySelectorAll('[data-toggle-wishlist]').forEach(function (btn) {
      if (btn.closest('.wishlist-item-row')) return;
      const id = Number(btn.getAttribute('data-toggle-wishlist'));
      btn.classList.toggle('active', Store.isWishlisted(id));
    });
  }

  // ==================== HOME PAGE ====================
  function initHomePage() {
    const categoriesGrid = document.getElementById('home-categories-grid');
    if (categoriesGrid) {
      categoriesGrid.innerHTML = Data.CATEGORIES.map(function (cat) {
        const count = Data.MENU_ITEMS.filter(function (i) { return i.category === cat.id; }).length;
        return (
          '<a href="menu.html?category=' + encodeURIComponent(cat.id) + '" class="category-card">' +
            '<div class="category-thumb">' +
              '<img src="' + escapeHTML(cat.image) + '" alt="' + escapeHTML(cat.name) + '" loading="lazy">' +
            '</div>' +
            '<span class="category-name">' + escapeHTML(cat.name) + '</span>' +
            '<span class="category-count">' + count + ' dishes</span>' +
          '</a>'
        );
      }).join('');
    }

    const featuredGrid = document.getElementById('featured-dishes-grid');
    if (featuredGrid) {
      const featured = Data.MENU_ITEMS.filter(function (item) { return item.featured; }).slice(0, 4);
      featuredGrid.innerHTML = featured.map(createFoodCardHTML).join('');
    }

    const bestsellersGrid = document.getElementById('bestsellers-grid');
    if (bestsellersGrid) {
      const bestsellers = Data.MENU_ITEMS
        .filter(function (item) { return item.bestseller; })
        .sort(function (a, b) { return b.popularity - a.popularity; })
        .slice(0, 4);
      bestsellersGrid.innerHTML = bestsellers.map(createFoodCardHTML).join('');
    }

    const reviewsGrid = document.getElementById('reviews-grid');
    if (reviewsGrid) {
      reviewsGrid.innerHTML = Data.REVIEWS.map(function (rev) {
        const stars = new Array(rev.rating).fill('<i data-lucide="star"></i>').join('');
        return (
          '<article class="review-card">' +
            '<div>' +
              '<div class="review-stars" aria-label="' + rev.rating + ' stars">' + stars + '</div>' +
              '<p class="review-quote" style="margin-top:14px;">"' + escapeHTML(rev.quote) + '"</p>' +
            '</div>' +
            '<div class="review-author">' +
              '<div class="avatar-circle">' + escapeHTML(rev.initials) + '</div>' +
              '<div>' +
                '<strong>' + escapeHTML(rev.name) + '</strong>' +
                '<span>' + escapeHTML(rev.role) + '</span>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    refreshIcons();
  }

  // ==================== MENU PAGE ====================
  function initMenuPage() {
    const grid = document.getElementById('menu-grid');
    const searchInput = document.getElementById('menu-search');
    const searchClear = document.getElementById('menu-search-clear');
    const categoryTabsWrap = document.getElementById('category-tabs');
    const dietPillsWrap = document.getElementById('diet-pills');
    const sortSelect = document.getElementById('menu-sort');
    const resultsText = document.getElementById('menu-results-count');
    const resetAllBtn = document.getElementById('menu-reset-top');

    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    const initialCat = params.get('category') || 'All';

    const state = {
      search: params.get('search') || '',
      category: Data.CATEGORIES.some(function (c) { return c.id === initialCat; }) ? initialCat : 'All',
      diet: 'all',
      sort: 'popular'
    };

    // Build Category Tabs
    const tabOptions = ['All'].concat(Data.CATEGORIES.map(function (c) { return c.id; }));
    categoryTabsWrap.innerHTML = tabOptions.map(function (cat) {
      return (
        '<button type="button" class="category-tab ' + (state.category === cat ? 'active' : '') + '" data-category="' + escapeHTML(cat) + '">' +
          escapeHTML(cat) +
        '</button>'
      );
    }).join('');

    if (state.search) {
      searchInput.value = state.search;
      searchClear.classList.add('visible');
    }

    function renderMenu(withSkeleton) {
      if (withSkeleton) {
        grid.innerHTML = new Array(4).fill(
          '<div class="skeleton-card">' +
            '<div class="skeleton-box skeleton-img"></div>' +
            '<div class="skeleton-box skeleton-line"></div>' +
            '<div class="skeleton-box skeleton-line short"></div>' +
          '</div>'
        ).join('');
        setTimeout(applyAndRender, 180);
      } else {
        applyAndRender();
      }
    }

    function applyAndRender() {
      const q = state.search.trim().toLowerCase();
      let filtered = Data.MENU_ITEMS.filter(function (item) {
        const matchesCat = state.category === 'All' || item.category === state.category;
        const matchesDiet = state.diet === 'all' || item.diet === state.diet;
        const matchesSearch =
          !q ||
          item.name.toLowerCase().indexOf(q) !== -1 ||
          item.category.toLowerCase().indexOf(q) !== -1 ||
          item.shortDesc.toLowerCase().indexOf(q) !== -1;
        return matchesCat && matchesDiet && matchesSearch;
      });

      if (state.sort === 'price-asc') {
        filtered.sort(function (a, b) { return a.price - b.price; });
      } else if (state.sort === 'price-desc') {
        filtered.sort(function (a, b) { return b.price - a.price; });
      } else if (state.sort === 'rating') {
        filtered.sort(function (a, b) { return b.rating - a.rating; });
      } else {
        filtered.sort(function (a, b) { return b.popularity - a.popularity; });
      }

      resultsText.textContent =
        'Showing ' + filtered.length + ' ' + (filtered.length === 1 ? 'dish' : 'dishes') +
        (state.category !== 'All' ? ' in ' + state.category : '');

      if (filtered.length === 0) {
        grid.innerHTML =
          '<div class="empty-state" style="grid-column: 1 / -1;">' +
            '<div class="empty-state-icon"><i data-lucide="search-x" width="30" height="30"></i></div>' +
            '<h3>No matching dishes found</h3>' +
            '<p>Try clearing your search or switching category and dietary filters.</p>' +
            '<button type="button" class="btn btn-primary" id="empty-reset-filters">Reset All Filters</button>' +
          '</div>';
        refreshIcons();
        const resetBtn = document.getElementById('empty-reset-filters');
        if (resetBtn) resetBtn.addEventListener('click', resetFilters);
        return;
      }

      grid.innerHTML = filtered.map(createFoodCardHTML).join('');
      refreshIcons();
    }

    function resetFilters() {
      state.search = '';
      state.category = 'All';
      state.diet = 'all';
      state.sort = 'popular';
      searchInput.value = '';
      searchClear.classList.remove('visible');
      sortSelect.value = 'popular';
      categoryTabsWrap.querySelectorAll('.category-tab').forEach(function (t) {
        t.classList.toggle('active', t.getAttribute('data-category') === 'All');
      });
      dietPillsWrap.querySelectorAll('.diet-pill').forEach(function (p) {
        p.classList.toggle('active', p.getAttribute('data-diet') === 'all');
      });
      renderMenu(false);
    }

    let searchLogTimer = null;
    searchInput.addEventListener('input', function () {
      state.search = searchInput.value;
      searchClear.classList.toggle('visible', state.search.length > 0);
      renderMenu(false);
      clearTimeout(searchLogTimer);
      searchLogTimer = setTimeout(function () {
        if (window.SpiceCraftActivity) {
          window.SpiceCraftActivity.logSearch(state.search);
        }
      }, 850);
    });

    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        clearTimeout(searchLogTimer);
        if (window.SpiceCraftActivity) {
          window.SpiceCraftActivity.logSearch(state.search);
        }
      }
    });

    searchClear.addEventListener('click', function () {
      state.search = '';
      searchInput.value = '';
      searchClear.classList.remove('visible');
      renderMenu(false);
      searchInput.focus();
    });

    categoryTabsWrap.addEventListener('click', function (e) {
      const btn = e.target.closest('.category-tab');
      if (!btn) return;
      state.category = btn.getAttribute('data-category');
      categoryTabsWrap.querySelectorAll('.category-tab').forEach(function (t) {
        t.classList.toggle('active', t === btn);
      });
      renderMenu(false);
    });

    dietPillsWrap.addEventListener('click', function (e) {
      const btn = e.target.closest('.diet-pill');
      if (!btn) return;
      state.diet = btn.getAttribute('data-diet');
      dietPillsWrap.querySelectorAll('.diet-pill').forEach(function (p) {
        p.classList.toggle('active', p === btn);
      });
      renderMenu(false);
    });

    sortSelect.addEventListener('change', function () {
      state.sort = sortSelect.value;
      renderMenu(false);
    });

    if (resetAllBtn) {
      resetAllBtn.addEventListener('click', resetFilters);
    }

    renderMenu(true);
  }

  // ==================== FOOD DETAILS PAGE ====================
  function initFoodDetailsPage() {
    const container = document.getElementById('food-details-container');
    const relatedGrid = document.getElementById('related-dishes-grid');
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');
    const item = Data.getItemById(idParam || 1);

    if (!item) {
      container.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-state-icon"><i data-lucide="utensils-crossed" width="30" height="30"></i></div>' +
          '<h2>Dish Not Found</h2>' +
          '<p>The dish you are looking for is unavailable or does not exist.</p>' +
          '<a href="menu.html" class="btn btn-primary">Browse Full Menu</a>' +
        '</div>';
      refreshIcons();
      return;
    }

    document.title = item.name + ' — SpiceCraft';
    const crumbEl = document.getElementById('details-breadcrumb-name');
    if (crumbEl) crumbEl.textContent = item.name;

    const isVeg = item.diet === 'veg';
    const wishActive = Store.isWishlisted(item.id);
    let selectedQty = 1;

    container.innerHTML =
      '<div class="details-grid">' +
        '<div class="details-image-wrap">' +
          '<img src="' + escapeHTML(item.image) + '" alt="' + escapeHTML(item.name) + '">' +
        '</div>' +
        '<div class="details-info">' +
          '<div class="details-badges">' +
            '<span class="diet-indicator ' + (isVeg ? 'veg' : 'non-veg') + '">' +
              '<img src="assets/icons/' + (isVeg ? 'veg.svg' : 'non-veg.svg') + '" alt="' + (isVeg ? 'Vegetarian' : 'Non-Vegetarian') + '">' +
              (isVeg ? '100% Vegetarian' : 'Non-Vegetarian') +
            '</span>' +
            '<span class="details-category-pill">' + escapeHTML(item.category) + '</span>' +
            '<span class="rating-pill"><i data-lucide="star"></i> ' + item.rating.toFixed(1) + ' (' + item.reviewsCount + ' reviews)</span>' +
          '</div>' +
          '<h1 class="details-title">' + escapeHTML(item.name) + '</h1>' +
          '<div class="details-price-row">' +
            '<span class="details-price">' + formatINR(item.price) + '</span>' +
            '<span style="color:var(--text-muted);font-size:0.9rem;">Inclusive of all taxes</span>' +
          '</div>' +
          '<p style="color:var(--text-secondary);font-size:1.02rem;line-height:1.7;">' + escapeHTML(item.description) + '</p>' +
          '<div class="details-specs">' +
            '<div class="spec-item"><strong>' + escapeHTML(item.prepTime) + '</strong><span>Prep & Delivery</span></div>' +
            '<div class="spec-item"><strong>' + escapeHTML(item.calories) + '</strong><span>Approx. Energy</span></div>' +
            '<div class="spec-item"><strong>' + escapeHTML(item.serving) + '</strong><span>Portion Size</span></div>' +
          '</div>' +
          '<div>' +
            '<h3 style="font-size:0.95rem;margin-bottom:10px;">Key Ingredients</h3>' +
            '<div class="ingredients-list">' +
              item.ingredients.map(function (ing) {
                return '<span class="ingredient-chip">' + escapeHTML(ing) + '</span>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="details-actions">' +
            '<div class="qty-control" aria-label="Quantity selector">' +
              '<button type="button" class="qty-btn" id="details-qty-minus" aria-label="Decrease quantity">-</button>' +
              '<span class="qty-value" id="details-qty-value">1</span>' +
              '<button type="button" class="qty-btn" id="details-qty-plus" aria-label="Increase quantity">+</button>' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-lg" id="details-add-btn">' +
              '<i data-lucide="shopping-bag" width="18" height="18"></i>' +
              '<span>Add to Cart — ' + formatINR(item.price) + '</span>' +
            '</button>' +
            '<button type="button" class="icon-btn wishlist-btn ' + (wishActive ? 'active' : '') + '" data-toggle-wishlist="' + item.id + '" aria-label="Save to wishlist">' +
              '<i data-lucide="heart" width="18" height="18"></i>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    const qtyValueEl = document.getElementById('details-qty-value');
    const addBtn = document.getElementById('details-add-btn');

    function syncQtyUI() {
      qtyValueEl.textContent = selectedQty;
      addBtn.querySelector('span').textContent = 'Add to Cart — ' + formatINR(item.price * selectedQty);
    }

    document.getElementById('details-qty-minus').addEventListener('click', function () {
      if (selectedQty > 1) {
        selectedQty -= 1;
        syncQtyUI();
      }
    });

    document.getElementById('details-qty-plus').addEventListener('click', function () {
      if (selectedQty < 20) {
        selectedQty += 1;
        syncQtyUI();
      }
    });

    addBtn.addEventListener('click', function () {
      Store.addItem(item.id, selectedQty);
      showToast(selectedQty + ' × ' + item.name + ' added to cart!', 'success');
    });

    if (relatedGrid) {
      const related = Data.getRelatedItems(item, 4);
      relatedGrid.innerHTML = related.map(createFoodCardHTML).join('');
    }

    refreshIcons();
  }

  // ==================== SHOPPING CART PAGE ====================
  function initCartPage() {
    const root = document.getElementById('cart-page-root');
    if (!root) return;

    function renderCart() {
      const totals = Store.getTotals();

      if (totals.items.length === 0) {
        root.innerHTML =
          '<div class="empty-state">' +
            '<div class="empty-state-icon"><i data-lucide="shopping-bag" width="32" height="32"></i></div>' +
            '<h2>Your Cart is Empty</h2>' +
            '<p>Looks like you haven’t added any delicious dishes yet. Explore our fresh menu and treat yourself!</p>' +
            '<a href="menu.html" class="btn btn-primary btn-lg">Explore Food Menu</a>' +
          '</div>';
        refreshIcons();
        return;
      }

      const itemsHTML = totals.items.map(function (item) {
        const isVeg = item.diet === 'veg';
        return (
          '<div class="cart-item-row" data-cart-row="' + item.id + '">' +
            '<a href="food-details.html?id=' + item.id + '" class="cart-item-thumb">' +
              '<img src="' + escapeHTML(item.image) + '" alt="' + escapeHTML(item.name) + '">' +
            '</a>' +
            '<div class="cart-item-info">' +
              '<div class="cart-item-meta">' +
                '<span class="diet-indicator ' + (isVeg ? 'veg' : 'non-veg') + '">' +
                  '<img src="assets/icons/' + (isVeg ? 'veg.svg' : 'non-veg.svg') + '" alt="' + (isVeg ? 'Veg' : 'Non-Veg') + '">' +
                  (isVeg ? 'Veg' : 'Non-Veg') +
                '</span>' +
                '<span>• ' + escapeHTML(item.category) + '</span>' +
              '</div>' +
              '<h3><a href="food-details.html?id=' + item.id + '">' + escapeHTML(item.name) + '</a></h3>' +
              '<div style="color:var(--text-secondary);font-size:0.9rem;">' + formatINR(item.price) + ' each</div>' +
            '</div>' +
            '<div class="cart-item-controls">' +
              '<span class="cart-item-total">' + formatINR(item.lineTotal) + '</span>' +
              '<div class="qty-control" style="height:36px;">' +
                '<button type="button" class="qty-btn" style="width:32px;height:36px;" data-cart-dec="' + item.id + '" aria-label="Decrease quantity">-</button>' +
                '<span class="qty-value" style="min-width:28px;font-size:0.9rem;">' + item.qty + '</span>' +
                '<button type="button" class="qty-btn" style="width:32px;height:36px;" data-cart-inc="' + item.id + '" aria-label="Increase quantity">+</button>' +
              '</div>' +
              '<button type="button" class="remove-item-btn" data-cart-remove="' + item.id + '">' +
                '<i data-lucide="trash-2" width="14" height="14"></i> Remove' +
              '</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      const freeBanner =
        totals.deliveryFee === 0
          ? '<div class="free-delivery-banner"><i data-lucide="truck" width="18" height="18"></i> Yay! You unlocked FREE delivery on this order.</div>'
          : '<div class="free-delivery-banner pending"><i data-lucide="sparkles" width="18" height="18"></i> Add ' + formatINR(totals.freeDeliveryRemaining) + ' more for FREE delivery (or use FREEDEL).</div>';

      root.innerHTML =
        '<div class="cart-layout">' +
          '<div class="panel-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:22px;padding-bottom:14px;border-bottom:1px solid var(--border-light);">' +
              '<h2>Your Order Items (' + Store.getCartCount() + ')</h2>' +
              '<button type="button" class="btn btn-ghost btn-sm" id="clear-cart-btn" style="color:var(--color-error);">' +
                '<i data-lucide="trash" width="15" height="15"></i> Clear Cart' +
              '</button>' +
            '</div>' +
            '<div class="cart-items-list">' + itemsHTML + '</div>' +
            '<div style="margin-top:24px;padding-top:18px;border-top:1px solid var(--border-light);display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;">' +
              '<a href="menu.html" class="btn btn-outline"><i data-lucide="arrow-left" width="16" height="16"></i> Continue Shopping</a>' +
            '</div>' +
          '</div>' +
          '<aside class="panel-card summary-card">' +
            '<h2 class="summary-title">Bill Summary</h2>' +
            freeBanner +
            '<form class="coupon-box" id="cart-coupon-form">' +
              '<label for="coupon-code-input" class="sr-only">Coupon Code</label>' +
              '<input type="text" id="coupon-code-input" class="coupon-input" placeholder="Try SPICE20 or WELCOME50" value="' + (totals.coupon ? escapeHTML(totals.coupon.code) : '') + '">' +
              (totals.coupon
                ? '<button type="button" class="btn btn-outline btn-sm" id="remove-coupon-btn">Remove</button>'
                : '<button type="submit" class="btn btn-secondary btn-sm">Apply</button>') +
            '</form>' +
            '<div class="coupon-feedback ' + (totals.coupon ? 'success' : '') + '" id="coupon-feedback">' +
              (totals.coupon ? 'Applied ' + escapeHTML(totals.coupon.code) + ': ' + escapeHTML(totals.coupon.description) : (totals.couponRemovedReason ? escapeHTML(totals.couponRemovedReason) : '')) +
            '</div>' +
            '<div class="summary-rows">' +
              '<div class="summary-row"><span>Item Subtotal</span><span>' + formatINR(totals.subtotal) + '</span></div>' +
              (totals.discount > 0
                ? '<div class="summary-row discount"><span>Coupon Discount (' + escapeHTML(totals.coupon.code) + ')</span><span>- ' + formatINR(totals.discount) + '</span></div>'
                : '') +
              '<div class="summary-row"><span>Delivery Charges</span><span>' + (totals.deliveryFee === 0 ? '<strong style="color:var(--color-veg);">FREE</strong>' : formatINR(totals.deliveryFee)) + '</span></div>' +
              '<div class="summary-row total"><span>To Pay</span><span>' + formatINR(totals.finalTotal) + '</span></div>' +
            '</div>' +
            '<a href="checkout.html" class="btn btn-primary btn-lg btn-block">' +
              'Proceed to Checkout <i data-lucide="arrow-right" width="18" height="18"></i>' +
            '</a>' +
          '</aside>' +
        '</div>';

      bindCartEvents();
      refreshIcons();
    }

    function bindCartEvents() {
      root.querySelectorAll('[data-cart-inc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = Number(btn.getAttribute('data-cart-inc'));
          const qty = getCartQtyForItem(id);
          Store.updateQuantity(id, qty + 1);
          renderCart();
        });
      });

      root.querySelectorAll('[data-cart-dec]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = Number(btn.getAttribute('data-cart-dec'));
          const qty = getCartQtyForItem(id);
          const item = Data.getItemById(id);
          Store.updateQuantity(id, qty - 1);
          if (qty - 1 <= 0) {
            showToast('Item removed from cart', 'info');
            if (window.SpiceCraftActivity && item) {
              window.SpiceCraftActivity.log('remove_from_cart', 'Removed ' + item.name + ' from cart', { dish: item.name });
            }
          }
          renderCart();
        });
      });

      root.querySelectorAll('[data-cart-remove]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = Number(btn.getAttribute('data-cart-remove'));
          const item = Data.getItemById(id);
          Store.removeItem(id);
          showToast('Item removed from cart', 'info');
          if (window.SpiceCraftActivity && item) {
            window.SpiceCraftActivity.log('remove_from_cart', 'Removed ' + item.name + ' from cart', { dish: item.name });
          }
          renderCart();
        });
      });

      const clearBtn = document.getElementById('clear-cart-btn');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          Store.clearCart();
          showToast('Shopping cart cleared', 'info');
          renderCart();
        });
      }

      const couponForm = document.getElementById('cart-coupon-form');
      if (couponForm) {
        couponForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const code = document.getElementById('coupon-code-input').value;
          const res = Store.applyCoupon(code);
          const feedback = document.getElementById('coupon-feedback');
          if (res.valid) {
            showToast(res.message, 'success');
            if (window.SpiceCraftActivity) {
              window.SpiceCraftActivity.log('coupon_apply', 'Applied coupon ' + code.trim().toUpperCase(), {
                code: code.trim().toUpperCase()
              });
            }
            renderCart();
          } else {
            feedback.className = 'coupon-feedback error';
            feedback.textContent = res.message;
          }
        });
      }

      const removeCouponBtn = document.getElementById('remove-coupon-btn');
      if (removeCouponBtn) {
        removeCouponBtn.addEventListener('click', function () {
          Store.removeCoupon();
          showToast('Coupon removed', 'info');
          renderCart();
        });
      }
    }

    document.addEventListener('spicecraft:cartRefreshRequested', function () {
      renderCart();
    });

    renderCart();
  }

  // ==================== CONTACT PAGE ====================
  function initContactPage() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const statusBanner = document.getElementById('contact-success-banner');
    const submitBtn = document.getElementById('contact-submit-btn');

    function setFieldError(id, msg) {
      const input = document.getElementById(id);
      const err = document.getElementById(id + '-error');
      if (input) input.classList.toggle('invalid', Boolean(msg));
      if (err) err.textContent = msg || '';
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const name = document.getElementById('contact-name').value.trim();
      const email = document.getElementById('contact-email').value.trim();
      const phone = document.getElementById('contact-phone').value.trim();
      const subject = document.getElementById('contact-subject').value.trim();
      const message = document.getElementById('contact-message').value.trim();
      const botcheckInput = form.querySelector('input[name="botcheck"]');
      if (botcheckInput && botcheckInput.checked) return;

      let hasError = false;
      if (name.length < 2) {
        setFieldError('contact-name', 'Please enter your full name.');
        hasError = true;
      } else {
        setFieldError('contact-name', '');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('contact-email', 'Please enter a valid email address.');
        hasError = true;
      } else {
        setFieldError('contact-email', '');
      }

      if (phone && !/^[6-9]\d{9}$/.test(phone.replace(/\s+/g, ''))) {
        setFieldError('contact-phone', 'Enter a valid 10-digit Indian mobile number.');
        hasError = true;
      } else {
        setFieldError('contact-phone', '');
      }

      if (subject.length < 3) {
        setFieldError('contact-subject', 'Please specify a brief subject.');
        hasError = true;
      } else {
        setFieldError('contact-subject', '');
      }

      if (message.length < 10) {
        setFieldError('contact-message', 'Please write at least 10 characters in your message.');
        hasError = true;
      } else {
        setFieldError('contact-message', '');
      }

      if (hasError) {
        showToast('Please fix the highlighted fields.', 'error');
        return;
      }

      const originalMarkup = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      try {
        await submitToWeb3Forms({
          from_name: 'SpiceCraft Contact Form',
          name: name,
          email: email,
          phone: phone || 'Not provided',
          subject: '[SpiceCraft Contact] ' + subject,
          message: message
        });

        form.reset();
        if (statusBanner) {
          statusBanner.style.display = 'flex';
        }
        showToast('Message sent! Our support team will reply within 24 hours.', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to send message. Please try again.', 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalMarkup;
          refreshIcons();
        }
      }
    });
  }

  // ==================== BOOTSTRAP ====================
  document.addEventListener('DOMContentLoaded', function () {
    initSharedChrome();
    const page = document.body.getAttribute('data-page');
    if (page === 'home') initHomePage();
    if (page === 'menu') initMenuPage();
    if (page === 'details') initFoodDetailsPage();
    if (page === 'cart') initCartPage();
    if (page === 'contact') initContactPage();
  });

  return {
    showToast: showToast,
    formatINR: formatINR,
    escapeHTML: escapeHTML,
    refreshIcons: refreshIcons,
    updateAllCardButtons: updateAllCardButtons
  };
})();
