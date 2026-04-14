import { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";
import { API } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("smartshop_token") || null);
  const [loading, setLoading] = useState(true);

  // Build auth header
  const authHeaders = useCallback(() => {
    if (!token) return {};
    return { Authorization: `Bearer ${token}` };
  }, [token]);

  // On mount, restore session
  useEffect(() => {
    if (token) {
      axios.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => { setUser(r.data); setLoading(false); })
        .catch(() => {
          // Token expired or invalid
          localStorage.removeItem("smartshop_token");
          setToken(null);
          setUser(null);
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []); // eslint-disable-line

  // Google Sign-In handler
  const signInWithGoogle = useCallback(async (credential) => {
    try {
      const res = await axios.post(`${API}/auth/google`, { credential });
      const { token: newToken, user: userData } = res.data;
      setToken(newToken);
      setUser(userData);
      localStorage.setItem("smartshop_token", newToken);
      return userData;
    } catch (err) {
      console.error("Google Sign-In failed:", err);
      throw err;
    }
  }, []);

  // Email/Password login
  const login = useCallback(async (email, password) => {
    const res = await axios.post(`${API}/auth/login`, { email, password });
    const { token: newToken, user: userData } = res.data;
    setToken(newToken);
    setUser(userData);
    localStorage.setItem("smartshop_token", newToken);
    return userData;
  }, []);

  // Email/Password registration
  const register = useCallback(async (name, email, password) => {
    const res = await axios.post(`${API}/auth/register`, { name, email, password });
    const { token: newToken, user: userData } = res.data;
    setToken(newToken);
    setUser(userData);
    localStorage.setItem("smartshop_token", newToken);
    return userData;
  }, []);

  // Sign out
  const signOut = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("smartshop_token");
  }, []);

  // Update shipping / profile
  const updateProfile = useCallback(async (shipping) => {
    if (!token) return;
    try {
      const res = await axios.put(`${API}/auth/profile`, { shipping }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(prev => ({ ...prev, shipping: res.data.shipping || shipping }));
    } catch (err) {
      console.error("Profile update failed:", err);
    }
  }, [token]);

  // Sync cart to server
  const syncCart = useCallback(async (cart) => {
    if (!token) return;
    try {
      await axios.put(`${API}/auth/cart`, {
        cart: cart.map(item => ({
          productId: item.product.id,
          productData: item.product,
          quantity: item.quantity,
        }))
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error("Cart sync failed:", err);
    }
  }, [token]);

  // Sync wishlist to server
  const syncWishlist = useCallback(async (wishlistIds) => {
    if (!token) return;
    try {
      await axios.put(`${API}/auth/wishlist`, {
        wishlist: wishlistIds
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error("Wishlist sync failed:", err);
    }
  }, [token]);

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      isAuthenticated: !!user,
      signInWithGoogle,
      login,
      register,
      signOut,
      updateProfile,
      syncCart,
      syncWishlist,
      authHeaders,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
