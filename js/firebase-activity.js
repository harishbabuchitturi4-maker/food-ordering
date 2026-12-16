/**
 * SpiceCraft — Cloud Firestore User Activity Logger & Search Viewer
 * Stores authenticated user activity in Firestore: users/{uid}/activity
 * and renders a searchable activity history panel.
 */

window.SpiceCraftActivity = (function () {
  let dbInstance = null;
  let cachedActivities = [];
  let isLoading = false;
  let lastError = '';
  let pageViewLogged = false;
  let lastLoggedSearch = '';

  const CATEGORY_GROUPS = {
    all: { label: 'All', types: null },
    search: { label: 'Searches', types: ['search'] },
    cart: { label: 'Cart & Wishlist', types: ['add_to_cart', 'remove_from_cart', 'wishlist_toggle', 'coupon_apply'] },
    order: { label: 'Orders', types: ['order_placed'] },
    auth: { label: 'Account', types: ['auth_signin', 'auth_signup', 'auth_signout'] },
    page: { label: 'Pages', types: ['page_view'] }
  };

  const TYPE_META = {
    auth_signup: { icon: 'sparkles', badge: 'Account', tone: 'auth' },
    auth_signin: { icon: 'user', badge: 'Sign In', tone: 'auth' },
    auth_signout: { icon: 'log-out', badge: 'Sign Out', tone: 'auth' },
    search: { icon: 'search', badge: 'Search', tone: 'search' },
    add_to_cart: { icon: 'shopping-bag', badge: 'Cart', tone: 'cart' },
    remove_from_cart: { icon: 'trash-2', badge: 'Cart', tone: 'cart' },
    wishlist_toggle: { icon: 'heart', badge: 'Wishlist', tone: 'cart' },
    coupon_apply: { icon: 'tag', badge: 'Coupon', tone: 'cart' },
    order_placed: { icon: 'check-circle-2', badge: 'Order', tone: 'order' },
    page_view: { icon: 'home', badge: 'Page View', tone: 'page' }
  };

  function getAppHelpers() {
    return window.SpiceCraftApp || {
      escapeHTML: function (s) { return String(s || ''); },
      refreshIcons: function () {},
      showToast: function () {}
    };
  }

  function getCurrentUser() {
    if (typeof window.firebase !== 'undefined' && typeof window.firebase.auth === 'function') {
      try {
        const authUser = window.firebase.auth().currentUser;
        if (authUser) return authUser;
      } catch (err) {
        // Ignore if app not yet initialized
      }
    }
    return window.SpiceCraftAuth ? window.SpiceCraftAuth.getCurrentUser() : null;
  }

  function getDb() {
    if (dbInstance) return dbInstance;
    if (typeof window.firebase === 'undefined' || typeof window.firebase.firestore !== 'function') {
      return null;
    }
    try {
      if (!window.firebase.apps || window.firebase.apps.length === 0) {
        return null;
      }
      dbInstance = window.firebase.firestore();
      return dbInstance;
    } catch (err) {
      console.error('Firestore initialization failed:', err);
      return null;
    }
  }

  function getCurrentPageName() {
    const file = window.location.pathname.split('/').pop();
    return file || 'index.html';
  }

  function formatFirestoreError(err) {
    if (!err) return 'Unable to load activity from Firestore.';
    if (err.code === 'permission-denied') {
      return 'Firestore permission denied. Allow authenticated read/write on users/{uid}/activity in your Firebase Firestore Rules.';
    }
    if (err.code === 'unavailable') {
      return 'Firestore is currently unreachable. Check your internet connection.';
    }
    return err.message || 'Unable to load activity from Firestore.';
  }

  function formatTimestamp(item) {
    let dateObj = null;
    if (item && item.createdAt && typeof item.createdAt.toDate === 'function') {
      dateObj = item.createdAt.toDate();
    } else if (item && item.clientTime) {
      const parsed = new Date(item.clientTime);
      if (!isNaN(parsed.getTime())) dateObj = parsed;
    }
    if (!dateObj) return 'Just now';
    return dateObj.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  }

  async function log(type, title, details) {
    const user = getCurrentUser();
    const db = getDb();
    if (!user || !db || !type || !title) return null;

    const cleanDetails = details && typeof details === 'object' ? details : {};
    const pageName = getCurrentPageName();
    const serverTimestamp = window.firebase.firestore.FieldValue.serverTimestamp();
    const clientTime = new Date().toISOString();

    const entry = {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || '',
      type: String(type),
      title: String(title),
      details: cleanDetails,
      page: pageName,
      createdAt: serverTimestamp,
      clientTime: clientTime
    };

    try {
      const userRef = db.collection('users').doc(user.uid);
      await userRef.set({
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || '',
        lastActiveAt: serverTimestamp,
        lastPage: pageName
      }, { merge: true });

      const docRef = await userRef.collection('activity').add(entry);

      cachedActivities.unshift(Object.assign({}, entry, { id: docRef.id, createdAt: null }));
      if (cachedActivities.length > 100) cachedActivities.length = 100;
      refreshMountedPanels();
      return docRef.id;
    } catch (err) {
      console.warn('Firestore activity write skipped:', err && err.code ? err.code : err);
      return null;
    }
  }

  async function fetchActivities(forceRefresh) {
    const user = getCurrentUser();
    const db = getDb();

    if (!user) {
      cachedActivities = [];
      lastError = '';
      return [];
    }
    if (!db) {
      lastError = 'Firestore SDK is not loaded yet.';
      return [];
    }
    if (isLoading && !forceRefresh) return cachedActivities;

    isLoading = true;
    lastError = '';
    refreshMountedPanels();

    try {
      const snapshot = await db
        .collection('users')
        .doc(user.uid)
        .collection('activity')
        .orderBy('createdAt', 'desc')
        .limit(100)
        .get();

      const fetched = snapshot.docs.map(function (doc) {
        return Object.assign({ id: doc.id }, doc.data());
      });
      const fetchedIds = {};
      fetched.forEach(function (entry) { fetchedIds[entry.id] = true; });
      const pendingLocal = cachedActivities.filter(function (entry) {
        return entry && entry.createdAt === null && entry.id && !fetchedIds[entry.id];
      });
      cachedActivities = pendingLocal.concat(fetched);
      return cachedActivities;
    } catch (err) {
      lastError = formatFirestoreError(err);
      return cachedActivities;
    } finally {
      isLoading = false;
      refreshMountedPanels();
    }
  }

  function buildSearchHaystack(item) {
    const parts = [
      item.title || '',
      item.type || '',
      item.page || '',
      item.email || ''
    ];
    if (item.details && typeof item.details === 'object') {
      Object.keys(item.details).forEach(function (k) {
        parts.push(k + ' ' + String(item.details[k]));
      });
    }
    return parts.join(' ').toLowerCase();
  }

  function formatDetailTags(details, escapeHTML) {
    if (!details || typeof details !== 'object') return '';
    const keys = Object.keys(details).filter(function (k) {
      return details[k] !== undefined && details[k] !== null && details[k] !== '';
    });
    if (keys.length === 0) return '';
    return (
      '<div class="activity-tags">' +
        keys.slice(0, 4).map(function (key) {
          return '<span class="activity-tag">' + escapeHTML(key) + ': ' + escapeHTML(String(details[key])) + '</span>';
        }).join('') +
      '</div>'
    );
  }

  function renderPanelListOnly(containerEl) {
    if (!containerEl) return;
    const { escapeHTML, refreshIcons } = getAppHelpers();
    const listWrap = containerEl.querySelector('[data-activity-list-wrap]');
    const countEl = containerEl.querySelector('[data-activity-count]');
    const refreshBtn = containerEl.querySelector('[data-activity-refresh]');
    if (!listWrap) return;

    const searchState = containerEl.getAttribute('data-activity-query') || '';
    const groupState = containerEl.getAttribute('data-activity-group') || 'all';
    const q = searchState.trim().toLowerCase();
    const activeGroup = CATEGORY_GROUPS[groupState] || CATEGORY_GROUPS.all;

    const filtered = cachedActivities.filter(function (item) {
      const matchesGroup = !activeGroup.types || activeGroup.types.indexOf(item.type) !== -1;
      const matchesQuery = !q || buildSearchHaystack(item).indexOf(q) !== -1;
      return matchesGroup && matchesQuery;
    });

    if (countEl) {
      countEl.textContent = 'Showing ' + filtered.length + ' of ' + cachedActivities.length + ' events';
    }
    if (refreshBtn) {
      refreshBtn.textContent = isLoading ? 'Refreshing...' : 'Refresh';
      refreshBtn.disabled = isLoading;
    }

    containerEl.querySelectorAll('[data-activity-filter]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-activity-filter') === groupState);
    });

    if (isLoading && cachedActivities.length === 0) {
      listWrap.innerHTML = '<div class="activity-loading">Loading activity from Firestore...</div>';
    } else if (lastError) {
      listWrap.innerHTML = '<div class="auth-alert error">' + escapeHTML(lastError) + '</div>';
    } else if (filtered.length === 0) {
      listWrap.innerHTML =
        '<div class="activity-empty">' +
          '<i data-lucide="search" width="22" height="22"></i>' +
          '<div>' +
            '<strong>' + (cachedActivities.length === 0 ? 'No activity recorded yet' : 'No matching activity found') + '</strong>' +
            '<p>' + (cachedActivities.length === 0 ? 'Browse the menu, search for dishes, or add items to cart to see live Firestore logs here.' : 'Try a different search keyword or switch the activity filter.') + '</p>' +
          '</div>' +
        '</div>';
    } else {
      listWrap.innerHTML =
        '<div class="activity-list">' +
          filtered.map(function (item) {
            const meta = TYPE_META[item.type] || { icon: 'sparkles', badge: 'Activity', tone: 'page' };
            return (
              '<div class="activity-item">' +
                '<div class="activity-item-icon tone-' + meta.tone + '">' +
                  '<i data-lucide="' + meta.icon + '" width="16" height="16"></i>' +
                '</div>' +
                '<div class="activity-item-body">' +
                  '<div class="activity-item-top">' +
                    '<span class="activity-item-title">' + escapeHTML(item.title || 'Activity') + '</span>' +
                    '<span class="activity-type-badge tone-' + meta.tone + '">' + escapeHTML(meta.badge) + '</span>' +
                  '</div>' +
                  formatDetailTags(item.details, escapeHTML) +
                  '<div class="activity-item-meta">' +
                    '<span>' + escapeHTML(formatTimestamp(item)) + '</span>' +
                    (item.page ? '<span>• ' + escapeHTML(item.page) + '</span>' : '') +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>';
    }

    refreshIcons();
  }

  function renderPanelInto(containerEl) {
    if (!containerEl) return;
    const { escapeHTML, refreshIcons } = getAppHelpers();
    const user = getCurrentUser();

    if (!user) {
      containerEl.removeAttribute('data-activity-mounted');
      containerEl.innerHTML =
        '<div class="activity-empty">' +
          '<i data-lucide="user" width="24" height="24"></i>' +
          '<div>' +
            '<strong>Sign in to view your Firestore activity</strong>' +
            '<p>Searches, cart updates, wishlist saves, and orders are synced to Cloud Firestore when you are signed in.</p>' +
          '</div>' +
        '</div>';
      refreshIcons();
      return;
    }

    if (containerEl.getAttribute('data-activity-mounted') === 'true') {
      renderPanelListOnly(containerEl);
      return;
    }

    const searchState = containerEl.getAttribute('data-activity-query') || '';
    const groupState = containerEl.getAttribute('data-activity-group') || 'all';

    const filterPillsHTML = Object.keys(CATEGORY_GROUPS).map(function (key) {
      return (
        '<button type="button" class="activity-filter-pill ' + (groupState === key ? 'active' : '') + '" data-activity-filter="' + key + '">' +
          escapeHTML(CATEGORY_GROUPS[key].label) +
        '</button>'
      );
    }).join('');

    containerEl.setAttribute('data-activity-mounted', 'true');
    containerEl.innerHTML =
      '<div class="activity-panel-header">' +
        '<div>' +
          '<h3>User Activity (Firestore)</h3>' +
          '<span class="activity-count" data-activity-count></span>' +
        '</div>' +
        '<button type="button" class="btn btn-outline btn-sm" data-activity-refresh>Refresh</button>' +
      '</div>' +
      '<div class="activity-search-row">' +
        '<div class="activity-search-wrap">' +
          '<i data-lucide="search" width="16" height="16"></i>' +
          '<input type="search" class="form-control activity-search-input" data-activity-search placeholder="Search activity (dish, query, order ID, page...)" value="' + escapeHTML(searchState) + '">' +
        '</div>' +
      '</div>' +
      '<div class="activity-filter-pills">' + filterPillsHTML + '</div>' +
      '<div data-activity-list-wrap></div>';

    bindPanelEvents(containerEl);
    renderPanelListOnly(containerEl);
  }

  function bindPanelEvents(containerEl) {
    const searchInput = containerEl.querySelector('[data-activity-search]');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        containerEl.setAttribute('data-activity-query', searchInput.value);
        renderPanelListOnly(containerEl);
      });
    }

    containerEl.querySelectorAll('[data-activity-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        containerEl.setAttribute('data-activity-group', btn.getAttribute('data-activity-filter'));
        renderPanelListOnly(containerEl);
      });
    });

    const refreshBtn = containerEl.querySelector('[data-activity-refresh]');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        fetchActivities(true);
      });
    }
  }

  function getMountedPanelContainers() {
    const list = [];
    const pageContainer = document.getElementById('activity-page-panel');
    if (pageContainer) list.push(pageContainer);
    const modalContainer = document.getElementById('activity-modal-panel');
    if (modalContainer) list.push(modalContainer);
    return list;
  }

  function refreshMountedPanels() {
    getMountedPanelContainers().forEach(function (el) {
      renderPanelInto(el);
    });
  }

  function mountPanel(containerEl) {
    if (!containerEl) return;
    renderPanelInto(containerEl);
    if (getCurrentUser() && cachedActivities.length === 0 && !isLoading) {
      fetchActivities(false);
    }
  }

  function logSearchDebounced(query) {
    const clean = String(query || '').trim();
    if (clean.length < 2 || clean === lastLoggedSearch) return;
    lastLoggedSearch = clean;
    log('search', 'Searched menu for "' + clean + '"', { query: clean });
  }

  function init() {
    document.addEventListener('spicecraft:authChanged', function (e) {
      const user = e.detail || null;
      if (user) {
        if (!pageViewLogged) {
          pageViewLogged = true;
          const pageAttr = document.body ? document.body.getAttribute('data-page') : '';
          let title = 'Visited ' + (pageAttr || getCurrentPageName()) + ' page';
          const details = { page: getCurrentPageName() };
          if (pageAttr === 'details' && window.SpiceCraftData) {
            const params = new URLSearchParams(window.location.search);
            const dish = window.SpiceCraftData.getItemById(Number(params.get('id')));
            if (dish) {
              title = 'Viewed dish: ' + dish.name;
              details.dish = dish.name;
            }
          }
          log('page_view', title, details);
        }
        fetchActivities(true);
      } else {
        cachedActivities = [];
        lastError = '';
        pageViewLogged = false;
        refreshMountedPanels();
      }
    });

    const pageContainer = document.getElementById('activity-page-panel');
    if (pageContainer) {
      mountPanel(pageContainer);
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    log: log,
    logSearch: logSearchDebounced,
    fetchActivities: fetchActivities,
    mountPanel: mountPanel
  };
})();
