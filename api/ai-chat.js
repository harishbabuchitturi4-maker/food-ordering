/**
 * SpiceCraft — Vercel Serverless AI Assistant Endpoint (/api/ai-chat)
 * Connects securely to Gemini (or configurable OpenAI-compatible provider),
 * loads authoritative menu/coupon data from js/data.js without duplication,
 * validates requests, enforces rate limits, and never trusts client-side totals.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const MAX_MESSAGE_LENGTH = 600;
const MAX_HISTORY_TURNS = 10;
const DELIVERY_FEE = 40;
const FREE_DELIVERY_THRESHOLD = 499;

const rateLimitStore = new Map();
let cachedCatalog = null;

/**
 * Loads authoritative CATEGORIES, MENU_ITEMS, and COUPONS directly from js/data.js.
 */
function getCatalog() {
  if (cachedCatalog) return cachedCatalog;
  const dataPath = path.join(process.cwd(), 'js', 'data.js');
  const source = fs.readFileSync(dataPath, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { timeout: 1000 });
  const data = sandbox.window.SpiceCraftData;
  if (!data || !Array.isArray(data.MENU_ITEMS) || !data.COUPONS) {
    throw new Error('Failed to load authoritative catalog from js/data.js');
  }
  cachedCatalog = {
    CATEGORIES: data.CATEGORIES || [],
    MENU_ITEMS: data.MENU_ITEMS,
    COUPONS: data.COUPONS
  };
  return cachedCatalog;
}

/**
 * Extracts Firebase Web API key from env or js/firebase-auth.js config for ID token lookup.
 */
function getFirebaseApiKey() {
  if (process.env.FIREBASE_WEB_API_KEY) {
    return process.env.FIREBASE_WEB_API_KEY.trim();
  }
  try {
    const authPath = path.join(process.cwd(), 'js', 'firebase-auth.js');
    const authSource = fs.readFileSync(authPath, 'utf8');
    const match = authSource.match(/apiKey:\s*["']([^"']+)["']/);
    return match ? match[1] : null;
  } catch (err) {
    return null;
  }
}

/**
 * Verifies a Firebase Auth ID token server-side so order access is strictly scoped to the token owner.
 */
async function verifyFirebaseIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string' || idToken.length > 4096) {
    return null;
  }
  const apiKey = getFirebaseApiKey();
  if (!apiKey) return null;

  try {
    const resp = await fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(apiKey),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: idToken })
      }
    );
    if (!resp.ok) return null;
    const data = await resp.json();
    const user = data && Array.isArray(data.users) ? data.users[0] : null;
    if (!user || !user.localId) return null;
    return {
      uid: user.localId,
      email: user.email || '',
      displayName: user.displayName || ''
    };
  } catch (err) {
    return null;
  }
}

/**
 * Sliding-window per-IP rate limiter.
 */
function checkRateLimit(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  const entry = rateLimitStore.get(key) || [];
  const recent = entry.filter(function (ts) {
    return now - ts < RATE_LIMIT_WINDOW_MS;
  });

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitStore.set(key, recent);
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec: retryAfterSec };
  }

  recent.push(now);
  rateLimitStore.set(key, recent);

  // Prevent unbounded memory growth across warm invocations
  if (rateLimitStore.size > 1000) {
    for (const [storedKey, timestamps] of rateLimitStore.entries()) {
      if (timestamps.every(function (ts) { return now - ts >= RATE_LIMIT_WINDOW_MS; })) {
        rateLimitStore.delete(storedKey);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Authoritative server-side cart and coupon calculation using js/data.js rules.
 */
function computeAuthoritativeCart(rawCart, rawCouponCode, catalog) {
  const itemMap = new Map();
  catalog.MENU_ITEMS.forEach(function (item) {
    itemMap.set(item.id, item);
  });

  const safeCart = Array.isArray(rawCart) ? rawCart.slice(0, 30) : [];
  const items = [];

  safeCart.forEach(function (entry) {
    if (!entry || typeof entry !== 'object') return;
    const id = Number(entry.id);
    const qty = Math.floor(Number(entry.qty));
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1) return;
    const product = itemMap.get(id);
    if (!product) return;
    const clampedQty = Math.min(20, qty);
    items.push({
      id: product.id,
      name: product.name,
      category: product.category,
      diet: product.diet,
      price: product.price,
      qty: clampedQty,
      lineTotal: product.price * clampedQty
    });
  });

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
      appliedCoupon: null
    };
  }

  let deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  let discount = 0;
  let appliedCoupon = null;

  const code = typeof rawCouponCode === 'string' ? rawCouponCode.trim().toUpperCase() : '';
  const coupon = code && catalog.COUPONS[code] ? catalog.COUPONS[code] : null;

  if (coupon && subtotal >= coupon.minOrder) {
    appliedCoupon = coupon.code;
    if (coupon.type === 'percent') {
      discount = Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount);
    } else if (coupon.type === 'flat') {
      discount = Math.min(coupon.value, subtotal);
    } else if (coupon.type === 'free_delivery') {
      deliveryFee = 0;
    }
  }

  return {
    items: items,
    subtotal: subtotal,
    discount: discount,
    deliveryFee: deliveryFee,
    finalTotal: Math.max(0, subtotal - discount + deliveryFee),
    freeDeliveryRemaining: Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal),
    appliedCoupon: appliedCoupon
  };
}

/**
 * Sanitizes a user's recent order summary only after Firebase ID token verification.
 */
function sanitizeVerifiedOrder(rawOrder, verifiedUser, catalog) {
  if (!verifiedUser || !rawOrder || typeof rawOrder !== 'object') return null;
  if (!rawOrder.uid || rawOrder.uid !== verifiedUser.uid) return null;

  const itemMap = new Map();
  catalog.MENU_ITEMS.forEach(function (item) {
    itemMap.set(item.id, item);
  });

  const safeItems = Array.isArray(rawOrder.items)
    ? rawOrder.items.slice(0, 30).map(function (entry) {
        const product = itemMap.get(Number(entry && entry.id));
        const qty = Math.max(1, Math.min(20, Math.floor(Number(entry && entry.qty) || 1)));
        if (!product) return null;
        return {
          name: product.name,
          qty: qty,
          price: product.price,
          lineTotal: product.price * qty
        };
      }).filter(Boolean)
    : [];

  return {
    orderId: typeof rawOrder.orderId === 'string' ? rawOrder.orderId.slice(0, 40) : 'Unknown',
    createdAt: typeof rawOrder.createdAt === 'string' ? rawOrder.createdAt.slice(0, 60) : 'Recent',
    paymentMethod: 'Cash on Delivery (Demo)',
    items: safeItems,
    couponCode: typeof rawOrder.couponCode === 'string' ? rawOrder.couponCode.slice(0, 20) : null,
    finalTotal: safeItems.reduce(function (s, x) { return s + x.lineTotal; }, 0)
  };
}

function buildSystemInstruction(catalog, cartSummary, verifiedUser, verifiedOrder) {
  const compactMenu = catalog.MENU_ITEMS.map(function (item) {
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      diet: item.diet,
      price: item.price,
      rating: item.rating,
      prepTime: item.prepTime,
      calories: item.calories,
      serving: item.serving,
      featured: item.featured,
      bestseller: item.bestseller,
      shortDesc: item.shortDesc,
      ingredients: item.ingredients
    };
  });

  return [
    'You are the SpiceCraft AI Food Ordering Assistant embedded inside the SpiceCraft food ordering website.',
    'Respond helpfully, concisely, and accurately in plain friendly English using Indian Rupee (₹) pricing.',
    '',
    'CRITICAL RULES:',
    '1. ONLY recommend dishes from the MENU_ITEMS JSON below. NEVER invent dishes, prices, categories, ingredients, or coupons.',
    '2. When recommending specific dishes (for cravings, search, ingredients, or budget combinations), put their exact numeric ids in `recommendedItemIds` (maximum 4 ids).',
    '3. For budget queries (e.g., "combo under ₹500"), calculate exact item price sums from MENU_ITEMS and confirm the sum is <= the budget.',
    '4. NEVER claim you already modified the cart or applied a coupon. If the user asks to add a dish, remove a dish from their cart, or apply a coupon, set `proposedAction` and ask them to confirm via the Confirm button shown in chat.',
    '5. If the user asks to clear/checkout/place order or access someone else\'s order, set `proposedAction.type` to "none" and guide them to cart.html or checkout.html.',
    '6. For order questions: ONLY share order info if VERIFIED_USER_ORDER is present below. NEVER invent live kitchen tracking statuses; explain that SpiceCraft checkout places a demo Cash on Delivery order (estimated arrival 25-35 mins) and confirmed receipts appear on order-success.html.',
    '7. Delivery policy: Delivery fee is ₹' + DELIVERY_FEE + ', FREE on orders ₹' + FREE_DELIVERY_THRESHOLD + '+ (or with coupon FREEDEL). Checkout supports demo Cash on Delivery across menu.html, cart.html, checkout.html, login.html, contact.html, and about.html.',
    '',
    'AUTHORITATIVE MENU_ITEMS:',
    JSON.stringify(compactMenu),
    '',
    'AUTHORITATIVE COUPONS:',
    JSON.stringify(catalog.COUPONS),
    '',
    'CURRENT AUTHORITATIVE CART SUMMARY:',
    JSON.stringify(cartSummary),
    '',
    'AUTH STATUS:',
    verifiedUser
      ? JSON.stringify({ signedIn: true, name: verifiedUser.displayName || verifiedUser.email || 'Customer' })
      : JSON.stringify({ signedIn: false }),
    '',
    'VERIFIED_USER_ORDER:',
    verifiedOrder ? JSON.stringify(verifiedOrder) : 'null (user not signed in or no recent order for this account)'
  ].join('\n');
}

function buildValidatedResponse(aiPayload, catalog) {
  const itemMap = new Map();
  catalog.MENU_ITEMS.forEach(function (item) {
    itemMap.set(item.id, item);
  });

  const reply =
    aiPayload && typeof aiPayload.reply === 'string' && aiPayload.reply.trim()
      ? aiPayload.reply.trim()
      : 'Here is what I found on the SpiceCraft menu for you.';

  const rawIds = aiPayload && Array.isArray(aiPayload.recommendedItemIds)
    ? aiPayload.recommendedItemIds
    : [];

  const seenIds = new Set();
  const recommendedItems = [];
  rawIds.forEach(function (rawId) {
    if (recommendedItems.length >= 4) return;
    const id = Number(rawId);
    if (!Number.isInteger(id) || seenIds.has(id)) return;
    const item = itemMap.get(id);
    if (!item) return;
    seenIds.add(id);
    recommendedItems.push({
      id: item.id,
      name: item.name,
      category: item.category,
      diet: item.diet,
      price: item.price,
      rating: item.rating,
      prepTime: item.prepTime,
      image: item.image,
      shortDesc: item.shortDesc
    });
  });

  const rawAction = aiPayload && aiPayload.proposedAction && typeof aiPayload.proposedAction === 'object'
    ? aiPayload.proposedAction
    : null;

  let proposedAction = null;
  if (rawAction && typeof rawAction.type === 'string') {
    if (rawAction.type === 'add_to_cart' || rawAction.type === 'remove_from_cart') {
      const targetItem = itemMap.get(Number(rawAction.itemId));
      if (targetItem) {
        const qty = Math.max(1, Math.min(10, Math.floor(Number(rawAction.qty) || 1)));
        proposedAction = {
          type: rawAction.type,
          itemId: targetItem.id,
          itemName: targetItem.name,
          qty: qty,
          label:
            rawAction.type === 'add_to_cart'
              ? 'Add ' + qty + ' × ' + targetItem.name + ' (₹' + targetItem.price + ') to your cart?'
              : 'Remove ' + targetItem.name + ' from your cart?'
        };
      }
    } else if (rawAction.type === 'apply_coupon' && typeof rawAction.couponCode === 'string') {
      const code = rawAction.couponCode.trim().toUpperCase();
      if (catalog.COUPONS[code]) {
        proposedAction = {
          type: 'apply_coupon',
          couponCode: code,
          label: 'Apply coupon ' + code + ' (' + catalog.COUPONS[code].description + ')?'
        };
      }
    }
  }

  return {
    reply: reply,
    recommendedItems: recommendedItems,
    proposedAction: proposedAction
  };
}

async function callGemini(systemInstruction, history, message) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';

  const contents = [];
  history.forEach(function (turn) {
    contents.push({
      role: turn.role === 'model' ? 'model' : 'user',
      parts: [{ text: turn.text }]
    });
  });
  contents.push({
    role: 'user',
    parts: [{ text: message }]
  });

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      reply: { type: 'STRING' },
      recommendedItemIds: {
        type: 'ARRAY',
        items: { type: 'INTEGER' }
      },
      proposedAction: {
        type: 'OBJECT',
        properties: {
          type: {
            type: 'STRING',
            enum: ['none', 'add_to_cart', 'remove_from_cart', 'apply_coupon']
          },
          itemId: { type: 'INTEGER' },
          qty: { type: 'INTEGER' },
          couponCode: { type: 'STRING' },
          label: { type: 'STRING' }
        },
        required: ['type']
      }
    },
    required: ['reply', 'recommendedItemIds', 'proposedAction']
  };

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }]
      },
      contents: contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 900,
        responseMimeType: 'application/json',
        responseSchema: responseSchema
      }
    })
  });

  const data = await resp.json();
  if (!resp.ok) {
    const errMsg = data && data.error && data.error.message ? data.error.message : 'Gemini API request failed';
    throw new Error(errMsg);
  }

  const rawText =
    data &&
    data.candidates &&
    data.candidates[0] &&
    data.candidates[0].content &&
    data.candidates[0].content.parts &&
    data.candidates[0].content.parts[0] &&
    data.candidates[0].content.parts[0].text;

  if (!rawText) {
    throw new Error('Empty response from Gemini API');
  }

  return JSON.parse(rawText);
}

async function callOpenAI(systemInstruction, history, message) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');

  const messages = [
    {
      role: 'system',
      content: systemInstruction +
        '\n\nReturn ONLY a JSON object with keys: "reply" (string), "recommendedItemIds" (array of integer item IDs), and "proposedAction" ({ "type": "none" | "add_to_cart" | "remove_from_cart" | "apply_coupon", "itemId"?: integer, "qty"?: integer, "couponCode"?: string, "label"?: string }).'
    }
  ];

  history.forEach(function (turn) {
    messages.push({
      role: turn.role === 'model' ? 'assistant' : 'user',
      content: turn.text
    });
  });
  messages.push({ role: 'user', content: message });

  const resp = await fetch(baseUrl + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey
    },
    body: JSON.stringify({
      model: model,
      temperature: 0.4,
      max_tokens: 900,
      response_format: { type: 'json_object' },
      messages: messages
    })
  });

  const data = await resp.json();
  if (!resp.ok) {
    const errMsg = data && data.error && data.error.message ? data.error.message : 'AI provider request failed';
    throw new Error(errMsg);
  }

  const rawText = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!rawText) {
    throw new Error('Empty response from AI provider');
  }

  return JSON.parse(rawText);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : (req.socket && req.socket.remoteAddress) || 'unknown';
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({
      error: 'Too many requests. Please wait ' + rate.retryAfterSec + ' seconds before sending another message.'
    });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (err) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
  }

  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Request body must be a JSON object.' });
    return;
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    res.status(400).json({ error: 'Message is too long (maximum ' + MAX_MESSAGE_LENGTH + ' characters).' });
    return;
  }

  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  if (!hasGemini && !hasOpenAI) {
    res.status(503).json({
      error: 'AI service is not configured yet. Add GEMINI_API_KEY (or OPENAI_API_KEY) to your Vercel Environment Variables.'
    });
    return;
  }

  const rawHistory = Array.isArray(body.history) ? body.history.slice(-MAX_HISTORY_TURNS) : [];
  const history = rawHistory
    .filter(function (turn) {
      return turn && (turn.role === 'user' || turn.role === 'model') && typeof turn.text === 'string' && turn.text.trim();
    })
    .map(function (turn) {
      return {
        role: turn.role,
        text: turn.text.trim().slice(0, 800)
      };
    });

  try {
    const catalog = getCatalog();
    const cartSummary = computeAuthoritativeCart(body.cart, body.couponCode, catalog);
    const verifiedUser = await verifyFirebaseIdToken(body.idToken);
    const verifiedOrder = sanitizeVerifiedOrder(body.lastOrder, verifiedUser, catalog);
    const systemInstruction = buildSystemInstruction(catalog, cartSummary, verifiedUser, verifiedOrder);

    const useOpenAI = (process.env.AI_PROVIDER === 'openai' && hasOpenAI) || (!hasGemini && hasOpenAI);
    const aiPayload = useOpenAI
      ? await callOpenAI(systemInstruction, history, message)
      : await callGemini(systemInstruction, history, message);

    const safeResult = buildValidatedResponse(aiPayload, catalog);
    res.status(200).json({
      reply: safeResult.reply,
      recommendedItems: safeResult.recommendedItems,
      proposedAction: safeResult.proposedAction,
      cartSummary: cartSummary
    });
  } catch (err) {
    console.error('SpiceCraft AI error:', err);
    res.status(502).json({
      error: 'Unable to reach the AI assistant right now. Please try again in a moment.'
    });
  }
};
