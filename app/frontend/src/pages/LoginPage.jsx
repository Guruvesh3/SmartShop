import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import { User, Mail, Lock, CheckCircle, AlertCircle, ChevronLeft } from "lucide-react";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, signInWithGoogle, login, register, loading } = useAuth();
  
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");

  // Redirect if already authenticated
  const from = location.state?.from?.pathname || "/";
  const singleItem = location.state?.singleItem || null;
  
  useEffect(() => {
    if (!loading && isAuthenticated) {
      if (singleItem) {
        navigate(from, { state: { singleItem }, replace: true });
      } else {
        navigate(from, { replace: true });
      }
    }
  }, [isAuthenticated, loading, navigate, from, singleItem]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatus("loading");

    try {
      if (isRegister) {
        await register(form.name, form.email, form.password);
      } else {
        await login(form.email, form.password);
      }
      // Redirect happens automatically due to useEffect above
    } catch (err) {
      setError(err.response?.data?.error || "Authentication failed. Please try again.");
      setStatus("error");
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setError("");
      setStatus("loading");
      await signInWithGoogle(credentialResponse.credential);
    } catch (err) {
      setError("Google sign-in failed. Please try again.");
      setStatus("error");
    }
  };

  return (
    <main className="bg-[#050505] min-h-screen py-10 flex flex-col justify-center relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-orange-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-md w-full mx-auto px-4 sm:px-6 relative z-10">
        <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-300 transition-colors flex items-center gap-1 mb-8 text-sm">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>

        <div className="bg-[#111111] rounded-3xl border border-[#27272A] p-8 shadow-2xl animate-fade-up">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-black text-white mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
              {isRegister ? "Create an account" : "Welcome back"}
            </h1>
            <p className="text-sm text-gray-400">
              {isRegister ? "Sign up to track orders, save items and checkout faster." : "Sign in to your account to continue shopping."}
            </p>
          </div>

          {error && (
            <div className="mb-6 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <div className="flex justify-center mb-6">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => { setError("Google Sign-In was cancelled or failed"); setStatus("error"); }}
              theme="filled_black"
              shape="pill"
              size="large"
              text={isRegister ? "signup_with" : "continue_with"}
              width="320"
            />
          </div>

          <div className="relative flex items-center py-5">
            <div className="flex-grow border-t border-[#27272A]"></div>
            <span className="flex-shrink-0 mx-4 text-xs font-semibold text-gray-500 uppercase tracking-widest">or</span>
            <div className="flex-grow border-t border-[#27272A]"></div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full bg-[#050505] border border-[#27272A] rounded-xl pl-10 pr-4 py-3 text-gray-200 focus:outline-none focus:border-orange-500 text-sm placeholder:text-gray-600"
                    placeholder="John Doe"
                  />
                </div>
              </div>
            )}
            
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-[#050505] border border-[#27272A] rounded-xl pl-10 pr-4 py-3 text-gray-200 focus:outline-none focus:border-orange-500 text-sm placeholder:text-gray-600"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  required
                  type="password"
                  minLength="6"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-[#050505] border border-[#27272A] rounded-xl pl-10 pr-4 py-3 text-gray-200 focus:outline-none focus:border-orange-500 text-sm placeholder:text-gray-600"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={status === "loading"}
              className={`w-full py-3.5 rounded-xl font-bold text-white text-sm btn-gradient flex justify-center items-center gap-2 mt-2 ${status === 'loading' ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {status === "loading" ? "Processing..." : (isRegister ? "Create Account" : "Sign In")}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-400">
            {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              onClick={() => { setIsRegister(!isRegister); setError(""); }}
              className="text-orange-400 font-semibold hover:text-orange-300 transition-colors"
            >
              {isRegister ? "Sign In" : "Register"}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
