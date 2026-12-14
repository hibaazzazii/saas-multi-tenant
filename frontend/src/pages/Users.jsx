import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import Modal from "../components/Modal.jsx";
import { ROLE, fmtDate } from "../labels.js";

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    api.users().then(setUsers).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const remove = async (u) => {
    if (!window.confirm(`Supprimer ${u.name} ? Ses tickets sont conservés.`)) return;
    try { await api.deleteUser(u._id); load(); } catch (e) { setError(e.message); }
  };

  return (
    <>
      <header className="page-head row">
        <div>
          <h1>Utilisateurs</h1>
          <p>{users.length} membre{users.length > 1 ? "s" : ""} dans votre organisation</p>
        </div>
        <button className="btn primary" onClick={() => setEditing({})}>Ajouter un utilisateur</button>
      </header>

      {error && <p className="error">{error}</p>}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Ajouté le</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td><strong>{u.name}</strong>{u._id === me.id && <span className="muted"> (vous)</span>}</td>
                <td>{u.email}</td>
                <td><span className={`badge role-${u.role}`}>{ROLE[u.role]}</span></td>
                <td>{fmtDate(u.createdAt)}</td>
                <td className="actions">
                  <button className="btn ghost sm" onClick={() => setEditing(u)}>Modifier</button>
                  {u._id !== me.id && (
                    <button className="btn danger sm" onClick={() => remove(u)}>Supprimer</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <UserForm user={editing} isSelf={editing._id === me.id} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }} />
      )}
    </>
  );
}

function UserForm({ user, isSelf, onClose, onSaved }) {
  const isNew = !user._id;
  const [f, setF] = useState({
    name: user.name || "", email: user.email || "", role: user.role || "user", password: ""
  });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const body = { ...f };
    if (!isNew && !body.password) delete body.password;
    try {
      await (isNew ? api.createUser(body) : api.updateUser(user._id, body));
      onSaved();
    } catch (err) { setError(err.message); }
  };

  return (
    <Modal title={isNew ? "Ajouter un utilisateur" : "Modifier l'utilisateur"} onClose={onClose}>
      <form onSubmit={submit}>
        <label>Nom<input required value={f.name} onChange={set("name")} autoFocus /></label>
        <label>Email<input type="email" required value={f.email} onChange={set("email")} /></label>
        <label>{isNew ? "Mot de passe" : "Nouveau mot de passe (facultatif)"}
          <input type="password" required={isNew} minLength={8} value={f.password}
            onChange={set("password")} autoComplete="new-password" />
        </label>
        <label>Rôle
          <select value={f.role} onChange={set("role")} disabled={isSelf}>
            {Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Annuler</button>
          <button className="btn primary">{isNew ? "Ajouter" : "Enregistrer"}</button>
        </div>
      </form>
    </Modal>
  );
}
