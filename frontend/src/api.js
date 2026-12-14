const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const TOKEN_KEY = "token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) =>
  t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY);

// Aucun organizationId n'est jamais envoyé : le serveur le déduit du token.
async function request(path, { method = "GET", body, query } = {}) {
  const qs = query
    ? "?" + new URLSearchParams(Object.entries(query).filter(([, v]) => v)).toString()
    : "";
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}${qs}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error("Serveur injoignable. Vérifiez que le backend tourne sur " + API_URL);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      setToken(null);
      window.dispatchEvent(new Event("auth:expired"));
    }
    const err = new Error(data.message || "Erreur " + res.status);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  login: (b) => request("/auth/login", { method: "POST", body: b }),
  register: (b) => request("/auth/register-organization", { method: "POST", body: b }),
  me: () => request("/auth/me"),

  organization: () => request("/organization"),
  updateOrganization: (b) => request("/organization", { method: "PUT", body: b }),

  stats: () => request("/stats"),

  tickets: (query) => request("/tickets", { query }),
  createTicket: (b) => request("/tickets", { method: "POST", body: b }),
  updateTicket: (id, b) => request(`/tickets/${id}`, { method: "PUT", body: b }),
  deleteTicket: (id) => request(`/tickets/${id}`, { method: "DELETE" }),

  users: () => request("/users"),
  createUser: (b) => request("/users", { method: "POST", body: b }),
  updateUser: (id, b) => request(`/users/${id}`, { method: "PUT", body: b }),
  deleteUser: (id) => request(`/users/${id}`, { method: "DELETE" })
};
