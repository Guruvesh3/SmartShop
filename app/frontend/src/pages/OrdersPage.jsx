import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import { API } from "../lib/api";
import {
  Package, ChevronLeft, Clock, CheckCircle, Truck, XCircle, Download,
  ExternalLink, ShoppingBag, CreditCard, MapPin, Calendar, ArrowRight
} from "lucide-react";
import jsPDF from "jspdf";
import "jspdf-autotable";

const STATUS_CONFIG = {
  pending:    { label: "Pending",    color: "#EAB308", bg: "rgba(234,179,8,0.08)",   border: "rgba(234,179,8,0.2)",   Icon: Clock },
  paid:       { label: "Paid",       color: "#10B981", bg: "rgba(16,185,129,0.08)",  border: "rgba(16,185,129,0.2)",  Icon: CheckCircle },
  processing: { label: "Processing", color: "#3B82F6", bg: "rgba(59,130,246,0.08)",  border: "rgba(59,130,246,0.2)",  Icon: Package },
  shipped:    { label: "Shipped",    color: "#8B5CF6", bg: "rgba(139,92,246,0.08)",  border: "rgba(139,92,246,0.2)",  Icon: Truck },
  delivered:  { label: "Delivered",  color: "#10B981", bg: "rgba(16,185,129,0.08)",  border: "rgba(16,185,129,0.2)",  Icon: CheckCircle },
  cancelled:  { label: "Cancelled",  color: "#EF4444", bg: "rgba(239,68,68,0.08)",   border: "rgba(239,68,68,0.2)",   Icon: XCircle },
};

function OrderCard({ order }) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const StatusIcon = status.Icon;
  const date = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
  const time = new Date(order.createdAt).toLocaleTimeString("en-IN", {
    hour: "2-digit", minute: "2-digit",
  });

  const handleDownloadInvoice = async () => {
    try {
      const token = localStorage.getItem("smartshop_token");
      const res = await axios.get(`${API}/orders/${order.orderId}/invoice`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const inv = res.data;

      const doc = new jsPDF();
      doc.setFont("helvetica");

      // Header
      doc.setTextColor(255, 107, 0); // Orange
      doc.setFontSize(22);
      doc.setFont("helvetica", "bold");
      doc.text("SmartShop", 14, 20);

      doc.setTextColor(100);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Invoice: ${inv.invoiceNumber}`, 14, 28);
      doc.text(`Date: ${new Date(inv.date).toLocaleDateString("en-IN")}`, 14, 34);
      if (inv.stripeChargeId || inv.stripePaymentIntentId) doc.text(`Txn: ${inv.stripeChargeId || inv.stripePaymentIntentId}`, 14, 40);

      // Customer Info
      doc.setTextColor(0);
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Billed To:", 130, 20);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      doc.text(inv.customer.name, 130, 26);
      doc.text(inv.customer.email, 130, 32);
      
      // AutoTable
      const tableData = inv.items.map(item => [
        item.name,
        item.quantity.toString(),
        `Rs. ${item.price?.toFixed(0)}`,
        `Rs. ${(item.price * item.quantity).toFixed(0)}`
      ]);

      doc.autoTable({
        startY: 55,
        head: [["Item Description", "Qty", "Unit Price", "Total"]],
        body: tableData,
        theme: "striped",
        headStyles: { fillColor: [20, 20, 20] },
      });

      // Total Line
      const finalY = doc.lastAutoTable.finalY + 10;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.text(`Total Amount: Rs. ${inv.total?.toFixed(0)}`, 130, finalY);

      // Footer
      doc.setTextColor(150);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Thank you for shopping with SmartShop!", 14, finalY + 30);
      doc.text("This is an electronically generated invoice.", 14, finalY + 36);
      
      doc.save(`SmartShop_Invoice_${inv.invoiceNumber}.pdf`);
    } catch (err) {
      console.error("Invoice download failed:", err);
    }
  };

  return (
    <div className="bg-[#111111] rounded-2xl border border-[#27272A] overflow-hidden hover:border-[#3a3a3a] transition-all">
      {/* Order Header */}
      <div
        className="p-5 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: status.bg, border: `1px solid ${status.border}` }}>
              <StatusIcon className="w-5 h-5" style={{ color: status.color }} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-200 font-['Outfit']">{order.orderId}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <Calendar className="w-3 h-3 text-gray-500" />
                <span className="text-xs text-gray-500">{date} at {time}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="px-3 py-1 rounded-full text-xs font-bold"
              style={{ color: status.color, background: status.bg, border: `1px solid ${status.border}` }}
            >
              {status.label}
            </span>
            <span className="text-lg font-black text-gray-200 font-['Outfit']">₹{order.total?.toFixed(0)}</span>
            <ArrowRight className={`w-4 h-4 text-gray-500 transition-transform ${expanded ? "rotate-90" : ""}`} />
          </div>
        </div>

        {/* Item previews */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {order.items?.slice(0, 4).map((item, i) => (
            <div
              key={i}
              className="w-12 h-12 rounded-lg bg-white border border-[#27272A] flex-shrink-0 p-1"
            >
              <img src={item.image} alt="" className="w-full h-full object-contain mix-blend-multiply" />
            </div>
          ))}
          {order.items?.length > 4 && (
            <div className="w-12 h-12 rounded-lg bg-[#050505] border border-[#27272A] flex-shrink-0 flex items-center justify-center">
              <span className="text-xs font-bold text-gray-500">+{order.items.length - 4}</span>
            </div>
          )}
        </div>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="border-t border-[#27272A] animate-fade-up">
          {/* Items List */}
          <div className="p-5 space-y-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
              <ShoppingBag className="w-3 h-3" /> Order Items
            </p>
            {order.items?.map((item, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-[#050505] border border-[#1a1a1a]">
                <div className="w-14 h-14 rounded-lg bg-white border border-[#27272A] p-1 flex-shrink-0">
                  <img src={item.image} alt="" className="w-full h-full object-contain mix-blend-multiply" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-200 line-clamp-1">{item.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Qty: {item.quantity} · Seller: {item.seller}</p>
                </div>
                <span className="text-sm font-bold text-gray-200">₹{(item.price * item.quantity).toFixed(0)}</span>
              </div>
            ))}
          </div>

          {/* Shipping & Payment */}
          <div className="grid sm:grid-cols-2 gap-4 px-5 pb-5">
            {/* Shipping */}
            <div className="p-4 rounded-xl bg-[#050505] border border-[#1a1a1a]">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <MapPin className="w-3 h-3" /> Shipping
              </p>
              <p className="text-sm text-gray-300">{order.shippingName}</p>
              <p className="text-xs text-gray-500">{order.shippingAddress}</p>
              <p className="text-xs text-gray-500">{order.shippingCity} {order.shippingZip}</p>
            </div>

            {/* Payment */}
            <div className="p-4 rounded-xl bg-[#050505] border border-[#1a1a1a]">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <CreditCard className="w-3 h-3" /> Payment
              </p>
              {order.stripeChargeId ? (
                <p className="text-xs font-mono text-gray-400 break-all">{order.stripeChargeId}</p>
              ) : order.stripePaymentIntentId ? (
                <p className="text-xs font-mono text-gray-400 break-all">{order.stripePaymentIntentId}</p>
              ) : (
                <p className="text-xs text-gray-500">Payment pending</p>
              )}
              {order.paidAt && (
                <p className="text-xs text-emerald-400 mt-1">Paid on {new Date(order.paidAt).toLocaleDateString("en-IN")}</p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 px-5 pb-5">
            {order.trackingUrl && (
              <a
                href={order.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#050505] border border-[#27272A] hover:border-orange-500/50 text-sm font-medium text-orange-400 transition-all"
              >
                <Truck className="w-4 h-4" /> Track Package <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <button
              onClick={handleDownloadInvoice}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#050505] border border-[#27272A] hover:border-emerald-500/50 text-sm font-medium text-emerald-400 transition-all"
            >
              <Download className="w-4 h-4" /> Download Invoice
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const { isAuthenticated, token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) { setLoading(false); return; }
    axios.get(`${API}/orders`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => { setOrders(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [isAuthenticated, token]);

  if (!isAuthenticated) {
    return (
      <main className="flex items-center justify-center bg-[#050505] min-h-screen p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 rounded-3xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mx-auto mb-6">
            <Package className="w-10 h-10 text-orange-400" />
          </div>
          <h2 className="text-2xl font-black text-gray-100 mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
            Sign in to view orders
          </h2>
          <p className="text-gray-400 text-sm mb-6">
            Sign in with your Google account to access your order history, track packages, and download invoices.
          </p>
          <button onClick={() => navigate("/")} className="px-6 py-3 rounded-xl btn-gradient font-semibold text-sm">
            Go Home
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-[#050505] min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2 text-sm text-gray-500">
          <button onClick={() => navigate("/")} className="hover:text-gray-200 transition-colors flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" /> Home
          </button>
          <span>/</span>
          <span className="text-gray-300 font-medium">Orders</span>
        </div>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-gray-100" style={{ fontFamily: "'Outfit', sans-serif" }}>
              My Orders
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              {orders.length} {orders.length === 1 ? "order" : "orders"} placed
            </p>
          </div>
        </div>

        {/* Orders */}
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton h-28 rounded-2xl" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-[#111111] border border-[#27272A] flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-8 h-8 text-gray-500" />
            </div>
            <p className="text-gray-300 text-lg font-semibold mb-1">No orders yet</p>
            <p className="text-gray-500 text-sm mb-6">Your order history will appear here after your first purchase.</p>
            <button onClick={() => navigate("/")} className="px-6 py-3 rounded-xl btn-gradient font-semibold text-sm">
              Start Shopping
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map(order => (
              <OrderCard key={order.orderId || order._id} order={order} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
