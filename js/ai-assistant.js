/**
 * SpiceCraft — AI Food Ordering Assistant Frontend Controller
 * Connects to /api/ai-chat, reuses SpiceCraftData, SpiceCraftStore,
 * SpiceCraftAuth, SpiceCraftActivity, and SpiceCraftApp without duplicating state.
 */

window.SpiceCraftAI = (function () {
  const API_ENDPOINT = '/api/ai-chat';
  const STORAGE_PREFIX = 'spicecraft_ai_session_v1_';
  const WELCOME_TEXT = 'Hi! Welcome to SpiceCraft. How can I help you today?';

  const SUGGESTED_QUESTIONS = [
    'Show spicy chicken items under ₹250',
    'Best veg combo under ₹500',
    'What coupons are available?',
    'Explain my cart total'
  ];

  let isOpen = false;
  let isSending = false;
  let messages = [];

  function getHelpers() {
    return window.SpiceCraftApp || {
      showToast: function () {},
      formatINR: function (n) { return '₹' + Number(n || 0); },
      escapeHTML: function (s) { return String(s || ''); },
      refreshIcons: function () {},
      updateAllCardButtons: function () {}
    };
  }

  function getSessionStorageKey() {
    const user = window.SpiceCraftAuth ? window.SpiceCraftAuth.getCurrentUser() : null;
    const scope = user && user.uid ? user.uid : 'guest';
    return STORAGE_PREFIX + scope;
  }

  function createWelcomeMessage() {
    return {
      id: 'welcome',
      role: 'bot',
      text: WELCOME_TEXT,
      recommendedItems: [],
      proposedAction: null
    };
  }

  function loadSession() {
    try {
      const raw = sessionStorage.getItem(getSessionStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          messages = parsed;
          return;
        }
      }
    } catch (err) {
      // Ignore storage read errors
    }
    messages = [createWelcomeMessage()];
  }

  function saveSession() {
    try {
      sessionStorage.setItem(getSessionStorageKey(), JSON.stringify(messages.slice(-24)));
    } catch (err) {
      // Ignore storage quota errors
    }
  }

  function buildLauncherAndWindow() {
    if (document.getElementById('sc-ai-launcher')) return;
    document.body.classList.add('has-sc-ai');

    const launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.id = 'sc-ai-launcher';
    launcher.className = 'sc-ai-launcher';
    launcher.setAttribute('aria-label', 'Open SpiceCraft AI Food Assistant');
    launcher.innerHTML =
      '<span class="sc-ai-launcher-icon"><i data-lucide="bot" width="18" height="18"></i></span>' +
      '<span>AI Assistant</span>';

    const win = document.createElement('section');
    win.id = 'sc-ai-window';
    win.className = 'sc-ai-window';
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', 'SpiceCraft AI Food Assistant');
    win.setAttribute('aria-hidden', 'true');
    win.innerHTML =
      '<header class="sc-ai-header">' +
        '<div class="sc-ai-brand">' +
          '<div class="sc-ai-avatar"><i data-lucide="sparkles" width="18" height="18"></i></div>' +
          '<div>' +
            '<div class="sc-ai-title">SpiceCraft AI</div>' +
            '<div class="sc-ai-status"><span class="sc-ai-status-dot"></span><span>Smart Food Concierge</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="sc-ai-header-actions">' +
          '<button type="button" class="sc-ai-header-btn" id="sc-ai-clear" title="Clear chat" aria-label="Clear chat">' +
            '<i data-lucide="rotate-ccw" width="15" height="15"></i>' +
          '</button>' +
          '<button type="button" class="sc-ai-header-btn" id="sc-ai-close" title="Close assistant" aria-label="Close assistant">' +
            '<i data-lucide="x" width="16" height="16"></i>' +
          '</button>' +
        '</div>' +
      '</header>' +
      '<div class="sc-ai-messages" id="sc-ai-messages" aria-live="polite"></div>' +
      '<div class="sc-ai-suggestions" id="sc-ai-suggestions"></div>' +
      '<form class="sc-ai-input-bar" id="sc-ai-form">' +
        '<label for="sc-ai-input" class="sr-only">Ask SpiceCraft AI</label>' +
        '<input type="text" id="sc-ai-input" class="sc-ai-input" maxlength="600" placeholder="Ask about dishes, budget combos, coupons..." autocomplete="off">' +
        '<button type="submit" class="sc-ai-send-btn" id="sc-ai-send" aria-label="Send message">' +
          '<i data-lucide="send" width="16" height="16"></i>' +
        '</button>' +
      '</form>';

    document.body.appendChild(launcher);
    document.body.appendChild(win);

    launcher.addEventListener('click', function () { setOpen(true); });
    document.getElementById('sc-ai-close').addEventListener('click', function () { setOpen(false); });
    document.getElementById('sc-ai-clear').addEventListener('click', clearChat);
    document.getElementById('sc-ai-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const input = document.getElementById('sc-ai-input');
      sendMessage(input.value);
    });

    renderSuggestions();
    renderMessages();
    getHelpers().refreshIcons();
  }

  function setOpen(open) {
    isOpen = Boolean(open);
    const launcher = document.getElementById('sc-ai-launcher');
    const win = document.getElementById('sc-ai-window');
    if (!launcher || !win) return;

    launcher.classList.toggle('open', isOpen);
    win.classList.toggle('open', isOpen);
    win.setAttribute('aria-hidden', isOpen ? 'false' : 'true');

    if (isOpen) {
      scrollToBottom();
      const input = document.getElementById('sc-ai-input');
      if (input) setTimeout(function () { input.focus(); }, 80);
    }
  }

  function clearChat() {
    messages = [createWelcomeMessage()];
    saveSession();
    renderMessages();
    renderSuggestions();
    getHelpers().showToast('Chat cleared', 'info');
  }

  function renderSuggestions() {
    const wrap = document.getElementById('sc-ai-suggestions');
    if (!wrap) return;
    const { escapeHTML } = getHelpers();

    wrap.innerHTML = SUGGESTED_QUESTIONS.map(function (q) {
      return '<button type="button" class="sc-ai-chip" data-sc-ai-prompt="' + escapeHTML(q) + '">' + escapeHTML(q) + '</button>';
    }).join('');

    wrap.querySelectorAll('[data-sc-ai-prompt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isSending) return;
        sendMessage(btn.getAttribute('data-sc-ai-prompt'));
      });
    });
  }

  function hydrateCardItem(item) {
    const Data = window.SpiceCraftData;
    const localItem = Data && typeof Data.getItemById === 'function' ? Data.getItemById(item.id) : null;
    return localItem || item;
  }

  function renderRecommendationCardsHTML(items) {
    if (!Array.isArray(items) || items.length === 0) return '';
    const { escapeHTML, formatINR } = getHelpers();

    return (
      '<div class="sc-ai-cards">' +
        items.map(function (rawItem) {
          const item = hydrateCardItem(rawItem);
          const dietClass = item.diet === 'veg' ? 'veg' : 'non-veg';
          return (
            '<article class="sc-ai-card">' +
              '<img class="sc-ai-card-img" src="' + escapeHTML(item.image) + '" alt="' + escapeHTML(item.name) + '" loading="lazy">' +
              '<div class="sc-ai-card-body">' +
                '<div class="sc-ai-card-meta">' +
                  '<span class="sc-ai-card-cat"><span class="sc-ai-diet-dot ' + dietClass + '"></span>' + escapeHTML(item.category) + '</span>' +
                  '<span class="sc-ai-card-price">' + formatINR(item.price) + '</span>' +
                '</div>' +
                '<a href="food-details.html?id=' + Number(item.id) + '" class="sc-ai-card-title">' + escapeHTML(item.name) + '</a>' +
                '<p class="sc-ai-card-desc">' + escapeHTML(item.shortDesc || '') + '</p>' +
                '<div class="sc-ai-card-actions">' +
                  '<span style="font-size:0.74rem;color:var(--text-muted);">★ ' + escapeHTML(String(item.rating || '4.7')) + ' • ' + escapeHTML(item.prepTime || '25 mins') + '</span>' +
                  '<button type="button" class="btn btn-primary sc-ai-card-add" data-sc-ai-add="' + Number(item.id) + '">Add to Cart</button>' +
                '</div>' +
              '</div>' +
            '</article>'
          );
        }).join('') +
      '</div>'
    );
  }

  function renderActionConfirmHTML(msg) {
    const action = msg.proposedAction;
    if (!action || !action.type || action.type === 'none') return '';
    const { escapeHTML } = getHelpers();

    if (msg.actionStatus === 'confirmed') {
      return '<div class="sc-ai-confirm-card"><span class="sc-ai-confirm-status">Confirmed: ' + escapeHTML(msg.actionResultText || 'Done') + '</span></div>';
    }
    if (msg.actionStatus === 'cancelled') {
      return '<div class="sc-ai-confirm-card"><span class="sc-ai-confirm-status">Cancelled — no changes made.</span></div>';
    }

    return (
      '<div class="sc-ai-confirm-card">' +
        '<div class="sc-ai-confirm-label">' + escapeHTML(action.label || 'Confirm this cart update?') + '</div>' +
        '<div class="sc-ai-confirm-btns">' +
          '<button type="button" class="btn btn-primary btn-sm" data-sc-ai-confirm="' + escapeHTML(msg.id) + '">Confirm</button>' +
          '<button type="button" class="btn btn-outline btn-sm" data-sc-ai-cancel="' + escapeHTML(msg.id) + '">Cancel</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderMessages() {
    const container = document.getElementById('sc-ai-messages');
    if (!container) return;
    const { escapeHTML } = getHelpers();

    let html = messages.map(function (msg) {
      const roleClass = msg.role === 'user' ? 'user' : (msg.isError ? 'bot error' : 'bot');
      return (
        '<div class="sc-ai-msg ' + roleClass + '">' +
          '<div class="sc-ai-bubble">' + escapeHTML(msg.text) + '</div>' +
          renderRecommendationCardsHTML(msg.recommendedItems) +
          renderActionConfirmHTML(msg) +
        '</div>'
      );
    }).join('');

    if (isSending) {
      html +=
        '<div class="sc-ai-msg bot">' +
          '<div class="sc-ai-bubble sc-ai-typing" aria-label="AI is typing"><span></span><span></span><span></span></div>' +
        '</div>';
    }

    container.innerHTML = html;
    bindMessageActions(container);
    getHelpers().refreshIcons();
    scrollToBottom();
  }

  function notifyCartChanged() {
    const { updateAllCardButtons } = getHelpers();
    if (typeof updateAllCardButtons === 'function') {
      updateAllCardButtons();
    }
    document.dispatchEvent(new CustomEvent('spicecraft:cartRefreshRequested'));
  }

  function bindMessageActions(container) {
    container.querySelectorAll('[data-sc-ai-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = Number(btn.getAttribute('data-sc-ai-add'));
        const Store = window.SpiceCraftStore;
        const added = Store ? Store.addItem(id, 1) : null;
        if (added) {
          getHelpers().showToast(added.name + ' added to cart!', 'success');
          notifyCartChanged();
          if (window.SpiceCraftActivity) {
            window.SpiceCraftActivity.log('add_to_cart', 'Added ' + added.name + ' via AI Assistant', {
              dish: added.name,
              qty: 1,
              price: '₹' + added.price
            });
          }
        }
      });
    });

    container.querySelectorAll('[data-sc-ai-confirm]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        executeConfirmedAction(btn.getAttribute('data-sc-ai-confirm'));
      });
    });

    container.querySelectorAll('[data-sc-ai-cancel]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const msgId = btn.getAttribute('data-sc-ai-cancel');
        const msg = messages.find(function (m) { return m.id === msgId; });
        if (msg) {
          msg.actionStatus = 'cancelled';
          saveSession();
          renderMessages();
        }
      });
    });
  }

  function executeConfirmedAction(msgId) {
    const msg = messages.find(function (m) { return m.id === msgId; });
    if (!msg || !msg.proposedAction || msg.actionStatus) return;

    const Store = window.SpiceCraftStore;
    const { showToast } = getHelpers();
    const action = msg.proposedAction;

    if (!Store) return;

    if (action.type === 'add_to_cart') {
      const qty = Math.max(1, Math.min(10, Number(action.qty) || 1));
      const added = Store.addItem(action.itemId, qty);
      if (added) {
        msg.actionStatus = 'confirmed';
        msg.actionResultText = 'Added ' + qty + ' × ' + added.name + ' to cart.';
        showToast(added.name + ' added to cart!', 'success');
        if (window.SpiceCraftActivity) {
          window.SpiceCraftActivity.log('add_to_cart', 'Added ' + added.name + ' via AI Assistant', {
            dish: added.name,
            qty: qty,
            price: '₹' + added.price
          });
        }
      }
    } else if (action.type === 'remove_from_cart') {
      const Data = window.SpiceCraftData;
      const item = Data ? Data.getItemById(action.itemId) : null;
      Store.removeItem(action.itemId);
      msg.actionStatus = 'confirmed';
      msg.actionResultText = 'Removed ' + (item ? item.name : 'item') + ' from cart.';
      showToast('Item removed from cart', 'info');
      if (window.SpiceCraftActivity && item) {
        window.SpiceCraftActivity.log('remove_from_cart', 'Removed ' + item.name + ' via AI Assistant', {
          dish: item.name
        });
      }
    } else if (action.type === 'apply_coupon') {
      const res = Store.applyCoupon(action.couponCode);
      msg.actionStatus = 'confirmed';
      msg.actionResultText = res.message;
      showToast(res.message, res.valid ? 'success' : 'error');
      if (res.valid && window.SpiceCraftActivity) {
        window.SpiceCraftActivity.log('coupon_apply', 'Applied coupon ' + action.couponCode + ' via AI Assistant', {
          code: action.couponCode
        });
      }
    }

    notifyCartChanged();
    saveSession();
    renderMessages();
  }

  function scrollToBottom() {
    const container = document.getElementById('sc-ai-messages');
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }

  async function getAuthContextPayload() {
    const user = window.SpiceCraftAuth ? window.SpiceCraftAuth.getCurrentUser() : null;
    if (!user || typeof user.getIdToken !== 'function') {
      return { idToken: null, lastOrder: null };
    }

    let idToken = null;
    try {
      idToken = await user.getIdToken();
    } catch (err) {
      idToken = null;
    }

    let lastOrder = null;
    if (window.SpiceCraftStore && typeof window.SpiceCraftStore.getLastOrder === 'function') {
      const rawOrder = window.SpiceCraftStore.getLastOrder();
      if (rawOrder && rawOrder.uid && rawOrder.uid === user.uid) {
        lastOrder = {
          orderId: rawOrder.orderId,
          uid: rawOrder.uid,
          createdAt: rawOrder.createdAt,
          couponCode: rawOrder.couponCode || null,
          items: Array.isArray(rawOrder.items)
            ? rawOrder.items.map(function (entry) { return { id: entry.id, qty: entry.qty }; })
            : []
        };
      }
    }

    return { idToken: idToken, lastOrder: lastOrder };
  }

  async function sendMessage(rawText) {
    const text = String(rawText || '').trim();
    if (!text || isSending) return;

    const input = document.getElementById('sc-ai-input');
    const sendBtn = document.getElementById('sc-ai-send');
    if (input) input.value = '';

    const historyToSend = messages
      .filter(function (m) { return !m.isError && m.id !== 'welcome'; })
      .slice(-10)
      .map(function (m) {
        return {
          role: m.role === 'user' ? 'user' : 'model',
          text: m.text
        };
      });

    messages.push({
      id: 'u-' + Date.now(),
      role: 'user',
      text: text,
      recommendedItems: [],
      proposedAction: null
    });

    isSending = true;
    if (sendBtn) sendBtn.disabled = true;
    saveSession();
    renderMessages();

    try {
      const Store = window.SpiceCraftStore;
      const cart = Store ? Store.getCart() : [];
      const couponCode = Store ? Store.getAppliedCouponCode() : null;
      const authCtx = await getAuthContextPayload();

      const resp = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyToSend,
          cart: cart,
          couponCode: couponCode,
          idToken: authCtx.idToken,
          lastOrder: authCtx.lastOrder
        })
      });

      const contentType = resp.headers.get('content-type') || '';
      const data = contentType.indexOf('application/json') !== -1 ? await resp.json() : null;

      if (!resp.ok) {
        if (resp.status === 404) {
          const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
          throw new Error(
            isLocal
              ? 'The AI backend (/api/ai-chat) requires running with `vercel dev` or the local SpiceCraft dev server.'
              : 'The AI backend (/api/ai-chat) returned 404. Ensure api/ai-chat.js and vercel.json are pushed to GitHub and redeployed on Vercel.'
          );
        }
        throw new Error((data && data.error) || ('AI request failed (HTTP ' + resp.status + ').'));
      }

      messages.push({
        id: 'b-' + Date.now(),
        role: 'bot',
        text: (data && data.reply) || 'Here are my suggestions.',
        recommendedItems: Array.isArray(data && data.recommendedItems) ? data.recommendedItems : [],
        proposedAction: data && data.proposedAction ? data.proposedAction : null
      });
    } catch (err) {
      messages.push({
        id: 'e-' + Date.now(),
        role: 'bot',
        isError: true,
        text: err && err.message ? err.message : 'Something went wrong reaching the AI assistant.',
        recommendedItems: [],
        proposedAction: null
      });
    } finally {
      isSending = false;
      if (sendBtn) sendBtn.disabled = false;
      saveSession();
      renderMessages();
    }
  }

  function init() {
    loadSession();
    buildLauncherAndWindow();

    document.addEventListener('spicecraft:authChanged', function () {
      loadSession();
      renderMessages();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) {
        setOpen(false);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    open: function () { setOpen(true); },
    close: function () { setOpen(false); },
    clear: clearChat
  };
})();
