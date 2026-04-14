import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, ShoppingCart, Heart, Zap, Menu, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import AuthButton from "./AuthButton";

export default function Navbar() {
  const navigate = useNavigate();
  const { cartCount, wishlist, openCart } = useApp();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) { navigate(`/search?q=${encodeURIComponent(query.trim())}`); setMobileOpen(false); }
  };

  return (
    <nav
      data-testid="navbar"
      className="sticky top-0 z-30 border-b border-[#27272A] bg-[#050505]/95 glass-nav"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" data-testid="logo-link" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #FF6B00, #FF3D57)', boxShadow: '0 2px 8px rgba(255,107,0,0.35)' }}>
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400 hidden sm:block" style={{ fontFamily: "'Outfit', sans-serif" }}>
              SmartShop
            </span>
          </Link>

          {/* Search bar (desktop) */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl mx-8">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                data-testid="navbar-search-input"
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search products, brands..."
                className="w-full bg-[#111111] border border-[#27272A] text-gray-200 text-sm rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-orange-500 focus:bg-[#050505] focus:ring-1 focus:ring-orange-500 placeholder:text-gray-500 transition-all shadow-sm"
              />
            </div>
          </form>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Auth Button */}
            <AuthButton />

            <Link
              to="/wishlist"
              data-testid="wishlist-nav-link"
              className="relative w-10 h-10 flex items-center justify-center rounded-xl border border-[#27272A] hover:border-red-500/50 hover:bg-red-500/10 transition-all bg-[#111111] shadow-sm"
            >
              <Heart className="w-4 h-4 text-gray-400 hover:text-red-400" />
              {wishlist.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-xs flex items-center justify-center font-bold text-white bg-red-500 shadow-md shadow-red-500/20" style={{ fontSize: 10 }}>
                  {wishlist.length}
                </span>
              )}
            </Link>
            <button
              data-testid="cart-toggle-button"
              onClick={openCart}
              className="relative w-10 h-10 flex items-center justify-center rounded-xl border border-[#27272A] hover:border-orange-500/50 hover:bg-orange-500/10 transition-all bg-[#111111] shadow-sm"
            >
              <ShoppingCart className="w-4 h-4 text-gray-400 hover:text-emerald-400" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-xs flex items-center justify-center font-bold text-white shadow-md" style={{ background: 'linear-gradient(135deg,#FF6B00,#FF3D57)', fontSize: 10 }}>
                  {cartCount}
                </span>
              )}
            </button>
            {/* Mobile menu */}
            <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden w-10 h-10 flex items-center justify-center rounded-xl border border-[#27272A] bg-[#111111]">
              {mobileOpen ? <X className="w-4 h-4 text-gray-400" /> : <Menu className="w-4 h-4 text-gray-400" />}
            </button>
          </div>
        </div>

        {/* Mobile search */}
        {mobileOpen && (
          <div className="md:hidden pb-4">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                data-testid="mobile-search-input"
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full bg-[#111111] border border-[#27272A] text-gray-200 text-sm rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-emerald-500 focus:bg-[#050505] placeholder:text-gray-500 shadow-sm"
              />
            </form>
          </div>
        )}
      </div>
    </nav>
  );
}
