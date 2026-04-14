import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import { User, LogOut, Package, Settings, ChevronDown } from "lucide-react";

export default function AuthButton() {
  const navigate = useNavigate();
  const { user, isAuthenticated, signInWithGoogle, signOut } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!isAuthenticated) {
    return (
      <div className="relative">
        <button
          data-testid="sign-in-button"
          onClick={() => setShowLogin(!showLogin)}
          className="flex items-center gap-2 h-10 px-4 rounded-xl border border-[#27272A] hover:border-orange-500/50 hover:bg-orange-500/10 transition-all bg-[#111111] text-sm font-medium text-gray-300 shadow-sm"
        >
          <User className="w-4 h-4" />
          <span className="hidden sm:inline">Sign In</span>
        </button>

        {showLogin && (
          <div className="absolute right-0 top-12 z-50 bg-[#111111] border border-[#27272A] rounded-2xl p-5 shadow-2xl min-w-[300px] animate-fade-up">
            <p className="text-sm font-semibold text-gray-200 mb-1" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Welcome to SmartShop
            </p>
            <p className="text-xs text-gray-500 mb-4">Sign in to save your cart, shipping details & view order history</p>
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={async (credentialResponse) => {
                  try {
                    await signInWithGoogle(credentialResponse.credential);
                    setShowLogin(false);
                  } catch {}
                }}
                onError={() => console.error("Google Sign-In Error")}
                theme="filled_black"
                shape="pill"
                size="large"
                text="continue_with"
                width="280"
              />
            </div>
            <div className="mt-3 pt-3 border-t border-[#27272A]">
              <p className="text-[10px] text-gray-600 text-center">By signing in, you agree to our Terms of Service</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        data-testid="user-menu-button"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center gap-2 h-10 px-2 pr-3 rounded-xl border border-[#27272A] hover:border-orange-500/50 transition-all bg-[#111111] shadow-sm"
      >
        {user.picture ? (
          <img src={user.picture} alt="" className="w-7 h-7 rounded-lg object-cover" referrerPolicy="no-referrer" />
        ) : (
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center text-white text-xs font-bold">
            {user.name?.charAt(0) || "U"}
          </div>
        )}
        <span className="text-sm font-medium text-gray-300 hidden sm:inline max-w-[100px] truncate">
          {user.name?.split(" ")[0] || "User"}
        </span>
        <ChevronDown className={`w-3 h-3 text-gray-500 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
      </button>

      {dropdownOpen && (
        <div className="absolute right-0 top-12 z-50 bg-[#111111] border border-[#27272A] rounded-2xl shadow-2xl min-w-[220px] overflow-hidden animate-fade-up">
          {/* User info */}
          <div className="p-4 border-b border-[#27272A] bg-[#0a0a0a]">
            <p className="text-sm font-semibold text-gray-200 truncate">{user.name}</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>

          {/* Menu items */}
          <div className="p-2">
            <button
              onClick={() => { navigate("/orders"); setDropdownOpen(false); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-300 hover:bg-[#1a1a1a] hover:text-orange-400 transition-all"
            >
              <Package className="w-4 h-4" /> My Orders
            </button>
            <button
              onClick={() => { navigate("/profile"); setDropdownOpen(false); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-300 hover:bg-[#1a1a1a] hover:text-orange-400 transition-all"
            >
              <Settings className="w-4 h-4" /> Profile & Address
            </button>
            {user.role === 'admin' && (
              <button
                onClick={() => { navigate("/admin"); setDropdownOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-300 hover:bg-[#1a1a1a] hover:text-emerald-400 transition-all font-bold mt-1 shadow-sm border border-emerald-500/20 bg-emerald-500/10"
              >
                <Package className="w-4 h-4 text-emerald-400" /> Admin Dashboard
              </button>
            )}
          </div>

          {/* Sign out */}
          <div className="p-2 border-t border-[#27272A]">
            <button
              onClick={() => { signOut(); setDropdownOpen(false); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-500/10 transition-all"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
