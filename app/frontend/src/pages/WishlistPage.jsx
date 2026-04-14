import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, ShoppingBag } from "lucide-react";
import axios from "axios";
import { API } from "../lib/api";
import { useApp } from "../context/AppContext";
import ProductCard from "../components/ProductCard";
import SkeletonCard from "../components/SkeletonCard";

export default function WishlistPage() {
  const navigate = useNavigate();
  const { wishlist } = useApp();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (wishlist.length === 0) { setLoading(false); setProducts([]); return; }
    setLoading(true);
    Promise.all(wishlist.map(id => axios.get(`${API}/products/${id}`).then(r => r.data).catch(() => null)))
      .then(results => { setProducts(results.filter(Boolean)); setLoading(false); });
  }, [wishlist]);

  return (
    <main className="bg-[#050505] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-10">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-red-500/10 border border-red-500/20">
            <Heart className="w-6 h-6 text-red-500 fill-red-500" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-gray-100" style={{ fontFamily: "'Outfit', sans-serif" }}>
              My Wishlist
            </h1>
            <p className="text-gray-400 text-sm mt-1">{wishlist.length} saved product{wishlist.length !== 1 ? "s" : ""}</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-6 bg-red-500/10 border border-red-500/20 text-red-400">
              <Heart className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-gray-100 mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>No saved items yet</h2>
            <p className="text-gray-400 text-sm mb-8 max-w-sm">Tap the heart icon on any product to save it here for quick access.</p>
            <button
              data-testid="browse-deals-button"
              onClick={() => navigate("/")}
              className="px-8 py-3 rounded-2xl font-semibold text-white btn-gradient flex items-center gap-2 shadow-sm"
            >
              <ShoppingBag className="w-4 h-4" /> Browse Deals
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" data-testid="wishlist-grid">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </main>
  );
}
