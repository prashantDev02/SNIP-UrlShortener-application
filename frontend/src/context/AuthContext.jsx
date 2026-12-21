import { createContext, useContext, useEffect, useState } from "react";
import api from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/user/me")
      .then((res) => setUser(res.data.user))
      .catch(() => setUser(null)) 
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post("/user/login", { email, password });
    setUser(res.data.user);
  };

  const signup = async (name, email, password) => {
    const res = await api.post("/user/signup", { name, email, password });
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post("/user/logout");
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}