import { X, Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";

export default function CartSidebar() {
  const { cart, isCartOpen, closeCart, removeFromCart, updateQuantity, cartTotal } = useApp();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!isCartOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="cart-overlay" onClick={closeCart} />

      {/* Panel */}
      <div className="cart-panel animate-slide-in-right flex flex-col bg-[#050505] border-l border-[#27272A]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#27272A] bg-[#111111]">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-gray-100" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Your Cart
            </h2>
            {cart.length > 0 && (
              <span className="w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold text-white bg-gradient-to-r from-emerald-500 to-cyan-500 shadow-md">
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </div>
          <button data-testid="cart-close-button" onClick={closeCart} className="w-8 h-8 rounded-lg flex items-center justify-center border border-[#27272A] hover:border-gray-500 transition-all bg-[#050505]">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 bg-emerald-500/10 border border-emerald-500/20">
                <ShoppingBag className="w-8 h-8 text-emerald-400" />
              </div>
              <p className="text-gray-300 text-sm">Your cart is empty</p>
              <p className="text-gray-500 text-xs mt-1">Add products to compare prices</p>
            </div>
          ) : (
            cart.map(({ product, quantity }) => (
              <div key={product.id} data-testid="cart-item" className="flex gap-3 p-3 rounded-xl border border-[#27272A] hover:border-emerald-500/30 transition-all bg-[#111111] shadow-sm">
                <div className="w-16 h-16 rounded-lg bg-white p-1 border border-[#27272A] flex shrink-0">
                  <img src={product.image} alt={product.name} className="w-full h-full object-contain mix-blend-multiply" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-emerald-400 font-medium">{product.brand}</p>
                  <p className="text-sm font-semibold text-gray-200 line-clamp-1 leading-snug" style={{ fontFamily: "'Outfit', sans-serif" }}>
                    {product.name}
                  </p>
                  <p className="text-sm font-bold text-gray-100 mt-0.5">₹{(product.price).toFixed(0)}</p>
                  {/* Qty controls */}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      data-testid="cart-qty-decrease"
                      onClick={() => updateQuantity(product.id, quantity - 1)}
                      className="w-6 h-6 rounded-md flex items-center justify-center border border-[#27272A] bg-[#050505] hover:border-emerald-500 transition-all"
                    >
                      <Minus className="w-3 h-3 text-gray-400" />
                    </button>
                    <span className="text-sm font-semibold text-gray-200 w-4 text-center">{quantity}</span>
                    <button
                      data-testid="cart-qty-increase"
                      onClick={() => updateQuantity(product.id, quantity + 1)}
                      className="w-6 h-6 rounded-md flex items-center justify-center border border-[#27272A] bg-[#050505] hover:border-emerald-500 transition-all"
                    >
                      <Plus className="w-3 h-3 text-gray-400" />
                    </button>
                    <button
                      data-testid="cart-remove-button"
                      onClick={() => removeFromCart(product.id)}
                      className="ml-auto w-6 h-6 rounded-md flex items-center justify-center bg-[#050505] hover:bg-red-500/10 border border-[#27272A] transition-all"
                    >
                      <Trash2 className="w-3 h-3 text-gray-500 hover:text-red-400" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-[#27272A] space-y-4 bg-[#111111]">
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">Estimated Total</span>
              <span className="text-xl font-black text-gray-100" style={{ fontFamily: "'Outfit', sans-serif" }}>
                ₹{cartTotal.toFixed(0)}
              </span>
            </div>
            <div className="pt-2">
                <button
                  data-testid="cart-checkout-button"
                  onClick={() => {
                    closeCart();
                    if (!isAuthenticated) {
                      navigate("/login", { state: { from: { pathname: "/checkout" } } });
                    } else {
                      navigate("/checkout");
                    }
                  }}
                  className="w-full py-4 rounded-xl text-lg font-bold text-white btn-gradient flex items-center justify-center gap-2"
                >
                  Proceed securely to Checkout ↗
                </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
