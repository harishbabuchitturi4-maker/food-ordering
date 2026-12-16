/**
 * SpiceCraft — Checkout & Order Confirmation Controller
 */

(function () {
  const Store = window.SpiceCraftStore;
  const App = window.SpiceCraftApp;

  function setError(fieldId, message) {
    const input = document.getElementById(fieldId);
    const errEl = document.getElementById(fieldId + '-error');
    if (input) input.classList.toggle('invalid', Boolean(message));
    if (errEl) errEl.textContent = message || '';
  }

  function generateOrderId() {
    const now = new Date();
    const datePart =
      String(now.getFullYear()).slice(-2) +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return 'SPC-' + datePart + '-' + rand;
  }

  function initCheckoutPage() {
    const root = document.getElementById('checkout-root');
    if (!root) return;

    const totals = Store.getTotals();
    if (totals.items.length === 0) {
      root.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-state-icon"><i data-lucide="shopping-cart" width="30" height="30"></i></div>' +
          '<h2>No Items to Checkout</h2>' +
          '<p>Your cart is currently empty. Add some dishes from the menu before placing an order.</p>' +
          '<a href="menu.html" class="btn btn-primary btn-lg">Browse Menu</a>' +
        '</div>';
      App.refreshIcons();
      return;
    }

    // Render Order Summary Sidebar
    const summaryItemsEl = document.getElementById('checkout-items-list');
    const summaryTotalsEl = document.getElementById('checkout-totals-rows');

    if (summaryItemsEl) {
      summaryItemsEl.innerHTML = totals.items.map(function (item) {
        return (
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-block:10px;border-bottom:1px solid var(--border-light);">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<img src="' + App.escapeHTML(item.image) + '" alt="' + App.escapeHTML(item.name) + '" style="width:48px;height:44px;border-radius:8px;object-fit:cover;">' +
              '<div>' +
                '<div style="font-weight:600;font-size:0.92rem;">' + App.escapeHTML(item.name) + '</div>' +
                '<div style="font-size:0.8rem;color:var(--text-muted);">Qty: ' + item.qty + ' × ' + App.formatINR(item.price) + '</div>' +
              '</div>' +
            '</div>' +
            '<strong style="font-size:0.95rem;">' + App.formatINR(item.lineTotal) + '</strong>' +
          '</div>'
        );
      }).join('');
    }

    if (summaryTotalsEl) {
      summaryTotalsEl.innerHTML =
        '<div class="summary-row"><span>Subtotal</span><span>' + App.formatINR(totals.subtotal) + '</span></div>' +
        (totals.discount > 0
          ? '<div class="summary-row discount"><span>Discount (' + App.escapeHTML(totals.coupon.code) + ')</span><span>- ' + App.formatINR(totals.discount) + '</span></div>'
          : '') +
        '<div class="summary-row"><span>Delivery Charges</span><span>' + (totals.deliveryFee === 0 ? '<strong style="color:var(--color-veg);">FREE</strong>' : App.formatINR(totals.deliveryFee)) + '</span></div>' +
        '<div class="summary-row total"><span>Final Total</span><span>' + App.formatINR(totals.finalTotal) + '</span></div>';
    }

    const form = document.getElementById('checkout-form');
    if (!form) return;

    function syncCheckoutAuthBanner(user) {
      let banner = document.getElementById('checkout-auth-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'checkout-auth-banner';
        banner.className = 'checkout-auth-banner';
        const heading = form.querySelector('h2');
        if (heading && heading.nextSibling) {
          form.insertBefore(banner, heading.nextSibling);
        } else {
          form.prepend(banner);
        }
      }

      if (user) {
        const displayName = user.displayName || (user.email ? user.email.split('@')[0] : 'Customer');
        banner.innerHTML =
          '<span>Signed in as <strong>' + App.escapeHTML(displayName) + '</strong> (' + App.escapeHTML(user.email || '') + ')</span>' +
          '<button type="button" class="auth-text-link" data-open-auth>Account</button>';

        const nameInput = document.getElementById('checkout-name');
        const emailInput = document.getElementById('checkout-email');
        if (nameInput && !nameInput.value.trim() && user.displayName) {
          nameInput.value = user.displayName;
        }
        if (emailInput && !emailInput.value.trim() && user.email) {
          emailInput.value = user.email;
        }
      } else {
        banner.innerHTML =
          '<span>Have a SpiceCraft account? Sign in to prefill your details.</span>' +
          '<a href="login.html?redirect=checkout.html" class="btn btn-outline btn-sm">Sign In</a>';
      }
    }

    syncCheckoutAuthBanner(window.SpiceCraftAuth ? window.SpiceCraftAuth.getCurrentUser() : null);
    document.addEventListener('spicecraft:authChanged', function (e) {
      syncCheckoutAuthBanner(e.detail || null);
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      const fullName = document.getElementById('checkout-name').value.trim();
      const phone = document.getElementById('checkout-phone').value.trim().replace(/\s+/g, '');
      const email = document.getElementById('checkout-email').value.trim();
      const address = document.getElementById('checkout-address').value.trim();
      const city = document.getElementById('checkout-city').value.trim();
      const pincode = document.getElementById('checkout-pincode').value.trim();

      let valid = true;

      if (fullName.length < 2) {
        setError('checkout-name', 'Please enter your full name (at least 2 characters).');
        valid = false;
      } else {
        setError('checkout-name', '');
      }

      if (!/^[6-9]\d{9}$/.test(phone)) {
        setError('checkout-phone', 'Enter a valid 10-digit Indian mobile number starting with 6-9.');
        valid = false;
      } else {
        setError('checkout-phone', '');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('checkout-email', 'Please enter a valid email address.');
        valid = false;
      } else {
        setError('checkout-email', '');
      }

      if (address.length < 10) {
        setError('checkout-address', 'Please enter your complete house/flat no., street, and landmark.');
        valid = false;
      } else {
        setError('checkout-address', '');
      }

      if (city.length < 2) {
        setError('checkout-city', 'Please enter your city.');
        valid = false;
      } else {
        setError('checkout-city', '');
      }

      if (!/^\d{6}$/.test(pincode)) {
        setError('checkout-pincode', 'Enter a valid 6-digit Indian PIN code.');
        valid = false;
      } else {
        setError('checkout-pincode', '');
      }

      if (!valid) {
        App.showToast('Please correct the highlighted delivery details.', 'error');
        return;
      }

      const signedInUser = window.SpiceCraftAuth ? window.SpiceCraftAuth.getCurrentUser() : null;

      const orderData = {
        orderId: generateOrderId(),
        uid: signedInUser ? signedInUser.uid : null,
        createdAt: new Date().toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short'
        }),
        paymentMethod: 'Cash on Delivery (Demo)',
        customer: {
          fullName: fullName,
          phone: phone,
          email: email,
          address: address,
          city: city,
          pincode: pincode
        },
        items: totals.items,
        subtotal: totals.subtotal,
        discount: totals.discount,
        couponCode: totals.coupon ? totals.coupon.code : null,
        deliveryFee: totals.deliveryFee,
        finalTotal: totals.finalTotal
      };

      if (window.SpiceCraftActivity) {
        await Promise.race([
          window.SpiceCraftActivity.log('order_placed', 'Placed order ' + orderData.orderId, {
            orderId: orderData.orderId,
            items: orderData.items.length,
            total: '₹' + orderData.finalTotal
          }),
          new Promise(function (resolve) { setTimeout(resolve, 1000); })
        ]);
      }

      Store.saveLastOrder(orderData);
      Store.clearCart();
      window.location.href = 'order-success.html';
    });
  }

  function initOrderSuccessPage() {
    const container = document.getElementById('order-success-root');
    if (!container) return;

    const order = Store.getLastOrder();
    if (!order) {
      container.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-state-icon"><i data-lucide="package-x" width="32" height="32"></i></div>' +
          '<h2>No Recent Order Found</h2>' +
          '<p>Place an order from our menu to see your live order confirmation summary here.</p>' +
          '<a href="menu.html" class="btn btn-primary btn-lg">Explore Food Menu</a>' +
        '</div>';
      App.refreshIcons();
      return;
    }

    const itemsRows = order.items.map(function (item) {
      return (
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-block:10px;border-bottom:1px solid var(--border-light);">' +
          '<div style="display:flex;align-items:center;gap:12px;">' +
            '<img src="' + App.escapeHTML(item.image) + '" alt="' + App.escapeHTML(item.name) + '" style="width:52px;height:48px;border-radius:8px;object-fit:cover;">' +
            '<div>' +
              '<div style="font-weight:700;">' + App.escapeHTML(item.name) + '</div>' +
              '<div style="font-size:0.84rem;color:var(--text-muted);">Qty: ' + item.qty + ' × ' + App.formatINR(item.price) + '</div>' +
            '</div>' +
          '</div>' +
          '<strong>' + App.formatINR(item.lineTotal) + '</strong>' +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="success-card">' +
        '<div style="text-align:center;">' +
          '<div class="success-checkmark"><i data-lucide="check" width="36" height="36"></i></div>' +
          '<h1>Order Placed Successfully!</h1>' +
          '<p style="color:var(--text-secondary);margin-top:8px;">Thank you, <strong>' + App.escapeHTML(order.customer.fullName) + '</strong>. Your freshly cooked meal is being prepared.</p>' +
          '<div class="order-id-pill">Demo Order ID: ' + App.escapeHTML(order.orderId) + '</div>' +
        '</div>' +
        '<div class="order-meta-grid">' +
          '<div>' +
            '<h3 style="font-size:0.9rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">Delivery Details</h3>' +
            '<p style="font-weight:700;">' + App.escapeHTML(order.customer.fullName) + '</p>' +
            '<p style="font-size:0.92rem;color:var(--text-secondary);">' + App.escapeHTML(order.customer.address) + '</p>' +
            '<p style="font-size:0.92rem;color:var(--text-secondary);">' + App.escapeHTML(order.customer.city) + ' - ' + App.escapeHTML(order.customer.pincode) + '</p>' +
            '<p style="font-size:0.88rem;color:var(--text-muted);margin-top:4px;">Phone: ' + App.escapeHTML(order.customer.phone) + ' • ' + App.escapeHTML(order.customer.email) + '</p>' +
          '</div>' +
          '<div>' +
            '<h3 style="font-size:0.9rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">Order Information</h3>' +
            '<p style="font-size:0.92rem;"><strong>Placed On:</strong> ' + App.escapeHTML(order.createdAt) + '</p>' +
            '<p style="font-size:0.92rem;margin-top:4px;"><strong>Payment:</strong> ' + App.escapeHTML(order.paymentMethod) + '</p>' +
            '<p style="font-size:0.92rem;margin-top:4px;"><strong>Estimated Arrival:</strong> 25 - 35 mins</p>' +
          '</div>' +
        '</div>' +
        '<h3 style="font-size:1.1rem;margin-bottom:10px;">Ordered Items</h3>' +
        '<div>' + itemsRows + '</div>' +
        '<div class="summary-rows" style="margin-top:18px;">' +
          '<div class="summary-row"><span>Subtotal</span><span>' + App.formatINR(order.subtotal) + '</span></div>' +
          (order.discount > 0
            ? '<div class="summary-row discount"><span>Coupon Discount (' + App.escapeHTML(order.couponCode) + ')</span><span>- ' + App.formatINR(order.discount) + '</span></div>'
            : '') +
          '<div class="summary-row"><span>Delivery Charges</span><span>' + (order.deliveryFee === 0 ? 'FREE' : App.formatINR(order.deliveryFee)) + '</span></div>' +
          '<div class="summary-row total"><span>Total Amount</span><span>' + App.formatINR(order.finalTotal) + '</span></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-top:28px;">' +
          '<a href="index.html" class="btn btn-primary btn-lg"><i data-lucide="home" width="18" height="18"></i> Back to Home</a>' +
          '<a href="menu.html" class="btn btn-outline btn-lg">Order More Food</a>' +
        '</div>' +
      '</div>';

    App.refreshIcons();
  }

  document.addEventListener('DOMContentLoaded', function () {
    const page = document.body.getAttribute('data-page');
    if (page === 'checkout') initCheckoutPage();
    if (page === 'order-success') initOrderSuccessPage();
  });
})();
