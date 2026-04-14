import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import axios from 'axios';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import bcrypt from 'bcryptjs';
import { connectDB, isDBConnected } from './db.js';
import User from './models/User.js';
import Order from './models/Order.js';
import ProductCache from './models/ProductCache.js';
import { generateToken, optionalAuth, requireAuth, requireAdmin } from './middleware/auth.js';
import { initMailer, sendOrderConfirmation } from './mailer.js';

// ─── Config ───────────────────────────────────────────────────────────────────
const RAPIDAPI_KEY        = process.env.RAPIDAPI_KEY || 'YOUR_RAPIDAPI_KEY_HERE';
const RAZORPAY_KEY_ID     = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';
const GOOGLE_CLIENT_ID    = process.env.GOOGLE_CLIENT_ID || '';
const JWT_SECRET          = process.env.JWT_SECRET || 'smartshop-dev-secret-change-in-production';

const razorpay = new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_KEY_SECRET,
});
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);
const app          = express();

// ─── Razorpay Webhook (MUST be before json parser) ──────────────────────────
app.post('/api/webhooks/razorpay',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    let event;

    if (RAZORPAY_WEBHOOK_SECRET) {
      try {
        const signature = req.headers['x-razorpay-signature'];
        const expectedSignature = crypto.createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
                                        .update(req.body.toString())
                                        .digest('hex');

        if (signature !== expectedSignature) {
          console.error('[WEBHOOK] Signature mismatch');
          return res.status(400).send('Webhook Signature Mismatch');
        }
      } catch (err) {
        console.error('[WEBHOOK] Verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
      }
    }

    try {
      event = JSON.parse(req.body.toString());
    } catch {
      return res.status(400).send('Invalid JSON body');
    }

    // Handle events
    switch (event.event) {
      case 'payment.captured': {
        const payment = event.payload.payment.entity;
        const orderId = payment.notes.orderId;
        console.log(`[WEBHOOK] ✅ Payment captured: ${payment.id} — ₹${(payment.amount / 100).toFixed(0)}`);

        try {
          if (isDBConnected() && orderId) {
            const order = await Order.findOne({ orderId: orderId });
            if (order) {
              order.status = 'paid';
              order.paidAt = new Date();
              order.stripeChargeId = payment.id; // Using same field name for DB backwards compatibility
              order.fulfillmentStatus = 'processing';
              order.fulfillmentNotes = `Payment confirmed via Razorpay. Ready for dropship fulfillment.\nPayment ID: ${payment.id}`;
              await order.save();
              console.log(`[WEBHOOK] Order ${order.orderId} marked as paid`);
              
              // Trigger automated email!
              sendOrderConfirmation(order.orderId, order.total, order.guestEmail, order.shippingName);
            }
          }
        } catch (err) {
          console.error('[WEBHOOK] Order update failed:', err.message);
        }
        break;
      }
      case 'payment.failed': {
        const payment = event.payload.payment.entity;
        console.log(`[WEBHOOK] ❌ Payment failed: ${payment.id}`);
        break;
      }
      default:
        console.log(`[WEBHOOK] Unhandled event: ${event.event}`);
    }

    res.json({ received: true });
  }
);

// ─── Standard Middleware ──────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── In-Memory Fallback Cache (when MongoDB is not available) ─────────────────
const _memCache = new Map();
const _memProductStore = new Map();
const CACHE_TTL = 15 * 60 * 1000;

const getCache = async (key) => {
  if (isDBConnected()) {
    try {
      const entry = await ProductCache.findOne({ cacheKey: key, expiresAt: { $gt: new Date() } });
      return entry ? entry.data : null;
    } catch { return null; }
  }
  // Fallback
  const item = _memCache.get(key);
  if (!item) return null;
  if (Date.now() - item.ts > CACHE_TTL) { _memCache.delete(key); return null; }
  return item.data;
};

const setCache = async (key, data) => {
  if (isDBConnected()) {
    try {
      await ProductCache.findOneAndUpdate(
        { cacheKey: key },
        { data, expiresAt: new Date(Date.now() + CACHE_TTL) },
        { upsert: true }
      );
    } catch {}
  }
  _memCache.set(key, { data, ts: Date.now() });
  return data;
};

// ─── Product ID Store ─────────────────────────────────────────────────────────
const productStore = _memProductStore;

// ─── Major Categories ─────────────────────────────────────────────────────────
const MAJOR_CATEGORIES = [
  { name: 'Electronics',    slug: 'electronics',  query: 'electronics mobile laptop best deals india 2024' },
  { name: 'Fashion',        slug: 'fashion',       query: 'fashion clothing shirts dresses india trending' },
  { name: 'Home & Kitchen', slug: 'home-kitchen',  query: 'home kitchen appliances cookware india' },
  { name: 'Beauty',         slug: 'beauty',        query: 'beauty skincare makeup products india' },
  { name: 'Sports',         slug: 'sports',        query: 'sports fitness gym equipment india' },
  { name: 'Books',          slug: 'books',         query: 'bestseller books india 2024' },
  { name: 'Toys & Games',   slug: 'toys',          query: 'toys games kids india' },
  { name: 'Watches',        slug: 'watches',       query: 'watches smartwatch best price india' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const parsePrice = (raw) => {
  if (!raw) return null;
  const num = parseFloat(String(raw).replace(/[^0-9.]/g, ''));
  return isNaN(num) ? null : num;
};

const roundINR = (n) => {
  if (!n || n <= 0) return 0;
  if (n < 500)    return Math.max(Math.floor(n / 10) * 10 + 9, 49);
  if (n < 1000)   return Math.floor(n / 50) * 50 + 49;
  if (n < 10000)  return Math.floor(n / 100) * 100 + 99;
  if (n < 100000) return Math.floor(n / 1000) * 1000 + 999;
  return Math.floor(n / 10000) * 10000 + 9999;
};

const mapProduct = (item, idx) => {
  const rawPrice = parsePrice(item.product_minimum_offer_price)
    || parsePrice(item.typical_price_range?.[0])
    || parsePrice(item.offer?.price)
    || 0;

  const inrPrice = rawPrice > 0 && rawPrice < 50
    ? roundINR(rawPrice * 83)
    : roundINR(rawPrice);

  const basePrice = inrPrice || roundINR(Math.random() * 4000 + 200);
  
  // Dynamic business margin logic based on base price
  const marginMultiplier = basePrice < 500 ? 1.35 : (basePrice < 1500 ? 1.25 : 1.15);
  const p1 = roundINR(Math.round(basePrice * marginMultiplier)); // Our listed price is marked up for profit

  const p2 = roundINR(Math.round(p1 * 1.07));
  const p3 = roundINR(Math.round(p1 * 1.13));
  const mrp = roundINR(Math.round(p1 * 1.35));

  const platforms = [
    { seller: 'Flipkart', price: p1, affiliateId: `FLK-${idx}` },
    { seller: 'Amazon',   price: p2, affiliateId: `AMZ-${idx}` },
    { seller: 'Meesho',   price: p3, affiliateId: `MSH-${idx}` },
  ].sort((a, b) => a.price - b.price);

  const rating = parseFloat(item.product_rating) || (3.5 + Math.random() * 1.4);

  const id = item.product_id || `sp-${idx}-${Date.now()}`;
  const product = {
    id,
    name:          item.product_title || 'Product',
    brand:         item.product_brand || item.product_title?.split(' ')[0] || 'Brand',
    image:         item.product_photos?.[0] || item.product_thumbnail || '',
    images:        item.product_photos || [],
    discount:      Math.floor(((mrp - platforms[0].price) / mrp) * 100),
    tags:          rating >= 4.2 ? ['best_price', 'fast_delivery'] : ['verified'],
    rating:        parseFloat(rating.toFixed(1)),
    reviewCount:   parseInt(item.product_num_reviews) || Math.floor(Math.random() * 3000 + 100),
    price:         platforms[0].price,
    originalPrice: mrp,
    confidence:    Math.floor(Math.random() * 10 + 90),
    delivery:      'Free delivery in 2-4 days',
    affiliateUrl:  item.product_page_url ? (item.product_page_url.includes('?') ? item.product_page_url + '&tag=lalit17-21' : item.product_page_url + '?tag=lalit17-21') : null,
    allPrices:     platforms,
    description:   item.product_description || `${item.product_title} — Best price guaranteed.`,
    features:      [],
    category:      item.product_category || 'General',
    store:         item.product_offers_page_url || null,
  };

  productStore.set(id, product);
  return product;
};

// ─── Core Search Function ─────────────────────────────────────────────────────
const searchRapidAPI = async (query, limit = 12, sort = 'BEST_MATCH', page = 1) => {
  const cacheKey = `rapi:${query}:${limit}:${sort}:${page}`;
  const hit = await getCache(cacheKey);
  if (hit) {
    hit.forEach(p => productStore.set(p.id, p));
    return hit;
  }

  if (RAPIDAPI_KEY === 'YOUR_RAPIDAPI_KEY_HERE') {
    console.warn('[WARN] No RapidAPI key configured.');
    return [];
  }

  try {
    const resp = await axios.get('https://real-time-product-search.p.rapidapi.com/search-v2', {
      params: {
        q:                  query,
        country:            'in',
        language:           'en',
        limit:              String(Math.min(limit * 2, 40)),
        page:               String(page),
        sort_by:            sort,
        product_condition:  'ANY',
      },
      headers: {
        'X-RapidAPI-Key':  RAPIDAPI_KEY,
        'X-RapidAPI-Host': 'real-time-product-search.p.rapidapi.com',
      },
      timeout: 30000,
    });

    const raw = resp.data?.data?.products || resp.data?.data || resp.data?.products || resp.data || [];
    const products = raw
      .filter(p => p.product_title && typeof p.product_title === 'string')
      .map((item, i) => mapProduct(item, i))
      .slice(0, limit);

    return await setCache(cacheKey, products);
  } catch (err) {
    console.error(`[API] Failed for "${query}":`, err.response?.status || err.message);
    return [];
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_, res) => res.json({
  ok: true,
  source: 'RapidAPI Real-Time Product Search',
  database: isDBConnected() ? 'MongoDB' : 'In-Memory',
}));

// ─── Categories ───────────────────────────────────────────────────────────────
app.get('/api/categories', (_, res) => {
  res.json(MAJOR_CATEGORIES);
});

// ─── Trending ─────────────────────────────────────────────────────────────────
app.get('/api/products/trending', async (req, res) => {
  const limit = parseInt(req.query.limit) || 8;
  try {
    const products = await searchRapidAPI('best selling products india 2024', limit, 'TOP_RATED');
    res.json(products);
  } catch (err) {
    console.error('[TRENDING]', err.message);
    res.json([]);
  }
});

// ─── Recommendations ──────────────────────────────────────────────────────────
app.get('/api/products/recommendations', async (req, res) => {
  const limit = parseInt(req.query.limit) || 8;
  const page = parseInt(req.query.page) || 1;
  try {
    const products = await searchRapidAPI('popular deals india amazon flipkart', limit, 'BEST_MATCH', page);
    res.json(products);
  } catch (err) {
    console.error('[RECOMMENDATIONS]', err.message);
    res.json([]);
  }
});

// ─── Related products ─────────────────────────────────────────────────────────
app.get('/api/products/:id/related', async (req, res) => {
  try {
    const parent = productStore.get(req.params.id);
    const query  = parent ? `${parent.category} ${parent.brand} similar india` : 'popular products india';
    const products = await searchRapidAPI(query, 4);
    res.json(products);
  } catch (err) {
    res.json([]);
  }
});

// ─── Single product ──────────────────────────────────────────────────────────
app.get('/api/products/:id', async (req, res) => {
  const cached = productStore.get(req.params.id);
  if (cached) return res.json(cached);
  res.status(404).json({ error: 'Product not found. Please search for it first.' });
});

// ─── Search ───────────────────────────────────────────────────────────────────
app.get('/api/search', async (req, res) => {
  let { q, category, sort, page, limit } = req.query;
  page  = parseInt(page)  || 1;
  limit = parseInt(limit) || 12;

  let query = q ? `${q} india price` : 'trending products india';
  if (!q && category && category !== 'All') {
    const cat = MAJOR_CATEGORIES.find(c => c.slug === category);
    query = cat ? cat.query : `${category} india best price`;
  }

  const sortMap = {
    price_asc:  'LOWEST_PRICE',
    price_desc: 'HIGHEST_PRICE',
    rating:     'TOP_RATED',
    relevance:  'BEST_MATCH',
    confidence: 'BEST_MATCH',
  };
  const rapidSort = sortMap[sort] || 'BEST_MATCH';

  try {
    let products = await searchRapidAPI(query, limit, rapidSort, page);
    if (sort === 'price_asc')  products = [...products].sort((a, b) => a.price - b.price);
    if (sort === 'price_desc') products = [...products].sort((a, b) => b.price - a.price);
    if (sort === 'rating')     products = [...products].sort((a, b) => b.rating - a.rating);
    res.json({ products, total: products.length * 3, page, pages: 5 });
  } catch (err) {
    console.error('[SEARCH]', err.message);
    res.json({ products: [], total: 0, page: 1, pages: 1 });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// Google Sign-In
app.post('/api/auth/google', async (req, res) => {
  const { credential } = req.body;
  if (!credential) return res.status(400).json({ error: 'Token required' });

  try {
    let payload;

    if (GOOGLE_CLIENT_ID) {
      // Verify with Google
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } else {
      // Dev mode — decode JWT without verification (for testing)
      const parts = credential.split('.');
      if (parts.length === 3) {
        payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
      } else {
        return res.status(400).json({ error: 'Invalid token format' });
      }
    }

    const { sub: googleId, email, name, picture } = payload;

    if (isDBConnected()) {
      // Upsert user in MongoDB
      let user = await User.findOne({ googleId });
      if (user) {
        user.name = name;
        user.picture = picture;
        user.email = email;
        if (email === '22070410@ycce.in') user.role = 'admin';
        await user.save();
      } else {
        const isAdmin = email === '22070410@ycce.in';
        user = await User.create({ googleId, email, name, picture, role: isAdmin ? 'admin' : 'user' });
      }

      const token = generateToken(user);
      return res.json({
        token,
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          picture: user.picture,
          shipping: user.shipping,
          cart: user.cart,
          wishlist: user.wishlist,
          role: user.role,
        },
      });
    } else {
      // No DB — generate token from Google payload directly
      const fakeUser = { _id: googleId, email, name, picture };
      const token = generateToken(fakeUser);
      return res.json({
        token,
        user: {
          id: googleId,
          email,
          name,
          picture,
          shipping: {},
          cart: [],
          wishlist: [],
          role: 'user',
        },
      });
    }
  } catch (err) {
    console.error('[AUTH]', err.message);
    return res.status(401).json({ error: 'Authentication failed' });
  }
});

// Local Registration
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields are required' });

  try {
    if (isDBConnected()) {
      const existingUser = await User.findOne({ email });
      if (existingUser) return res.status(400).json({ error: 'Email already exists' });

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await User.create({ name, email, password: hashedPassword });
      const token = generateToken(user);
      
      return res.json({
        token,
        user: { id: user._id, email: user.email, name: user.name, picture: user.picture, shipping: user.shipping, cart: user.cart, wishlist: user.wishlist, role: user.role }
      });
    } else {
      // In-memory fallback
      const fakeUser = { _id: `local-${Date.now()}`, email, name, picture: '' };
      const token = generateToken(fakeUser);
      return res.json({
        token,
        user: { id: fakeUser._id, email, name, picture: '', shipping: {}, cart: [], wishlist: [], role: 'user' }
      });
    }
  } catch (err) {
    console.error('[AUTH REGISTER]', err.message);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Local Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'All fields are required' });

  try {
    if (isDBConnected()) {
      const user = await User.findOne({ email });
      if (!user) return res.status(401).json({ error: 'Invalid email or password' });

      // If user registered with Google only, they won't have a password
      if (!user.password) return res.status(401).json({ error: 'Please sign in with Google' });

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(401).json({ error: 'Invalid email or password' });

      const token = generateToken(user);
      return res.json({
        token,
        user: { id: user._id, email: user.email, name: user.name, picture: user.picture, shipping: user.shipping, cart: user.cart, wishlist: user.wishlist, role: user.role }
      });
    } else {
      // In-memory fallback
      const fakeUser = { _id: `local-login`, email, name: email.split('@')[0], picture: '' };
      const token = generateToken(fakeUser);
      return res.json({
        token,
        user: { id: fakeUser._id, email, name: fakeUser.name, picture: '', shipping: {}, cart: [], wishlist: [], role: 'user' }
      });
    }
  } catch (err) {
    console.error('[AUTH LOGIN]', err.message);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user
app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    if (isDBConnected()) {
      const user = await User.findById(req.user.userId);
      if (!user) return res.status(404).json({ error: 'User not found' });
      return res.json({
        id: user._id,
        email: user.email,
        name: user.name,
        picture: user.picture,
        shipping: user.shipping,
        cart: user.cart,
        wishlist: user.wishlist,
        role: user.role,
      });
    }
    // No DB — return token payload
    return res.json({
      id: req.user.userId,
      email: req.user.email,
      name: req.user.name,
      picture: req.user.picture,
      shipping: {},
      cart: [],
      wishlist: [],
      role: req.user.role || 'user',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update profile (shipping address)
app.put('/api/auth/profile', requireAuth, async (req, res) => {
  const { shipping } = req.body;
  try {
    if (isDBConnected()) {
      const user = await User.findByIdAndUpdate(
        req.user.userId,
        { shipping },
        { new: true }
      );
      return res.json({
        id: user._id,
        email: user.email,
        name: user.name,
        picture: user.picture,
        shipping: user.shipping,
      });
    }
    return res.json({ message: 'Profile updated (in-memory mode)' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sync cart to server
app.put('/api/auth/cart', requireAuth, async (req, res) => {
  const { cart } = req.body;
  try {
    if (isDBConnected()) {
      const user = await User.findByIdAndUpdate(
        req.user.userId,
        { cart },
        { new: true }
      );
      return res.json({ cart: user.cart });
    }
      return res.json({ cart });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sync wishlist to server
app.put('/api/auth/wishlist', requireAuth, async (req, res) => {
  const { wishlist } = req.body;
  try {
    if (isDBConnected()) {
      const user = await User.findByIdAndUpdate(
        req.user.userId,
        { wishlist },
        { new: true }
      );
      return res.json({ wishlist: user.wishlist });
    }
    return res.json({ wishlist });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// ORDER ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// Checkout (create order + payment intent)
app.post('/api/checkout', optionalAuth, async (req, res) => {
  const { items, userDetails } = req.body;
  if (!items?.length) return res.status(400).json({ error: 'Empty cart' });

  const orderId = `SS-${Date.now()}`;
  const total = items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);

  console.log(`[ORDER] ${userDetails?.email || 'guest'} — ${items.length} items — ₹${total}`);

  if (isDBConnected()) {
    try {
      const order = await Order.create({
        orderId,
        userId: req.user?.userId || null,
        guestEmail: userDetails?.email || '',
        items: items.map(item => ({
          productId:    item.id,
          name:         item.name,
          image:        item.image,
          price:        item.price,
          quantity:     item.quantity || 1,
          affiliateUrl: item.affiliateUrl || '',
          seller:       item.allPrices?.[0]?.seller || 'SmartShop',
        })),
        total,
        shippingName:    userDetails?.name || '',
        shippingAddress: userDetails?.address || '',
        shippingCity:    userDetails?.city || '',
        shippingZip:     userDetails?.zip || '',
        status: 'pending',
      });

      return res.json({
        success: true,
        message: 'Order placed successfully.',
        orderId: order.orderId,
      });
    } catch (err) {
      console.error('[ORDER] DB Error:', err.message);
    }
  }

  // Fallback (no DB)
  res.json({
    success: true,
    message: 'Order placed successfully.',
    orderId,
  });
});

// Razorpay create order
app.post('/api/razorpay/create-order', optionalAuth, async (req, res) => {
  const { amount, orderId } = req.body;
  
  try {
    const options = {
      amount: Math.round(amount * 100), // amount in smallest currency unit (paise)
      currency: "INR",
      receipt: orderId,
      notes: { orderId }
    };
    
    // Create order in Razorpay
    const order = await razorpay.orders.create(options);

    // Track the razorpay order id in DB so we can map it if webhook runs
    if (orderId && isDBConnected()) {
      await Order.findOneAndUpdate(
        { orderId },
        { stripePaymentIntentId: order.id } // Reused schema field for backward compat
      );
    }

    res.json(order);
  } catch (err) {
    console.error("[RAZORPAY ERROR]", err.error ? err.error : err);
    res.status(500).json({ error: err.error ? err.error.description : err.message });
  }
});

// List orders for authenticated user
app.get('/api/orders', requireAuth, async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.json([]);
    }
    const orders = await Order.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json(orders);
  } catch (err) {
    console.error('[ORDERS]', err.message);
    res.json([]);
  }
});

// Get single order
app.get('/api/orders/:orderId', requireAuth, async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(404).json({ error: 'Database not connected' });
    }
    const order = await Order.findOne({
      orderId: req.params.orderId,
      userId: req.user.userId,
    }).lean();

    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Invoice data for an order
app.get('/api/orders/:orderId/invoice', requireAuth, async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(404).json({ error: 'Database not connected' });
    }
    const order = await Order.findOne({
      orderId: req.params.orderId,
      userId: req.user.userId,
    }).lean();

    if (!order) return res.status(404).json({ error: 'Order not found' });

    // Return invoice-ready data
    res.json({
      invoiceNumber: `INV-${order.orderId}`,
      date: order.createdAt,
      customer: {
        name: order.shippingName,
        email: order.guestEmail,
        address: order.shippingAddress,
        city: order.shippingCity,
        zip: order.shippingZip,
      },
      items: order.items,
      total: order.total,
      currency: order.currency,
      status: order.status,
      stripeChargeId: order.stripeChargeId,
      paidAt: order.paidAt,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/admin/stats', requireAdmin, async (req, res) => {
  try {
    if (!isDBConnected()) return res.json({ totalRevenue: 0, orderCount: 0, pendingOrders: 0, recentOrders: [] });
    
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    
    const totalRevenue = orders.filter(o => o.status === 'paid' || o.status === 'shipped' || o.status === 'delivered')
                               .reduce((sum, o) => sum + o.total, 0);
    const orderCount = orders.length;
    const pendingOrders = orders.filter(o => o.status === 'paid' && o.fulfillmentStatus !== 'fulfilled').length;
    
    res.json({
      totalRevenue,
      orderCount,
      pendingOrders,
      recentOrders: orders.slice(0, 10),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/orders/:orderId', requireAdmin, async (req, res) => {
  try {
    if (!isDBConnected()) return res.json({ success: true });
    
    const { status, fulfillmentStatus, trackingUrl } = req.body;
    const update = {};
    if (status) update.status = status;
    if (fulfillmentStatus) update.fulfillmentStatus = fulfillmentStatus;
    if (trackingUrl) update.trackingUrl = trackingUrl;

    const order = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      update,
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 8001;

// Connect to MongoDB, then start server
connectDB().then(async () => {
  await initMailer();
  app.listen(PORT, () => {
    console.log(`\n🚀 SmartShop Backend running on http://localhost:${PORT}`);
    console.log(`📡 Data source: RapidAPI Real-Time Product Search`);
    console.log(`💾 Database: ${isDBConnected() ? 'MongoDB ✅' : 'In-Memory (no MongoDB)'}`);
    if (RAPIDAPI_KEY === 'YOUR_RAPIDAPI_KEY_HERE') {
      console.log(`⚠️  Set RAPIDAPI_KEY environment variable to enable live data`);
    } else {
      console.log(`✅ RapidAPI key configured`);
    }
    if (GOOGLE_CLIENT_ID) {
      console.log(`✅ Google Auth configured`);
    } else {
      console.log(`⚠️  Set GOOGLE_CLIENT_ID for production Google Sign-In`);
    }
    if (RAZORPAY_KEY_ID) {
      console.log(`✅ Razorpay configured`);
    } else {
      console.log(`⚠️  Set RAZORPAY_KEY_ID for payment processing`);
    }
    if (RAZORPAY_WEBHOOK_SECRET) {
      console.log(`✅ Razorpay Webhook configured`);
    } else {
      console.log(`⚠️  Set RAZORPAY_WEBHOOK_SECRET for webhook verification`);
    }
    console.log('');
  });
});
