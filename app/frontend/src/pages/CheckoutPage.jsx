import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { CheckCircle, MapPin, Search, Package, CreditCard, Shield } from "lucide-react";
import axios from "axios";
import { API } from "../lib/api";

const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_placeholder';

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const CheckoutForm = ({ checkoutCart, checkoutTotal, onComplete }) => {
  const { user, token, isAuthenticated, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", city: "", zip: "" });
  const [status, setStatus] = useState("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [saveAddress, setSaveAddress] = useState(true);

  // Auto-fill from saved profile
  useEffect(() => {
    if (isAuthenticated && user) {
      setForm(prev => ({
        name:    user.shipping?.name || user.name || prev.name,
        email:   user.email || prev.email,
        address: user.shipping?.address || prev.address,
        city:    user.shipping?.city || prev.city,
        zip:     user.shipping?.zip || prev.zip,
      }));
    }
  }, [isAuthenticated, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("processing");
    setErrorMsg("");

    try {
      // 1. Create order on backend first
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const orderRes = await axios.post(`${API}/checkout`, {
        items: checkoutCart.map(c => ({
          ...c.product,
          quantity: c.quantity,
        })),
        userDetails: form,
      }, { headers });

      const orderId = orderRes.data.orderId;

      // 2. Create order in Razorpay
      const rzpOrderRes = await axios.post(`${API}/razorpay/create-order`, {
        amount: checkoutTotal,
        orderId,
      }, { headers });

      const rzpOrder = rzpOrderRes.data;

      // 3. Load Razorpay script
      const res = await loadRazorpayScript();
      if (!res) throw new Error("Razorpay SDK failed to load. Please check your internet connection.");

      const options = {
        key: RAZORPAY_KEY,
        amount: rzpOrder.amount, // in paise
        currency: rzpOrder.currency,
        name: "SmartShop",
        description: "Secure Checkout",
        order_id: rzpOrder.id,
        handler: async function (response) {
          // On Success
          if (isAuthenticated && saveAddress) {
            await updateProfile({
              name: form.name,
              address: form.address,
              city: form.city,
              zip: form.zip,
            });
          }
          // The modal will close automatically, we update parent component state:
          onComplete({ ...orderRes.data, orderId, paymentId: response.razorpay_payment_id });
        },
        prefill: {
          name: form.name,
          email: form.email,
          contact: form.phone,
        },
        theme: { color: "#10B981" }
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.on("payment.failed", function (response) {
        console.error(response.error);
        setErrorMsg(response.error.description || "Payment failed");
        setStatus("idle");
      });

      paymentObject.open();

      // UI rests back to idle while user interacts with the modal overlay
      setStatus("idle");
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || "Payment initiation failed");
      setStatus("idle");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Logged-in indicator */}
      {isAuthenticated && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
          <Shield className="w-4 h-4 text-emerald-400" />
          <span className="text-sm text-emerald-400 font-medium">
            Signed in as {user.name} — shipping details auto-filled
          </span>
        </div>
      )}

      <div className="bg-[#111111] p-6 rounded-2xl border border-[#27272A] shadow-sm">
        <h2 className="text-lg font-bold text-gray-100 mb-4 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-emerald-500" /> Shipping Details
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Full Name</label>
            <input required type="text" value={form.name} onChange={e=>setForm({...form, name: e.target.value})} className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-emerald-500" placeholder="John Doe" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Email Address</label>
            <input required type="email" value={form.email} onChange={e=>setForm({...form, email: e.target.value})} className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-emerald-500" placeholder="john@example.com" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Phone Number</label>
            <input required type="tel" value={form.phone} onChange={e=>setForm({...form, phone: e.target.value})} className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-emerald-500" placeholder="9876543210" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Full Address</label>
            <input required type="text" value={form.address} onChange={e=>setForm({...form, address: e.target.value})} className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-emerald-500" placeholder="123 SmartShop Ave..." />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">City</label>
            <input required type="text" value={form.city} onChange={e=>setForm({...form, city: e.target.value})} className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-emerald-500" placeholder="Mumbai" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Zip Code</label>
            <input required type="text" value={form.zip} onChange={e=>setForm({...form, zip: e.target.value})} className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-emerald-500" placeholder="400001" />
          </div>
        </div>

        {/* Save address checkbox */}
        {isAuthenticated && (
          <label className="flex items-center gap-2 mt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={saveAddress}
              onChange={(e) => setSaveAddress(e.target.checked)}
              className="w-4 h-4 rounded accent-emerald-500"
            />
            <span className="text-xs text-gray-400">Save this address for future orders</span>
          </label>
        )}
      </div>

      <div className="bg-[#111111] p-6 rounded-2xl border border-[#27272A] shadow-sm">
        <h2 className="text-lg font-bold text-gray-100 mb-4 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-emerald-400" /> Secure Payment via Razorpay
        </h2>
        <p className="text-sm text-gray-400 mb-2">You will be securely redirected to the Razorpay payment gateway to complete your purchase using Cards, UPI, Netbanking, or Wallets.</p>
      </div>

      {errorMsg && <p className="text-red-500 text-sm">{errorMsg}</p>}
      <button
        type="submit"
        disabled={status === "processing"}
        className={`w-full py-4 rounded-2xl font-bold text-white text-lg btn-gradient flex justify-center items-center gap-2 ${status === 'processing' ? 'opacity-70 cursor-not-allowed' : ''}`}
      >
        {status === "processing" ? (
          <><Search className="w-5 h-5 animate-spin" /> Processing Payment...</>
        ) : (
          `Pay ₹${checkoutTotal.toFixed(0)}`
        )}
      </button>
    </form>
  )
}

export default function CheckoutPage() {
  const { cart, cartTotal, clearCart } = useApp();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const singleItem = location.state?.singleItem;
  const checkoutCart = singleItem ? [{ product: singleItem, quantity: 1 }] : cart;
  const checkoutTotal = singleItem ? singleItem.price : cartTotal;

  const [status, setStatus] = useState("idle");
  const [orderInfo, setOrderInfo] = useState(null);

  if (checkoutCart.length === 0 && status !== "success") {
    return (
      <main className="flex items-center justify-center p-4 bg-[#050505] min-h-screen">
        <div className="text-center">
          <p className="text-gray-400 text-lg mb-4">Your cart is empty.</p>
          <button onClick={() => navigate("/")} className="px-6 py-2.5 rounded-xl btn-gradient font-semibold">
            Let's go shopping
          </button>
        </div>
      </main>
    );
  }

  if (status === "success") {
    return (
      <main className="flex items-center justify-center p-4 py-20 bg-[#050505] min-h-screen">
        <div className="max-w-md w-full bg-[#111111] rounded-3xl p-8 border border-[#27272A] text-center relative overflow-hidden shadow-lg">
          <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-emerald-500 to-cyan-500" />
          <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/20">
            <CheckCircle className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-100 mb-2">Order Confirmed!</h2>
          <p className="text-gray-400 text-sm mb-6">Your payment was processed successfully via Razorpay.</p>
          <div className="bg-[#050505] rounded-xl p-4 text-left mb-6 border border-[#27272A]">
            <p className="text-xs text-gray-500 mb-1">Order ID</p>
            <p className="text-sm font-mono text-gray-300 font-medium">{orderInfo?.orderId}</p>
          </div>

          <div className="flex gap-3">
            {isAuthenticated && (
              <button onClick={() => navigate("/orders")} className="flex-1 py-4 rounded-xl text-sm font-bold border border-[#27272A] text-gray-300 hover:border-orange-500/50 hover:text-orange-400 transition-all flex items-center justify-center gap-2">
                <Package className="w-4 h-4" /> View Orders
              </button>
            )}
            <button onClick={() => navigate("/")} className="flex-1 py-4 rounded-xl text-sm font-bold btn-gradient">
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-[#050505] min-h-screen py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 mb-8 text-sm text-gray-500">
          <button onClick={() => navigate(-1)} className="hover:text-gray-200 transition-colors">Back</button>
          <span>/</span>
          <span className="text-gray-300 font-medium">Checkout</span>
        </div>

        <div className="grid lg:grid-cols-12 gap-12">
          {/* Checkout Form */}
          <div className="lg:col-span-7">
            <h1 className="text-3xl font-black text-gray-100 mb-8" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Secure Checkout
            </h1>
            <CheckoutForm checkoutCart={checkoutCart} checkoutTotal={checkoutTotal} onComplete={(data) => { setOrderInfo(data); setStatus("success"); if (!singleItem) clearCart(); }} />
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-[#111111] rounded-2xl border border-[#27272A] shadow-sm p-6 sticky top-24">
              <h2 className="text-lg font-bold text-gray-100 mb-6">Order Summary</h2>
              <div className="space-y-4 mb-6 max-h-96 overflow-y-auto pr-2">
                {checkoutCart.map(({ product, quantity }) => (
                  <div key={product.id} className="flex gap-4">
                    <div className="w-16 h-16 rounded-xl bg-white p-1 border border-[#27272A] flex shrink-0">
                      <img src={product.image} className="w-full h-full object-contain rounded-lg flex-shrink-0 mix-blend-multiply" alt="" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-200 line-clamp-1">{product.name}</p>
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-xs text-gray-500">Qty: {quantity}</span>
                        <span className="text-sm font-bold text-gray-200">₹{(product.price * quantity).toFixed(0)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#27272A] pt-4 space-y-3">
                <div className="flex justify-between text-sm text-gray-400">
                  <span>Subtotal</span>
                  <span>₹{checkoutTotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-sm text-emerald-400">
                  <span>Delivery</span>
                  <span>Free</span>
                </div>
                <div className="pt-4 border-t border-[#27272A] mt-4 flex justify-between items-center">
                  <span className="text-gray-200 font-bold">Total</span>
                  <span className="text-2xl font-black text-white" style={{ fontFamily: "'Outfit', sans-serif" }}>₹{checkoutTotal.toFixed(0)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
