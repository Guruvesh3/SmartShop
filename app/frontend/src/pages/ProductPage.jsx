import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Star, Heart, ShoppingCart, CheckCircle, Flame, Zap, TrendingDown, TrendingUp, Minus, ChevronLeft, ExternalLink } from "lucide-react";
import axios from "axios";
import { API } from "../lib/api";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import PriceHistoryChart from "../components/PriceHistoryChart";
import ProductCard from "../components/ProductCard";

const confidenceStyle = (score) => {
  if (score >= 90) return { color: "#10B981", bg: "rgba(16,185,129,0.1)", border: "rgba(16,185,129,0.2)", label: "Excellent Match" };
  if (score >= 80) return { color: "#06B6D4", bg: "rgba(6,182,212,0.1)", border: "rgba(6,182,212,0.2)", label: "Good Match" };
  return { color: "#EAB308", bg: "rgba(234,179,8,0.1)", border: "rgba(234,179,8,0.2)", label: "Fair Match" };
};

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { toggleWishlist, isWishlisted, addToCart, addToRecentlyViewed } = useApp();
  const { isAuthenticated } = useAuth();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    axios.get(`${API}/products/${id}`).then(r => {
      setProduct(r.data);
      addToRecentlyViewed(r.data);
      setLoading(false);
    }).catch(() => { setLoading(false); });
    axios.get(`${API}/products/${id}/related`).then(r => setRelated(r.data)).catch(() => {});
  }, [id]); // eslint-disable-line

  const handleBuy = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: "/checkout" }, singleItem: product } });
      return;
    }
    navigate("/checkout", { state: { singleItem: product } });
  };

  if (loading) return (
    <div className="py-12 bg-[#050505] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12">
          <div className="skeleton h-96 rounded-3xl" />
          <div className="space-y-4">
            <div className="skeleton h-4 w-32 rounded" />
            <div className="skeleton h-8 w-full rounded" />
            <div className="skeleton h-8 w-3/4 rounded" />
            <div className="skeleton h-12 w-40 rounded" />
          </div>
        </div>
      </div>
    </div>
  );

  if (!product) return (
    <div className="flex items-center justify-center bg-[#050505] min-h-screen">
      <div className="text-center">
        <p className="text-gray-400">Product not found</p>
        <button onClick={() => navigate("/")} className="mt-4 px-6 py-2.5 rounded-xl btn-gradient text-white text-sm font-semibold">Go Home</button>
      </div>
    </div>
  );

  const conf = confidenceStyle(product.confidence);
  const wishlisted = isWishlisted(product.id);
  const savings = product.originalPrice > product.price ? (product.originalPrice - product.price).toFixed(0) : null;

  const trendMeta = {
    dropping: { icon: TrendingDown, color: "#10B981", bg: "rgba(16,185,129,0.1)", border: "rgba(16,185,129,0.2)", label: "Price Trending Down — Good time to buy!" },
    rising: { icon: TrendingUp, color: "#EF4444", bg: "rgba(239,68,68,0.1)", border: "rgba(239,68,68,0.2)", label: "Price Trending Up" },
    stable: { icon: Minus, color: "#9CA3AF", bg: "rgba(156,163,175,0.08)", border: "rgba(156,163,175,0.15)", label: "Price Stable" },
  };
  const trend = trendMeta[product.priceTrend] || trendMeta.stable;
  const TrendIcon = trend.icon;

  return (
    <main className="py-8 bg-[#050505] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-8 text-sm text-gray-500">
          <button onClick={() => navigate("/")} className="hover:text-gray-200 transition-colors flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" /> Home
          </button>
          <span>/</span>
          <button onClick={() => navigate(`/search?category=${encodeURIComponent(product.category)}`)} className="hover:text-gray-200 transition-colors">
            {product.category}
          </button>
          <span>/</span>
          <span className="text-gray-300 font-medium truncate max-w-xs">{product.name}</span>
        </div>

        {/* Main grid */}
        <div className="grid lg:grid-cols-2 gap-12 mb-16">
          {/* Image */}
          <div>
            <div className="rounded-3xl overflow-hidden border border-[#27272A] shadow-sm img-zoom-wrap bg-white flex items-center justify-center p-8 relative">
              <img
                data-testid="product-main-image"
                src={product.image}
                alt={product.name}
                className="img-zoom w-full object-contain mix-blend-multiply"
                style={{ height: 420 }}
              />
            </div>
            {/* Price chart */}
            <div className="mt-6 p-5 rounded-2xl border border-[#27272A] bg-[#111111] shadow-lg">
              <h3 className="text-sm font-semibold text-gray-200 mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>30-Day Price History</h3>
              <PriceHistoryChart data={product.priceHistory} />
              {product.isLowest30d && (
                <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}>
                  <Flame className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span className="text-xs font-semibold text-emerald-400">Lowest price in 30 days!</span>
                </div>
              )}
            </div>
          </div>

          {/* Details */}
          <div>
            {/* Tags */}
            <div className="flex flex-wrap gap-2 mb-4">
              {product.tags?.includes("best_price") && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Flame className="w-3 h-3" /> Best Price
                </span>
              )}
              {product.tags?.includes("fast_delivery") && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <Zap className="w-3 h-3" /> Fast Delivery
                </span>
              )}
              {product.tags?.includes("verified") && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <CheckCircle className="w-3 h-3" /> Verified
                </span>
              )}
            </div>

            {/* Brand */}
            <p className="text-sm text-emerald-400 font-semibold uppercase tracking-wider mb-2">{product.brand}</p>

            {/* Name */}
            <h1 className="text-3xl sm:text-4xl font-black text-gray-100 mb-4 leading-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>
              {product.name}
            </h1>

            {/* Rating */}
            <div className="flex items-center gap-2 mb-5">
              <div className="flex">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={`w-4 h-4 ${i < Math.floor(product.rating) ? "fill-yellow-500 text-yellow-500" : "text-gray-600"}`} />
                ))}
              </div>
              <span className="text-sm font-semibold text-yellow-500">{product.rating}</span>
              <span className="text-sm text-gray-400">({product.reviewCount?.toLocaleString()} ratings)</span>
            </div>

            {/* Price */}
            <div className="flex items-end gap-3 mb-3">
              <span className="text-5xl font-black text-gray-100" style={{ fontFamily: "'Outfit', sans-serif" }}>
                ₹{product.price?.toFixed(0)}
              </span>
              {product.originalPrice > product.price && (
                <div className="mb-2">
                  <span className="text-lg text-gray-500 line-through">₹{product.originalPrice?.toFixed(0)}</span>
                  {savings && <span className="ml-2 text-sm font-bold text-emerald-400">Save ₹{savings}</span>}
                </div>
              )}
            </div>

            {/* Confidence */}
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1.5 rounded-lg text-sm font-bold border backdrop-blur-md" style={{ color: conf.color, background: conf.bg, borderColor: conf.border }}>
                {product.confidence}% Confidence Score
              </span>
              <span className="text-xs text-gray-400">{conf.label}</span>
            </div>

            {/* AI Insight / Trend */}
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl mb-5 border bg-[#111111]" style={{ borderLeft: `4px solid ${trend.color}`, borderColor: trend.border }}>
              <TrendIcon className="w-4 h-4 flex-shrink-0" style={{ color: trend.color }} />
              <span className="text-sm font-medium" style={{ color: trend.color }}>{trend.label}</span>
            </div>

            {/* Delivery */}
            <div className="flex items-center gap-2 mb-6">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-semibold text-gray-300">{product.delivery}</span>
            </div>

            {/* All Prices */}
            <div className="mb-6 p-4 rounded-2xl border border-[#27272A] bg-[#111111]">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Available from Trusted Sellers</p>
              <div className="space-y-2">
                {product.allPrices?.map((p, i) => (
                  <div key={i} className={`flex items-center justify-between px-3 py-2 rounded-lg ${i === 0 ? "border border-emerald-500/30" : "border border-transparent"}`} style={i === 0 ? { background: "rgba(16,185,129,0.05)" } : {}}>
                    <div className="flex items-center gap-2">
                      <CheckCircle className={`w-3.5 h-3.5 ${i === 0 ? "text-emerald-500" : "text-gray-600"}`} />
                      <span className={`text-sm ${i === 0 ? "font-semibold text-gray-200" : "text-gray-400"}`}>{p.seller}</span>
                      {i === 0 && <span className="text-xs px-1.5 py-0.5 rounded font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Best</span>}
                    </div>
                    <span className={`text-sm font-bold ${i === 0 ? "text-emerald-400" : "text-gray-400"}`}>₹{p.price?.toFixed(0)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* CTAs */}
            <div className="flex gap-3 mb-4">
              <button
                data-testid="get-best-price-button"
                onClick={handleBuy}
                className="flex-1 py-4 rounded-2xl font-bold btn-gradient flex items-center justify-center gap-2 text-base shadow-lg hover:shadow-emerald-500/20 transition-all"
              >
                Buy Now
              </button>
              <button
                data-testid="wishlist-toggle-button"
                onClick={() => toggleWishlist(product.id)}
                className="w-14 h-14 rounded-2xl flex items-center justify-center border border-[#27272A] bg-[#111111] hover:border-red-500 hover:bg-red-500/10 transition-all shadow-sm"
              >
                <Heart className={`w-5 h-5 ${wishlisted ? "fill-red-500 text-red-500" : "text-gray-400 hover:text-red-400"}`} />
              </button>
              <button
                data-testid="add-to-cart-page-button"
                onClick={() => addToCart(product)}
                className="w-14 h-14 rounded-2xl flex items-center justify-center border border-[#27272A] bg-[#111111] hover:border-emerald-500 hover:bg-emerald-500/10 transition-all shadow-sm"
              >
                <ShoppingCart className="w-5 h-5 text-gray-400 hover:text-emerald-400" />
              </button>
            </div>
            <p className="text-xs text-gray-500 text-center flex items-center justify-center gap-1">
              <CheckCircle className="w-3 h-3 text-emerald-500" /> Secure Checkout via SmartShop
            </p>
          </div>
        </div>

        {/* Description */}
        <div className="mb-16 p-6 rounded-2xl border border-[#27272A] bg-[#111111]" data-testid="product-description">
          <h2 className="text-xl font-bold text-gray-100 mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>About This Product</h2>
          <p className="text-gray-300 leading-relaxed">{product.description}</p>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div data-testid="related-products">
            <h2 className="text-2xl font-bold text-gray-100 mb-6" style={{ fontFamily: "'Outfit', sans-serif" }}>You May Also Like</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {related.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
