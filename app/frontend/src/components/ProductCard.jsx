import { ShoppingCart, Star, Heart, CheckCircle2 } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { toggleWishlist, isWishlisted, addToCart } = useApp();
  const { isAuthenticated } = useAuth();
  const wishlisted = isWishlisted(product.id);

  const handleBuy = (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: "/checkout" }, singleItem: product } });
      return;
    }
    navigate("/checkout", { state: { singleItem: product } });
  };

  const handleCart = (e) => {
    e.stopPropagation();
    addToCart(product);
  };

  const handleWishlist = (e) => {
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  let bestPriceNode = null;
  if (product.tags?.includes("best_price")) {
    bestPriceNode = (
      <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold px-2 py-1 rounded-lg w-fit backdrop-blur-md">
        Best Price Match
      </span>
    );
  } else if (product.tags?.includes("verified")) {
    bestPriceNode = (
      <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] font-bold px-2 py-1 rounded-lg w-fit backdrop-blur-md flex items-center gap-1">
        <CheckCircle2 className="w-3 h-3" /> Verified
      </span>
    );
  }

  return (
    <div 
      className="group bg-[#111111] rounded-2xl p-4 cursor-pointer product-card-hover border border-[#27272A] relative flex flex-col h-full overflow-hidden"
      onClick={() => navigate(`/product/${product.id}`)}
    >
      {/* Badges */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-10">
        <div className="flex flex-col gap-2">
          {product.discount > 0 && (
            <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg w-fit shadow-md">
              -{product.discount}%
            </span>
          )}
          {bestPriceNode}
        </div>
        <button 
          data-testid="wishlist-toggle-button"
          onClick={handleWishlist}
          className="w-8 h-8 rounded-full bg-[#050505]/80 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity border border-[#27272A]"
        >
          <Heart className={`w-4 h-4 ${wishlisted ? "fill-red-500 text-red-500" : "text-gray-400 hover:text-red-400"}`} />
        </button>
      </div>

      {/* Image Wrap */}
      <div className="relative h-48 rounded-xl overflow-hidden bg-white flex items-center justify-center border border-[#27272A]">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500 mix-blend-multiply"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      <div className="mt-4 flex-1 flex flex-col">
        {/* Brand & Delivery */}
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-400">{product.brand}</span>
        </div>

        {/* Title */}
        <h3 className="font-bold text-gray-100 text-sm mb-2 line-clamp-2 leading-tight">
          {product.name}
        </h3>

        {/* Rating */}
        <div className="flex items-center gap-1.5 mb-3">
          <div className="flex items-center text-yellow-500">
            <Star className="w-3.5 h-3.5 fill-current" />
            <span className="text-xs font-bold text-gray-300 ml-1">{product.rating}</span>
          </div>
          <span className="text-xs text-gray-500">({product.reviewCount})</span>
        </div>

        {/* Price Engine */}
        <div className="mt-auto">
          <div className="flex items-end gap-2 mb-1">
            <span className="text-xl font-black text-white" style={{ fontFamily: "'Outfit', sans-serif" }}>
              ₹{product.price.toFixed(0)}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-xs text-gray-500 line-through mb-1">
                ₹{product.originalPrice.toFixed(0)}
              </span>
            )}
          </div>
          


          {/* Action Buttons */}
          <div className="flex gap-2 relative z-20 mt-4">
            <button
              data-testid="product-card-cta"
              onClick={handleBuy}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold btn-gradient"
            >
              Buy Now
            </button>
            <button
              data-testid="add-to-cart-button"
              onClick={handleCart}
              className="w-10 h-10 rounded-xl bg-[#050505] flex items-center justify-center border border-[#27272A] hover:border-emerald-500/50 hover:bg-emerald-500/10 text-gray-400 hover:text-emerald-400 transition-all"
            >
              <ShoppingCart className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
