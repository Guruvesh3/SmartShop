import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ArrowRight, TrendingUp, Smartphone, Shirt, Home, Dumbbell, Sparkles, Laptop, Watch, BookOpen, Star, Gift } from "lucide-react";
import axios from "axios";
import { API } from "../lib/api";
import ProductCard from "../components/ProductCard";
import SkeletonCard from "../components/SkeletonCard";
import { useApp } from "../context/AppContext";

// Fixed major categories — Indian e-commerce standard
const MAJOR_CATEGORIES = [
  { name: 'Electronics',    slug: 'electronics',  Icon: Smartphone, color: '#3B82F6', bg: 'rgba(59,130,246,0.12)' },
  { name: 'Fashion',        slug: 'fashion',       Icon: Shirt,      color: '#EC4899', bg: 'rgba(236,72,153,0.12)' },
  { name: 'Home & Kitchen', slug: 'home-kitchen',  Icon: Home,       color: '#EAB308', bg: 'rgba(234,179,8,0.12)'  },
  { name: 'Beauty',         slug: 'beauty',        Icon: Sparkles,   color: '#F43F5E', bg: 'rgba(244,63,94,0.12)'  },
  { name: 'Sports',         slug: 'sports',        Icon: Dumbbell,   color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  { name: 'Books',          slug: 'books',         Icon: BookOpen,   color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
  { name: 'Toys & Games',   slug: 'toys',          Icon: Gift,       color: '#F97316', bg: 'rgba(249,115,22,0.12)' },
  { name: 'Watches',        slug: 'watches',       Icon: Watch,      color: '#64748B', bg: 'rgba(100,116,139,0.12)'},
];

import HERO_IMG from "../images/3d-cartoon-delivery-boy.png";

export default function HomePage() {
  const navigate = useNavigate();
  const { recentlyViewed } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [trending, setTrending] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingTrending, setLoadingTrending] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(true);
  const [recPage, setRecPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    axios.get(`${API}/products/trending?limit=8`).then(r => { setTrending(r.data); setLoadingTrending(false); }).catch(() => setLoadingTrending(false));
    axios.get(`${API}/products/recommendations?limit=12&page=1`).then(r => { setRecommendations(r.data); setLoadingRecs(false); }).catch(() => setLoadingRecs(false));
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 500 && !loadingMore && !loadingRecs) {
        setRecPage(p => p + 1);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loadingMore, loadingRecs]);

  useEffect(() => {
    if (recPage > 1) {
      setLoadingMore(true);
      axios.get(`${API}/products/recommendations?limit=12&page=${recPage}`)
        .then(r => { 
           setRecommendations(prev => {
             const newItems = r.data.filter(item => !prev.find(p => p.id === item.id));
             return [...prev, ...newItems];
           });
           setLoadingMore(false); 
        })
        .catch(() => setLoadingMore(false));
    }
  }, [recPage]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <main className="bg-[#050505]">
      {/* Hero */}
      <section className="relative min-h-[520px] flex items-center bg-[#050505] border-b border-[#27272A]">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/10 via-transparent to-transparent opacity-50" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-20 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left */}
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6 border bg-orange-500/10 text-orange-400 border-orange-500/20">
                <TrendingUp className="w-3 h-3" /> Best Prices · Verified Deals · Trusted Sellers
              </span>
              <h1 className="text-5xl sm:text-6xl font-black leading-tight mb-4 text-gray-100" style={{ fontFamily: "'Outfit', sans-serif" }}>
                Shop Smarter.<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-500">Pay Less.</span>
              </h1>
              <p className="text-gray-400 text-lg mb-8 max-w-lg">
                We compare thousands of products across trusted sellers and surface only the best price — verified, confident, and ready to buy.
              </p>
              {/* Search */}
              <form onSubmit={handleSearch} className="flex gap-3 max-w-lg">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <input
                    data-testid="hero-search-input"
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search smartphones, laptops, fragrances..."
                    className="w-full bg-[#111111] border border-[#27272A] text-gray-200 rounded-2xl pl-12 pr-4 py-4 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 placeholder:text-gray-500"
                  />
                </div>
                <button
                  data-testid="hero-search-button"
                  type="submit"
                  className="px-6 py-4 rounded-2xl font-semibold text-white btn-gradient text-sm flex-shrink-0"
                >
                  Search
                </button>
              </form>
              {/* Quick searches */}
              <div className="flex flex-wrap gap-2 mt-4">
                {["Smartphones", "Laptops", "Fragrances", "Skincare"].map(term => (
                  <button
                    key={term}
                    onClick={() => navigate(`/search?category=${encodeURIComponent(term.toLowerCase())}`)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#27272A] text-gray-400 hover:border-orange-500/50 hover:text-orange-400 hover:bg-orange-500/10 transition-all bg-[#111111]"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
            {/* Right — Hero image */}
            <div className="hidden lg:flex justify-end p-4 hero-3d-container relative group">
              {/* Optional interactive glow behind the boy */}
              <div className="absolute top-1/2 right-10 -translate-y-1/2 w-64 h-64 bg-gradient-to-r from-orange-500/20 to-rose-500/20 rounded-full blur-[80px] opacity-0 transition-opacity duration-500 group-hover:opacity-100 mix-blend-screen pointer-events-none" />
              
              <img
                src={HERO_IMG}
                alt="3D Delivery Boy — SmartShop Deals"
                className="w-full max-w-sm lg:max-w-md object-contain animate-float-3d z-20 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16" data-testid="categories-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-100" style={{ fontFamily: "'Outfit', sans-serif" }}>Browse Categories</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
            {MAJOR_CATEGORIES.map((cat, i) => (
              <button
                key={cat.slug}
                data-testid="category-filter-chip"
                onClick={() => navigate(`/search?category=${encodeURIComponent(cat.slug)}`)}
                className="flex flex-col items-center gap-3 p-5 rounded-2xl border border-[#27272A] hover:border-orange-500/40 transition-all duration-300 hover:-translate-y-1 group bg-[#111111] shadow-sm"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: cat.bg }}>
                  <cat.Icon className="w-6 h-6" style={{ color: cat.color }} />
                </div>
                <p className="text-xs font-semibold text-gray-200 text-center leading-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>{cat.name}</p>
              </button>
            ))}
          </div>
        </div>
      </section>


      {/* Trending Deals */}
      <section className="py-16" data-testid="trending-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-100" style={{ fontFamily: "'Outfit', sans-serif" }}>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-500">Trending</span> Deals
              </h2>
              <p className="text-gray-400 text-sm mt-1">Most popular products right now</p>
            </div>
            <button onClick={() => navigate("/search")} className="flex items-center gap-2 text-orange-400 text-sm font-medium hover:text-orange-300 transition-colors">
              View all <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {loadingTrending
              ? Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
              : trending.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* Recommend */}
      <section className="py-16 pb-24" data-testid="recommendations-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-100" style={{ fontFamily: "'Outfit', sans-serif" }}>
                Recommended <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#EAB308] to-[#F59E0B]">For You</span>
              </h2>
              <p className="text-gray-400 text-sm mt-1">Based on your activity</p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {loadingRecs
              ? Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
              : recommendations.map((p) => <ProductCard key={p.id} product={p} />)}
            {loadingMore && Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={`more-${i}`} />)}
          </div>
        </div>
      </section>

      {/* Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="py-16 bg-[#111111] border-t border-[#27272A]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-100 mb-6" style={{ fontFamily: "'Outfit', sans-serif" }}>Recently Viewed</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {recentlyViewed.map(p => (
                <div key={p.id} onClick={() => navigate(`/product/${p.id}`)} className="bg-[#050505] rounded-xl p-3 border border-[#27272A] hover:border-emerald-500/50 cursor-pointer transition-all hover:-translate-y-1 shadow-sm">
                  <img src={p.image} className="w-full h-32 object-cover rounded-lg mb-3 bg-[#111111]" alt="" />
                  <p className="text-xs font-semibold text-gray-300 line-clamp-2">{p.name}</p>
                  <p className="text-sm font-bold text-orange-400 mt-1">₹{p.price.toFixed(0)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
