import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ChevronLeft, MapPin, CheckCircle, User, Mail, Shield } from "lucide-react";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: "", address: "", city: "", zip: "" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user?.shipping) {
      setForm({
        name:    user.shipping.name || user.name || "",
        address: user.shipping.address || "",
        city:    user.shipping.city || "",
        zip:     user.shipping.zip || "",
      });
    }
  }, [user]);

  if (!isAuthenticated) {
    return (
      <main className="flex items-center justify-center bg-[#050505] min-h-screen p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 rounded-3xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mx-auto mb-6">
            <User className="w-10 h-10 text-orange-400" />
          </div>
          <h2 className="text-2xl font-black text-gray-100 mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
            Sign in to view profile
          </h2>
          <p className="text-gray-400 text-sm mb-6">
            Sign in with your Google account to manage your profile and saved addresses.
          </p>
          <button onClick={() => navigate("/")} className="px-6 py-3 rounded-xl btn-gradient font-semibold text-sm">
            Go Home
          </button>
        </div>
      </main>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    await updateProfile(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <main className="bg-[#050505] min-h-screen py-10">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-8 text-sm text-gray-500">
          <button onClick={() => navigate("/")} className="hover:text-gray-200 transition-colors flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" /> Home
          </button>
          <span>/</span>
          <span className="text-gray-300 font-medium">Profile</span>
        </div>

        <h1 className="text-3xl font-black text-gray-100 mb-8" style={{ fontFamily: "'Outfit', sans-serif" }}>
          My Profile
        </h1>

        {/* Account Info */}
        <div className="bg-[#111111] rounded-2xl border border-[#27272A] p-6 mb-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4" /> Google Account
          </h2>
          <div className="flex items-center gap-4">
            {user.picture ? (
              <img src={user.picture} alt="" className="w-16 h-16 rounded-2xl object-cover border border-[#27272A]" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center text-white text-2xl font-bold">
                {user.name?.charAt(0)}
              </div>
            )}
            <div>
              <p className="text-lg font-bold text-gray-200" style={{ fontFamily: "'Outfit', sans-serif" }}>{user.name}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <Mail className="w-3 h-3 text-gray-500" />
                <p className="text-sm text-gray-400">{user.email}</p>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <CheckCircle className="w-3 h-3 text-emerald-500" />
                <p className="text-xs text-emerald-400 font-medium">Verified with Google</p>
              </div>
            </div>
          </div>
        </div>

        {/* Saved Shipping Address */}
        <form onSubmit={handleSave} className="bg-[#111111] rounded-2xl border border-[#27272A] p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
            <MapPin className="w-4 h-4" /> Default Shipping Address
          </h2>
          <p className="text-xs text-gray-500 mb-6">This address will be auto-filled on checkout.</p>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-orange-500 text-sm"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Full Address</label>
              <input
                type="text"
                value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })}
                className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-orange-500 text-sm"
                placeholder="123 SmartShop Ave, Floor 2..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">City</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={e => setForm({ ...form, city: e.target.value })}
                  className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-orange-500 text-sm"
                  placeholder="Mumbai"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Zip Code</label>
                <input
                  type="text"
                  value={form.zip}
                  onChange={e => setForm({ ...form, zip: e.target.value })}
                  className="w-full bg-[#050505] border border-[#27272A] rounded-xl px-4 py-3 text-gray-200 focus:outline-none focus:border-orange-500 text-sm"
                  placeholder="400001"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-6 py-3.5 rounded-xl font-bold text-white btn-gradient text-sm flex items-center justify-center gap-2"
          >
            {saved ? (
              <>
                <CheckCircle className="w-4 h-4" /> Saved!
              </>
            ) : (
              "Save Shipping Address"
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
