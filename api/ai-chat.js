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
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_ENV_NAMES = [
  'GEMINI_API_KEY',
  'GOOGLE_GENERATIVE_AI_API_KEY',
  'GOOGLE_GEMINI_API_KEY',
  'GOOGLE_API_KEY'
];

const rateLimitStore = new Map();
let cachedCatalog = null;

function cleanEnv(name, fallback) {
  const raw = process.env[name];
  if (typeof raw !== 'string') return fallback || '';
  let cleaned = raw.trim().replace(/^['"]|['"]$/g, '').trim();
  const prefix = name + '=';
  if (cleaned.startsWith(prefix)) {
    cleaned = cleaned.slice(prefix.length).trim().replace(/^['"]|['"]$/g, '').trim();
  }
  return cleaned || fallback || '';
}

function getGeminiApiKey() {
  for (let i = 0; i < GEMINI_ENV_NAMES.length; i++) {
    const val = cleanEnv(GEMINI_ENV_NAMES[i], '').replace(/^Bearer\s+/i, '').trim();
    if (val) return val;
  }
  return '';
}

function getPresentGeminiEnvNames() {
  return GEMINI_ENV_NAMES.filter(function (name) {
    return Boolean(cleanEnv(name, ''));
  });
}

function resolveProjectFile(segments) {
  const candidates = [
    path.join.apply(path, [__dirname, '..'].concat(segments)),
    path.join.apply(path, [process.cwd()].concat(segments))
  ];
  for (let i = 0; i < candidates.length; i++) {
    if (fs.existsSync(candidates[i])) {
      return candidates[i];
    }
  }
  throw new Error('Required project file not found in serverless bundle: ' + segments.join('/'));
}

/**
 * Loads authoritative CATEGORIES, MENU_ITEMS, and COUPONS directly from js/data.js.
 */
function getCatalog() {
  if (cachedCatalog) return cachedCatalog;
  const dataPath = resolveProjectFile(['js', 'data.js']);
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
  const envKey = cleanEnv('FIREBASE_WEB_API_KEY', '');
  if (envKey) return envKey;
  try {
    const authPath = resolveProjectFile(['js', 'firebase-auth.js']);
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

function parseJsonResponse(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

function normalizeGeminiContents(history, message) {
  const turns = [];
  history.forEach(function (turn) {
    const role = turn.role === 'model' ? 'model' : 'user';
    if (turns.length === 0 && role === 'model') return;
    if (turns.length > 0 && turns[turns.length - 1].role === role) {
      turns[turns.length - 1].parts[0].text += '\n' + turn.text;
    } else {
      turns.push({ role: role, parts: [{ text: turn.text }] });
    }
  });

  if (turns.length > 0 && turns[turns.length - 1].role === 'user') {
    turns[turns.length - 1].parts[0].text += '\n' + message;
  } else {
    turns.push({ role: 'user', parts: [{ text: message }] });
  }
  return turns;
}

async function requestGeminiModel(apiKey, model, systemInstruction, contents) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';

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

  const rawBody = await resp.text();
  let data = null;
  try {
    data = rawBody ? JSON.parse(rawBody) : null;
  } catch (parseErr) {
    data = null;
  }

  if (!resp.ok) {
    const errMsg = data && data.error && data.error.message
      ? data.error.message
      : ('Gemini API HTTP ' + resp.status);
    const error = new Error(errMsg);
    error.upstreamStatus = resp.status;
    throw error;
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

  return parseJsonResponse(rawText);
}

async function callGemini(systemInstruction, history, message) {
  const apiKey = getGeminiApiKey();
  const configuredModel = cleanEnv('GEMINI_MODEL', DEFAULT_GEMINI_MODEL);
  const contents = normalizeGeminiContents(history, message);

  try {
    return await requestGeminiModel(apiKey, configuredModel, systemInstruction, contents);
  } catch (err) {
    const altModel = configuredModel === DEFAULT_GEMINI_MODEL ? FALLBACK_GEMINI_MODEL : DEFAULT_GEMINI_MODEL;
    const isModelError = err && (
      err.upstreamStatus === 404 ||
      (err.upstreamStatus === 400 && /model/i.test(String(err.message || '')))
    );
    if (isModelError && altModel !== configuredModel) {
      console.warn('Gemini model "' + configuredModel + '" failed (' + err.upstreamStatus + '); retrying with "' + altModel + '".');
      return await requestGeminiModel(apiKey, altModel, systemInstruction, contents);
    }
    throw err;
  }
}

async function callOpenAI(systemInstruction, history, message) {
  const apiKey = cleanEnv('OPENAI_API_KEY', '');
  const model = cleanEnv('OPENAI_MODEL', 'gpt-4o-mini');
  const baseUrl = cleanEnv('OPENAI_BASE_URL', 'https://api.openai.com/v1').replace(/\/$/, '');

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

  const rawBody = await resp.text();
  let data = null;
  try {
    data = rawBody ? JSON.parse(rawBody) : null;
  } catch (parseErr) {
    data = null;
  }

  if (!resp.ok) {
    const errMsg = data && data.error && data.error.message ? data.error.message : ('AI provider HTTP ' + resp.status);
    const error = new Error(errMsg);
    error.upstreamStatus = resp.status;
    throw error;
  }

  const rawText = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!rawText) {
    throw new Error('Empty response from AI provider');
  }

  return parseJsonResponse(rawText);
}

function handleHealthCheck(res) {
  let catalogLoaded = false;
  let menuItemCount = 0;
  let catalogError = null;
  try {
    const catalog = getCatalog();
    catalogLoaded = true;
    menuItemCount = catalog.MENU_ITEMS.length;
  } catch (err) {
    catalogError = err && err.message ? err.message : 'Catalog load failed';
  }

  const hasGeminiKey = Boolean(getGeminiApiKey());
  const hasOpenAIKey = Boolean(cleanEnv('OPENAI_API_KEY', ''));

  res.status(200).json({
    ok: (hasGeminiKey || hasOpenAIKey) && catalogLoaded,
    endpoint: '/api/ai-chat',
    vercelEnv: process.env.VERCEL_ENV || 'local',
    hasGeminiKey: hasGeminiKey,
    presentGeminiEnvNames: getPresentGeminiEnvNames(),
    hasOpenAIKey: hasOpenAIKey,
    model: cleanEnv('GEMINI_MODEL', DEFAULT_GEMINI_MODEL),
    catalogLoaded: catalogLoaded,
    menuItemCount: menuItemCount,
    catalogError: catalogError,
    nodeVersion: process.version
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method === 'GET') {
    handleHealthCheck(res);
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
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

  const hasGemini = Boolean(getGeminiApiKey());
  const hasOpenAI = Boolean(cleanEnv('OPENAI_API_KEY', ''));
  if (!hasGemini && !hasOpenAI) {
    const envName = process.env.VERCEL_ENV || 'local';
    console.error('SpiceCraft AI misconfiguration: missing Gemini/OpenAI key in environment:', envName);
    res.status(503).json({
      error: 'AI service is not configured for "' + envName + '". In Vercel -> Settings -> Environment Variables, add GEMINI_API_KEY with Production & Preview checked, click Save, and trigger a fresh Redeploy.'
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

    const provider = cleanEnv('AI_PROVIDER', '').toLowerCase();
    const useOpenAI = (provider === 'openai' && hasOpenAI) || (!hasGemini && hasOpenAI);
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
    const status = err && err.upstreamStatus;
    const safeMsg = err && err.message ? String(err.message) : 'Unknown backend error';
    const redactedMsg = safeMsg.replace(/(?:AQ|AIza)[A-Za-z0-9._-]+/g, '[REDACTED_KEY]');
    console.error('SpiceCraft AI error:', {
      upstreamStatus: status || null,
      message: redactedMsg
    });

    if (status === 400 || status === 401 || status === 403) {
      res.status(502).json({
        error: 'Gemini API rejected the request (' + status + '): ' + redactedMsg +
          ' — Verify GEMINI_API_KEY in Vercel -> Settings -> Environment Variables and redeploy.'
      });
      return;
    }
    if (status === 429) {
      res.status(429).json({
        error: 'AI quota limit reached on Gemini API. Please wait a moment and try again.'
      });
      return;
    }

    res.status(502).json({
      error: 'AI backend error: ' + redactedMsg
    });
  }
};
