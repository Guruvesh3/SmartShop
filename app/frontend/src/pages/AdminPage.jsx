import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Package, TrendingUp, DollarSign, Clock, Search, ArrowRight, User as UserIcon } from "lucide-react";
import axios from "axios";
import { API } from "../lib/api";

export default function AdminPage() {
  const { token, user } = useAuth();
  const [stats, setStats] = useState({ totalRevenue: 0, orderCount: 0, pendingOrders: 0, recentOrders: [] });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${API}/admin/stats`, { headers: { Authorization: `Bearer ${token}` } });
      setStats(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchStats();
  }, [token]);

  const updateOrderStatus = async (orderId, newStatus, fulfillStatus) => {
    try {
      await axios.put(`${API}/admin/orders/${orderId}`, { 
        status: newStatus,
        fulfillmentStatus: fulfillStatus 
      }, { headers: { Authorization: `Bearer ${token}` } });
      fetchStats();
    } catch (err) {
      alert("Failed to update order");
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="flex justify-center items-center h-screen bg-[#050505]">
        <p className="text-red-500 font-bold">Access Denied: Admin Privileges Required.</p>
      </div>
    )
  }

  return (
    <main className="bg-[#050505] min-h-screen pb-20 pt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <h1 className="text-3xl font-black text-white" style={{ fontFamily: "'Outfit', sans-serif" }}>Admin Dashboard</h1>
          <p className="text-gray-400">Manage orders, fulfillment, and track Dropship revenue.</p>
        </div>

        {/* STATS TICKERS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#111111] p-6 rounded-2xl border border-[#27272A] flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400 mb-1">Total Revenue</p>
              <h2 className="text-3xl font-bold text-white">₹{stats.totalRevenue.toLocaleString()}</h2>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl"><DollarSign className="text-emerald-400 w-6 h-6"/></div>
          </div>
          <div className="bg-[#111111] p-6 rounded-2xl border border-[#27272A] flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400 mb-1">Total Orders</p>
              <h2 className="text-3xl font-bold text-white">{stats.orderCount}</h2>
            </div>
            <div className="p-3 bg-orange-500/10 rounded-xl"><Package className="text-orange-400 w-6 h-6"/></div>
          </div>
          <div className="bg-[#111111] p-6 rounded-2xl border border-[#27272A] flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400 mb-1">Pending Fulfillment</p>
              <h2 className="text-3xl font-bold text-white">{stats.pendingOrders}</h2>
            </div>
            <div className="p-3 bg-cyan-500/10 rounded-xl"><Clock className="text-cyan-400 w-6 h-6"/></div>
          </div>
        </div>

        {/* RECENT ORDERS TABLE */}
        <div className="bg-[#111111] rounded-2xl border border-[#27272A] overflow-hidden">
          <div className="p-6 border-b border-[#27272A] flex justify-between items-center">
            <h2 className="text-xl font-bold text-white">Recent Orders</h2>
            <button className="text-sm text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1">View All <ArrowRight className="w-4 h-4"/></button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0a0a0a] border-b border-[#27272A] text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-6 py-4 font-semibold">Order ID</th>
                  <th className="px-6 py-4 font-semibold">Customer</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Total</th>
                  <th className="px-6 py-4 font-semibold">Payment</th>
                  <th className="px-6 py-4 font-semibold">Fulfillment</th>
                  <th className="px-6 py-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {loading ? (
                  <tr><td colSpan="7" className="p-8 text-center text-gray-500 animate-pulse">Loading orders...</td></tr>
                ) : stats.recentOrders.length === 0 ? (
                  <tr><td colSpan="7" className="p-8 text-center text-gray-500">No orders yet.</td></tr>
                ) : (
                  stats.recentOrders.map(order => (
                    <tr key={order.orderId} className="hover:bg-[#1a1a1a] transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-300">{order.orderId}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{order.guestEmail || "Guest"}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-200">₹{order.total}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${order.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : order.status === 'pending' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' : 'bg-gray-800 text-gray-400'}`}>
                          {order.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${order.fulfillmentStatus === 'fulfilled' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : order.fulfillmentStatus === 'processing' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' : 'bg-gray-800 text-gray-400'}`}>
                          {order.fulfillmentStatus.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {order.status === 'paid' && order.fulfillmentStatus !== 'fulfilled' && (
                          <button 
                            onClick={() => updateOrderStatus(order.orderId, 'shipped', 'fulfilled')}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
                          >
                            Mark Shipped
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
