import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Organization() {
  const { organization, setOrganization, isAdmin } = useAuth();
  const [f, setF] = useState({ name: "", email: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    setF({ name: organization?.name || "", email: organization?.email || "" });
  }, [organization]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const o = await api.updateOrganization(f);
      setOrganization({ id: o._id, name: o.name, email: o.email });
      setMsg({ type: "ok", text: "Organisation mise à jour." });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  return (
    <>
      <header className="page-head">
        <h1>Organisation</h1>
        <p>{isAdmin ? "Modifiez les informations de votre organisation." : "Seul un administrateur peut modifier ces informations."}</p>
      </header>
      <form className="panel narrow" onSubmit={submit}>
        <label>Nom
          <input required value={f.name} disabled={!isAdmin} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </label>
        <label>Email
          <input type="email" required value={f.email} disabled={!isAdmin} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </label>
        {msg.text && <p className={msg.type === "ok" ? "ok" : "error"}>{msg.text}</p>}
        {isAdmin && <button className="btn primary">Enregistrer</button>}
      </form>
    </>
  );
}
