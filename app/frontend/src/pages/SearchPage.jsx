import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Search, SlidersHorizontal, X, Smartphone, Shirt, Home, Dumbbell, Sparkles, Watch, BookOpen, Gift } from "lucide-react";
import axios from "axios";
import { API } from "../lib/api";
import ProductCard from "../components/ProductCard";
import SkeletonCard from "../components/SkeletonCard";

const SORT_OPTIONS = [
  { value: "relevance", label: "Most Relevant" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
];

// Same major categories as HomePage
const MAJOR_CATEGORIES = [
  { name: 'All',          slug: 'All',         Icon: null,        color: '#9CA3AF', bg: 'transparent' },
  { name: 'Electronics',  slug: 'electronics', Icon: Smartphone,  color: '#3B82F6', bg: 'rgba(59,130,246,0.12)' },
  { name: 'Fashion',      slug: 'fashion',     Icon: Shirt,       color: '#EC4899', bg: 'rgba(236,72,153,0.12)' },
  { name: 'Home & Kitchen',slug:'home-kitchen',Icon: Home,        color: '#EAB308', bg: 'rgba(234,179,8,0.12)'  },
  { name: 'Beauty',       slug: 'beauty',      Icon: Sparkles,    color: '#F43F5E', bg: 'rgba(244,63,94,0.12)'  },
  { name: 'Sports',       slug: 'sports',      Icon: Dumbbell,    color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  { name: 'Books',        slug: 'books',       Icon: BookOpen,    color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
  { name: 'Toys & Games', slug: 'toys',        Icon: Gift,        color: '#F97316', bg: 'rgba(249,115,22,0.12)' },
  { name: 'Watches',      slug: 'watches',     Icon: Watch,       color: '#64748B', bg: 'rgba(100,116,139,0.12)'},
];

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(params.get("q") || "");
  const [inputValue, setInputValue] = useState(params.get("q") || "");
  const [category, setCategory] = useState(params.get("category") || "All");
  const [sort, setSort] = useState("relevance");
  const [page, setPage] = useState(parseInt(params.get("page")) || 1);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (query) p.set("q", query);
      if (category && category !== "All") p.set("category", category);
      p.set("sort", sort);
      p.set("page", page);
      p.set("limit", 12);
      const r = await axios.get(`${API}/search?${p}`);
      setProducts(r.data.products || []);
      setTotal(r.data.total || 0);
    } catch { setProducts([]); } finally { setLoading(false); }
  }, [query, category, sort, page]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // Sync URL params → state
  useEffect(() => {
    const q = params.get("q") || "";
    const cat = params.get("category") || "All";
    const p = parseInt(params.get("page")) || 1;
    setQuery(q);
    setInputValue(q);
    setCategory(cat);
    setPage(p);
  }, [params]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(inputValue);
      setPage(1);
      const newParams = {};
      if (inputValue) newParams.q = inputValue;
      if (category !== "All") newParams.category = category;
      setParams(newParams);
    }, 500);
    return () => clearTimeout(timer);
  }, [inputValue]); // eslint-disable-line

  const handleCategoryChange = (catSlug) => {
    setCategory(catSlug);
    setPage(1);
    const newParams = {};
    if (query) newParams.q = query;
    if (catSlug !== "All") newParams.category = catSlug;
    setParams(newParams);
  };

  const pages = Math.ceil(total / 12);

  return (
    <main className="bg-[#050505] min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Search bar */}
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              data-testid="search-page-input"
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              placeholder="Search products, brands, categories..."
              className="w-full bg-[#111111] border border-[#27272A] text-gray-200 rounded-2xl pl-12 pr-4 py-3.5 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 placeholder:text-gray-500"
            />
            {inputValue && (
              <button onClick={() => { setInputValue(""); setQuery(""); }} className="absolute right-4 top-1/2 -translate-y-1/2">
                <X className="w-4 h-4 text-gray-400 hover:text-gray-200" />
              </button>
            )}
          </div>
        </div>

        {/* Filters bar */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            {/* Category chips */}
            <div className="flex flex-wrap gap-2" data-testid="category-filters">
              {MAJOR_CATEGORIES.map(cat => (
                <button
                  key={cat.slug}
                  data-testid="category-filter-chip"
                  onClick={() => handleCategoryChange(cat.slug)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    category === cat.slug
                      ? "text-orange-400 border border-orange-500/50 bg-orange-500/10"
                      : "text-gray-400 border border-[#27272A] hover:border-gray-600 bg-[#111111]"
                  }`}
                >
                  {cat.Icon && <cat.Icon className="w-3 h-3" style={{ color: category === cat.slug ? '#FB923C' : cat.color }} />}
                  {cat.name}
                </button>
              ))}
            </div>
            {/* Sort */}
            <select
              data-testid="sort-select"
              value={sort}
              onChange={e => { setSort(e.target.value); setPage(1); }}
              className="bg-[#111111] border border-[#27272A] text-gray-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-orange-500"
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        {/* Results header */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-gray-400 text-sm">
            {loading ? "Searching..." : `${total} product${total !== 1 ? "s" : ""} found${query ? ` for "${query}"` : ""}${category !== "All" ? ` in ${category}` : ""}`}
          </p>
        </div>

        {/* Product grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 bg-orange-500/10 border border-orange-500/20">
              <Search className="w-8 h-8 text-orange-400" />
            </div>
            <p className="text-gray-200 text-lg font-semibold" style={{ fontFamily: "'Outfit', sans-serif" }}>No products found</p>
            <p className="text-gray-500 text-sm mt-2">Try a different search term or category</p>
            <button onClick={() => navigate("/")} className="mt-6 px-6 py-2.5 rounded-xl text-sm font-semibold text-white btn-gradient">
              Browse All Deals
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" data-testid="search-results-grid">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-10">
            {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                data-testid={`pagination-page-${p}`}
                onClick={() => {
                  setPage(p);
                  const newParams = {};
                  if (query) newParams.q = query;
                  if (category !== "All") newParams.category = category;
                  newParams.page = p;
                  setParams(newParams);
                }}
                className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                  p === page
                    ? "text-white btn-gradient border-0 shadow-md"
                    : "text-gray-400 border border-[#27272A] hover:border-gray-500 bg-[#111111]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
