/**
 * SpiceCraft — Firebase Email/Password Authentication Controller
 * Powers both the dedicated login.html page and the Account/Auth modal across all pages.
 */

window.SpiceCraftAuth = (function () {
  const firebaseConfig = {
    apiKey: "AIzaSyDOySfxQszpuzlGWOz9eM4dn8xV9CbL318",
    authDomain: "food-ordering-website-66b81.firebaseapp.com",
    projectId: "food-ordering-website-66b81",
    storageBucket: "food-ordering-website-66b81.firebasestorage.app",
    messagingSenderId: "349851075345",
    appId: "1:349851075345:web:8f249ae8eef3af41b902b0",
    measurementId: "G-JJEYL5ZZTK"
  };

  let authInstance = null;
  let currentUser = null;
  let activeMode = 'signin'; // 'signin' | 'signup' | 'reset'

  const FIREBASE_ERROR_MAP = {
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in instead.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password must be at least 6 characters long.',
    'auth/user-not-found': 'No account found with this email address.',
    'auth/wrong-password': 'Incorrect password. Please try again or reset it.',
    'auth/invalid-credential': 'Invalid email or password. Please check and try again.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'Network error. Please check your internet connection.',
    'auth/operation-not-allowed': 'Email/Password sign-in is not enabled in Firebase Console yet.',
    'auth/unauthorized-domain': 'This domain is not authorized in Firebase Authentication settings.'
  };

  function getAppHelpers() {
    return window.SpiceCraftApp || {
      showToast: function () {},
      escapeHTML: function (s) { return String(s || ''); },
      refreshIcons: function () {}
    };
  }

  function isLoginPage() {
    return document.body && document.body.getAttribute('data-page') === 'login';
  }

  function getSafeRedirectUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get('redirect');
      if (!raw) return null;
      // Allow only simple same-folder relative .html paths
      if (/^[a-zA-Z0-9_-]+(\.html)?(\?[a-zA-Z0-9_=&-]+)?$/.test(raw)) {
        return raw;
      }
      return null;
    } catch (err) {
      return null;
    }
  }

  function formatAuthError(err) {
    if (!err) return 'Authentication failed. Please try again.';
    if (err.code && FIREBASE_ERROR_MAP[err.code]) {
      return FIREBASE_ERROR_MAP[err.code];
    }
    return err.message || 'Authentication failed. Please try again.';
  }

  function initFirebase() {
    if (authInstance) return authInstance;
    if (typeof window.firebase === 'undefined' || typeof window.firebase.auth !== 'function') {
      return null;
    }
    try {
      if (!window.firebase.apps || window.firebase.apps.length === 0) {
        window.firebase.initializeApp(firebaseConfig);
      }
      authInstance = window.firebase.auth();
      authInstance.onAuthStateChanged(function (user) {
        currentUser = user || null;
        updateAuthUI();
        prefillKnownForms();
        document.dispatchEvent(new CustomEvent('spicecraft:authChanged', { detail: currentUser }));
      });
      return authInstance;
    } catch (err) {
      console.error('Firebase initialization failed:', err);
      return null;
    }
  }

  function getDisplayLabel(user) {
    if (!user) return 'Sign In';
    if (user.displayName && user.displayName.trim()) {
      return user.displayName.trim().split(/\s+/)[0];
    }
    if (user.email) {
      return user.email.split('@')[0];
    }
    return 'Account';
  }

  function getInitial(user) {
    const label = getDisplayLabel(user);
    return label ? label.charAt(0).toUpperCase() : 'U';
  }

  function ensureHeaderAuthButton() {
    const navActions = document.querySelector('.nav-actions');
    if (navActions && !document.getElementById('header-auth-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'header-auth-btn';
      btn.className = 'auth-nav-btn';
      btn.setAttribute('aria-label', 'Sign in or manage account');

      const toggle = document.getElementById('mobile-menu-toggle');
      if (toggle && toggle.parentNode === navActions) {
        navActions.insertBefore(btn, toggle);
      } else {
        navActions.appendChild(btn);
      }
    }

    const mobileNav = document.querySelector('.mobile-nav-list');
    if (mobileNav && !document.getElementById('mobile-auth-link')) {
      const mobileLink = document.createElement('a');
      mobileLink.href = 'login.html';
      mobileLink.id = 'mobile-auth-link';
      mobileLink.className = 'mobile-nav-link';
      if (isLoginPage()) mobileLink.classList.add('active');
      mobileNav.appendChild(mobileLink);
    }
  }

  function updateAuthUI() {
    const { escapeHTML, refreshIcons } = getAppHelpers();
    ensureHeaderAuthButton();

    const headerBtn = document.getElementById('header-auth-btn');
    if (headerBtn) {
      if (currentUser) {
        const label = getDisplayLabel(currentUser);
        const initial = getInitial(currentUser);
        headerBtn.classList.add('signed-in');
        headerBtn.setAttribute('data-open-auth', '');
        headerBtn.removeAttribute('data-nav-login');
        headerBtn.innerHTML =
          '<span class="auth-avatar">' + escapeHTML(initial) + '</span>' +
          '<span class="auth-nav-label">' + escapeHTML(label) + '</span>';
        headerBtn.setAttribute('aria-label', 'Account: ' + label);
      } else {
        headerBtn.classList.remove('signed-in');
        headerBtn.removeAttribute('data-open-auth');
        headerBtn.setAttribute('data-nav-login', '');
        headerBtn.innerHTML =
          '<i data-lucide="user" width="17" height="17"></i>' +
          '<span class="auth-nav-label">Sign In</span>';
        headerBtn.setAttribute('aria-label', 'Sign in or create account');
      }
    }

    const mobileLink = document.getElementById('mobile-auth-link');
    if (mobileLink) {
      if (currentUser) {
        mobileLink.href = 'login.html';
        mobileLink.innerHTML =
          '<span>Account (' + escapeHTML(getDisplayLabel(currentUser)) + ')</span>' +
          '<i data-lucide="chevron-right" width="16" height="16"></i>';
      } else {
        mobileLink.href = 'login.html';
        mobileLink.innerHTML =
          '<span>Sign In / Register</span>' +
          '<i data-lucide="chevron-right" width="16" height="16"></i>';
      }
    }

    const pageRoot = document.getElementById('auth-page-root');
    if (pageRoot) {
      renderAuthView(pageRoot, document.getElementById('auth-page-title'), true);
    }

    const modal = document.getElementById('auth-modal-backdrop');
    if (modal && modal.classList.contains('open')) {
      renderAuthView(
        document.getElementById('auth-modal-body'),
        document.getElementById('auth-modal-title'),
        false
      );
    }

    refreshIcons();
  }

  function prefillKnownForms() {
    if (!currentUser) return;
    const pairs = [
      { nameId: 'checkout-name', emailId: 'checkout-email' },
      { nameId: 'contact-name', emailId: 'contact-email' }
    ];
    pairs.forEach(function (pair) {
      const nameInput = document.getElementById(pair.nameId);
      const emailInput = document.getElementById(pair.emailId);
      if (nameInput && !nameInput.value.trim() && currentUser.displayName) {
        nameInput.value = currentUser.displayName;
      }
      if (emailInput && !emailInput.value.trim() && currentUser.email) {
        emailInput.value = currentUser.email;
      }
    });
  }

  function ensureAuthModalExists() {
    if (document.getElementById('auth-modal-backdrop')) return;
    const modal = document.createElement('div');
    modal.id = 'auth-modal-backdrop';
    modal.className = 'modal-backdrop';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
      '<div class="modal-dialog auth-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">' +
        '<div class="modal-header">' +
          '<h3 id="auth-modal-title">Sign In to SpiceCraft</h3>' +
          '<button type="button" class="icon-btn" id="auth-modal-close" aria-label="Close account dialog">' +
            '<i data-lucide="x" width="18" height="18"></i>' +
          '</button>' +
        '</div>' +
        '<div class="modal-body" id="auth-modal-body"></div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeAuthModal();
    });
    document.getElementById('auth-modal-close').addEventListener('click', closeAuthModal);
  }

  function openAuthModal(mode) {
    if (mode === 'signin' || mode === 'signup' || mode === 'reset') {
      activeMode = mode;
    }

    if (isLoginPage()) {
      const pageRoot = document.getElementById('auth-page-root');
      if (pageRoot) {
        renderAuthView(pageRoot, document.getElementById('auth-page-title'), true);
        const firstInput = pageRoot.querySelector('input');
        if (firstInput) firstInput.focus();
      }
      return;
    }

    const drawer = document.getElementById('mobile-drawer');
    const drawerBackdrop = document.getElementById('mobile-drawer-backdrop');
    if (drawer && drawer.classList.contains('open')) {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      if (drawerBackdrop) drawerBackdrop.classList.remove('open');
    }

    ensureAuthModalExists();
    renderAuthView(
      document.getElementById('auth-modal-body'),
      document.getElementById('auth-modal-title'),
      false
    );

    const modal = document.getElementById('auth-modal-backdrop');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const firstInput = modal.querySelector('input');
    if (firstInput) {
      setTimeout(function () { firstInput.focus(); }, 60);
    }
  }

  function closeAuthModal() {
    const modal = document.getElementById('auth-modal-backdrop');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function setAlertMessage(container, message, type) {
    const box = container ? container.querySelector('#auth-alert-box') : null;
    if (!box) return;
    if (!message) {
      box.style.display = 'none';
      box.textContent = '';
      box.className = 'auth-alert';
      return;
    }
    box.className = 'auth-alert ' + (type || 'error');
    box.textContent = message;
    box.style.display = 'block';
  }

  function setFieldError(container, id, message) {
    if (!container) return;
    const input = container.querySelector('#' + id);
    const errEl = container.querySelector('#' + id + '-error');
    if (input) input.classList.toggle('invalid', Boolean(message));
    if (errEl) errEl.textContent = message || '';
  }

  function renderAuthView(containerEl, titleEl, isFullPage) {
    const { escapeHTML, refreshIcons } = getAppHelpers();
    if (!containerEl) return;

    if (currentUser) {
      const displayName = currentUser.displayName || getDisplayLabel(currentUser);
      const email = currentUser.email || '';
      const initial = getInitial(currentUser);
      const redirectUrl = isFullPage ? getSafeRedirectUrl() : null;

      if (titleEl) titleEl.textContent = 'Your Account';
      containerEl.innerHTML =
        '<div class="auth-profile-card">' +
          '<div class="auth-profile-header">' +
            '<div class="auth-profile-avatar">' + escapeHTML(initial) + '</div>' +
            '<div>' +
              '<div class="auth-profile-name">' + escapeHTML(displayName) + '</div>' +
              '<div class="auth-profile-email">' + escapeHTML(email) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="auth-profile-meta">' +
            '<span><i data-lucide="shield-check" width="15" height="15"></i> Secured with Firebase Authentication</span>' +
          '</div>' +
        '</div>' +
        '<div id="auth-alert-box" class="auth-alert" style="display:none;"></div>' +
        (!isFullPage ? '<div id="activity-modal-panel" class="activity-modal-panel"></div>' : '') +
        '<div class="auth-profile-actions">' +
          (redirectUrl
            ? '<a href="' + escapeHTML(redirectUrl) + '" class="btn btn-primary btn-block" style="grid-column: 1 / -1;">Continue</a>'
            : '<a href="menu.html" class="btn btn-outline btn-block">Browse Menu</a><a href="cart.html" class="btn btn-primary btn-block">View Cart</a>') +
        '</div>' +
        '<button type="button" class="btn btn-ghost btn-block auth-signout-btn" id="auth-signout-btn">' +
          '<i data-lucide="log-out" width="16" height="16"></i> Sign Out' +
        '</button>';

      if (!isFullPage && window.SpiceCraftActivity) {
        window.SpiceCraftActivity.mountPanel(containerEl.querySelector('#activity-modal-panel'));
      }

      const signOutBtn = containerEl.querySelector('#auth-signout-btn');
      if (signOutBtn) {
        signOutBtn.addEventListener('click', function () { handleSignOut(containerEl); });
      }
      refreshIcons();
      return;
    }

    if (activeMode === 'reset') {
      if (titleEl) titleEl.textContent = 'Reset Password';
      containerEl.innerHTML =
        '<p class="auth-subtitle">Enter your registered email address and we will send you a password reset link.</p>' +
        '<div id="auth-alert-box" class="auth-alert" style="display:none;"></div>' +
        '<form id="auth-form" novalidate>' +
          '<div class="form-group">' +
            '<label class="form-label" for="auth-email">Email Address <span>*</span></label>' +
            '<input type="email" id="auth-email" class="form-control" placeholder="you@example.com" autocomplete="email" required>' +
            '<div class="field-error" id="auth-email-error"></div>' +
          '</div>' +
          '<button type="submit" class="btn btn-primary btn-lg btn-block" id="auth-submit-btn" style="margin-top:16px;">Send Reset Link</button>' +
          '<div class="auth-form-footer">' +
            '<button type="button" class="auth-text-link" data-auth-mode="signin">Back to Sign In</button>' +
          '</div>' +
        '</form>';
      bindFormEvents(containerEl, titleEl, isFullPage);
      refreshIcons();
      return;
    }

    const isSignup = activeMode === 'signup';
    if (titleEl) titleEl.textContent = isSignup ? 'Create Your Account' : 'Sign In to SpiceCraft';

    containerEl.innerHTML =
      '<div class="auth-tabs" role="tablist">' +
        '<button type="button" class="auth-tab ' + (!isSignup ? 'active' : '') + '" data-auth-mode="signin" role="tab" aria-selected="' + (!isSignup) + '">Sign In</button>' +
        '<button type="button" class="auth-tab ' + (isSignup ? 'active' : '') + '" data-auth-mode="signup" role="tab" aria-selected="' + isSignup + '">Create Account</button>' +
      '</div>' +
      '<div id="auth-alert-box" class="auth-alert" style="display:none;"></div>' +
      '<form id="auth-form" novalidate>' +
        (isSignup
          ? '<div class="form-group" style="margin-bottom:14px;">' +
              '<label class="form-label" for="auth-name">Full Name <span>*</span></label>' +
              '<input type="text" id="auth-name" class="form-control" placeholder="e.g., Aarav Sharma" autocomplete="name" required>' +
              '<div class="field-error" id="auth-name-error"></div>' +
            '</div>'
          : '') +
        '<div class="form-group" style="margin-bottom:14px;">' +
          '<label class="form-label" for="auth-email">Email Address <span>*</span></label>' +
          '<input type="email" id="auth-email" class="form-control" placeholder="you@example.com" autocomplete="email" required>' +
          '<div class="field-error" id="auth-email-error"></div>' +
        '</div>' +
        '<div class="form-group" style="margin-bottom:14px;">' +
          '<label class="form-label" for="auth-password">Password <span>*</span></label>' +
          '<div class="password-input-wrap">' +
            '<input type="password" id="auth-password" class="form-control" placeholder="' + (isSignup ? 'At least 6 characters' : 'Enter your password') + '" autocomplete="' + (isSignup ? 'new-password' : 'current-password') + '" required>' +
            '<button type="button" class="password-toggle-btn" data-toggle-password="auth-password" aria-label="Show password">' +
              '<i data-lucide="eye" width="17" height="17"></i>' +
            '</button>' +
          '</div>' +
          '<div class="field-error" id="auth-password-error"></div>' +
        '</div>' +
        (isSignup
          ? '<div class="form-group" style="margin-bottom:14px;">' +
              '<label class="form-label" for="auth-confirm-password">Confirm Password <span>*</span></label>' +
              '<div class="password-input-wrap">' +
                '<input type="password" id="auth-confirm-password" class="form-control" placeholder="Re-enter your password" autocomplete="new-password" required>' +
                '<button type="button" class="password-toggle-btn" data-toggle-password="auth-confirm-password" aria-label="Show password">' +
                  '<i data-lucide="eye" width="17" height="17"></i>' +
                '</button>' +
              '</div>' +
              '<div class="field-error" id="auth-confirm-password-error"></div>' +
            '</div>'
          : '') +
        '<button type="submit" class="btn btn-primary btn-lg btn-block" id="auth-submit-btn">' +
          (isSignup ? 'Create Account' : 'Sign In') +
        '</button>' +
        (!isSignup
          ? '<div class="auth-form-footer">' +
              '<button type="button" class="auth-text-link" data-auth-mode="reset">Forgot password?</button>' +
              (!isFullPage ? ' <span style="color:var(--text-muted);margin-inline:6px;">•</span> <a href="login.html" class="auth-text-link">Open Login Page</a>' : '') +
            '</div>'
          : (!isFullPage
              ? '<div class="auth-form-footer"><a href="login.html?mode=signup" class="auth-text-link">Open Full Sign Up Page</a></div>'
              : '')) +
      '</form>';

    bindFormEvents(containerEl, titleEl, isFullPage);
    refreshIcons();
  }

  function bindFormEvents(containerEl, titleEl, isFullPage) {
    containerEl.querySelectorAll('[data-auth-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeMode = btn.getAttribute('data-auth-mode');
        renderAuthView(containerEl, titleEl, isFullPage);
      });
    });

    containerEl.querySelectorAll('[data-toggle-password]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetId = btn.getAttribute('data-toggle-password');
        const input = containerEl.querySelector('#' + targetId);
        if (!input) return;
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
        btn.innerHTML = '<i data-lucide="' + (showing ? 'eye' : 'eye-off') + '" width="17" height="17"></i>';
        getAppHelpers().refreshIcons();
      });
    });

    const form = containerEl.querySelector('#auth-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        handleFormSubmit(e, containerEl, isFullPage);
      });
    }
  }

  async function handleFormSubmit(e, containerEl, isFullPage) {
    e.preventDefault();
    const { showToast } = getAppHelpers();
    const auth = initFirebase();

    if (!auth) {
      setAlertMessage(containerEl, 'Firebase SDK could not load. Please check your internet connection and reload the page.', 'error');
      return;
    }

    const emailEl = containerEl.querySelector('#auth-email');
    const email = emailEl ? emailEl.value.trim() : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    setAlertMessage(containerEl, '');
    let valid = true;

    if (!emailRegex.test(email)) {
      setFieldError(containerEl, 'auth-email', 'Please enter a valid email address.');
      valid = false;
    } else {
      setFieldError(containerEl, 'auth-email', '');
    }

    if (activeMode === 'reset') {
      if (!valid) return;
      const submitBtn = containerEl.querySelector('#auth-submit-btn');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
      try {
        await auth.sendPasswordResetEmail(email);
        setAlertMessage(containerEl, 'Password reset email sent to ' + email + '. Check your inbox or spam folder.', 'success');
        showToast('Password reset link sent!', 'success');
      } catch (err) {
        setAlertMessage(containerEl, formatAuthError(err), 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
      return;
    }

    const passwordEl = containerEl.querySelector('#auth-password');
    const password = passwordEl ? passwordEl.value : '';

    if (password.length < 6) {
      setFieldError(containerEl, 'auth-password', 'Password must be at least 6 characters.');
      valid = false;
    } else {
      setFieldError(containerEl, 'auth-password', '');
    }

    let fullName = '';
    if (activeMode === 'signup') {
      const nameEl = containerEl.querySelector('#auth-name');
      const confirmEl = containerEl.querySelector('#auth-confirm-password');
      fullName = nameEl ? nameEl.value.trim() : '';
      const confirmPassword = confirmEl ? confirmEl.value : '';

      if (fullName.length < 2) {
        setFieldError(containerEl, 'auth-name', 'Please enter your full name (at least 2 characters).');
        valid = false;
      } else {
        setFieldError(containerEl, 'auth-name', '');
      }

      if (confirmPassword !== password) {
        setFieldError(containerEl, 'auth-confirm-password', 'Passwords do not match.');
        valid = false;
      } else {
        setFieldError(containerEl, 'auth-confirm-password', '');
      }
    }

    if (!valid) return;

    const submitBtn = containerEl.querySelector('#auth-submit-btn');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = activeMode === 'signup' ? 'Creating Account...' : 'Signing In...';

    try {
      if (activeMode === 'signup') {
        const credential = await auth.createUserWithEmailAndPassword(email, password);
        if (credential && credential.user && fullName) {
          await credential.user.updateProfile({ displayName: fullName });
          currentUser = auth.currentUser;
          updateAuthUI();
        }
        if (window.SpiceCraftActivity) {
          window.SpiceCraftActivity.log('auth_signup', 'Created SpiceCraft account', {
            name: fullName || '',
            email: email
          });
        }
        showToast('Welcome to SpiceCraft, ' + (fullName || email) + '!', 'success');
      } else {
        const credential = await auth.signInWithEmailAndPassword(email, password);
        const userLabel = getDisplayLabel(credential && credential.user);
        if (window.SpiceCraftActivity) {
          window.SpiceCraftActivity.log('auth_signin', 'Signed in to SpiceCraft', {
            email: email
          });
        }
        showToast('Signed in as ' + userLabel + '!', 'success');
      }

      if (isFullPage) {
        const redirectUrl = getSafeRedirectUrl();
        if (redirectUrl) {
          window.location.href = redirectUrl;
          return;
        }
      } else {
        closeAuthModal();
      }
    } catch (err) {
      setAlertMessage(containerEl, formatAuthError(err), 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  }

  async function handleSignOut(containerEl) {
    const { showToast } = getAppHelpers();
    const auth = initFirebase();
    if (!auth) return;
    try {
      if (window.SpiceCraftActivity && auth.currentUser) {
        await Promise.race([
          window.SpiceCraftActivity.log('auth_signout', 'Signed out of SpiceCraft', {
            email: auth.currentUser.email || ''
          }),
          new Promise(function (resolve) { setTimeout(resolve, 600); })
        ]);
      }
      await auth.signOut();
      showToast('You have been signed out.', 'info');
      if (!isLoginPage()) {
        closeAuthModal();
      }
    } catch (err) {
      setAlertMessage(containerEl, formatAuthError(err), 'error');
    }
  }

  function initLoginPage() {
    const pageRoot = document.getElementById('auth-page-root');
    if (!pageRoot) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const requestedMode = params.get('mode');
      if (requestedMode === 'signup' || requestedMode === 'reset' || requestedMode === 'signin') {
        activeMode = requestedMode;
      }
    } catch (err) {
      // Ignore malformed query string
    }
    renderAuthView(pageRoot, document.getElementById('auth-page-title'), true);
  }

  function init() {
    ensureHeaderAuthButton();
    if (isLoginPage()) {
      initLoginPage();
    }
    updateAuthUI();
    initFirebase();

    document.addEventListener('click', function (e) {
      const navLoginTrigger = e.target.closest('[data-nav-login]');
      if (navLoginTrigger) {
        if (isLoginPage()) {
          openAuthModal('signin');
        } else {
          window.location.href = 'login.html';
        }
        return;
      }

      const modalTrigger = e.target.closest('[data-open-auth]');
      if (modalTrigger) {
        const requestedMode = modalTrigger.getAttribute('data-auth-mode');
        openAuthModal(requestedMode);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    openModal: openAuthModal,
    closeModal: closeAuthModal,
    getCurrentUser: function () { return currentUser; },
    signOut: handleSignOut
  };
})();
