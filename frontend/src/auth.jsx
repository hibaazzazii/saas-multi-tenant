import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, getToken, setToken } from "./api.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const normUser = (u) => ({ id: u.id || u._id, name: u.name, email: u.email, role: u.role });
const normOrg = (o) => ({ id: o.id || o._id, name: o.name, email: o.email });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setOrganization(null);
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api
      .me()
      .then((d) => {
        setUser(normUser(d.user));
        setOrganization(normOrg(d.organization));
      })
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout]);

  useEffect(() => {
    window.addEventListener("auth:expired", logout);
    return () => window.removeEventListener("auth:expired", logout);
  }, [logout]);

  const startSession = async (data) => {
    setToken(data.token);
    // /me renvoie l'email de l'organisation, absent de la réponse de login
    const me = await api.me();
    setUser(normUser(me.user));
    setOrganization(normOrg(me.organization));
  };

  const login = async (body) => startSession(await api.login(body));
  const register = async (body) => startSession(await api.register(body));

  return (
    <AuthContext.Provider
      value={{ user, organization, setOrganization, loading, login, register, logout, isAdmin: user?.role === "admin" }}
    >
      {children}
    </AuthContext.Provider>
  );
}
