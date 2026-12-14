import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import Modal from "../components/Modal.jsx";
import Badge from "../components/Badge.jsx";
import { STATUS, PRIORITY, fmtDate } from "../labels.js";

const EMPTY = { title: "", description: "", status: "open", priority: "medium" };

export default function Tickets() {
  const { user, isAdmin } = useAuth();
  const [data, setData] = useState({ tickets: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ status: "", priority: "" });
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | {} (nouveau) | ticket

  const load = useCallback(() => {
    setLoading(true);
    api
      .tickets({ ...filters, page, limit: 10 })
      .then((d) => { setData(d); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(load, [load]);

  const canModify = (t) => isAdmin || t.createdBy?._id === user.id;

  const remove = async (t) => {
    if (!window.confirm(`Supprimer le ticket « ${t.title} » ?`)) return;
    try { await api.deleteTicket(t._id); load(); } catch (e) { setError(e.message); }
  };

  const changeStatus = async (t, status) => {
    try { await api.updateTicket(t._id, { status }); load(); } catch (e) { setError(e.message); }
  };

  const onFilter = (k) => (e) => { setFilters({ ...filters, [k]: e.target.value }); setPage(1); };

  return (
    <>
      <header className="page-head row">
        <div>
          <h1>Tickets</h1>
          <p>{data.total} ticket{data.total > 1 ? "s" : ""} dans votre organisation</p>
        </div>
        <button className="btn primary" onClick={() => setEditing({})}>Nouveau ticket</button>
      </header>

      <div className="filters">
        <select value={filters.status} onChange={onFilter("status")} aria-label="Filtrer par statut">
          <option value="">Tous les statuts</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={filters.priority} onChange={onFilter("priority")} aria-label="Filtrer par priorité">
          <option value="">Toutes les priorités</option>
          {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Ticket</th><th>Statut</th><th>Priorité</th><th>Auteur</th><th>Créé le</th><th /></tr>
          </thead>
          <tbody>
            {data.tickets.map((t) => (
              <tr key={t._id}>
                <td>
                  <strong>{t.title}</strong>
                  <div className="muted clamp">{t.description}</div>
                </td>
                <td>
                  {canModify(t) ? (
                    <select className="inline" value={t.status} onChange={(e) => changeStatus(t, e.target.value)}
                      aria-label="Changer le statut">
                      {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  ) : (
                    <Badge kind="status" value={t.status} label={STATUS[t.status]} />
                  )}
                </td>
                <td><Badge kind="prio" value={t.priority} label={PRIORITY[t.priority]} /></td>
                <td>{t.createdBy?.name || <span className="muted">Supprimé</span>}</td>
                <td>{fmtDate(t.createdAt)}</td>
                <td className="actions">
                  {canModify(t) && (
                    <>
                      <button className="btn ghost sm" onClick={() => setEditing(t)}>Modifier</button>
                      <button className="btn danger sm" onClick={() => remove(t)}>Supprimer</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {!loading && data.tickets.length === 0 && (
              <tr><td colSpan="6" className="empty">Aucun ticket. Créez le premier avec « Nouveau ticket ».</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {data.pages > 1 && (
        <div className="pager">
          <button className="btn ghost sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Précédent</button>
          <span>Page {data.page} sur {data.pages}</span>
          <button className="btn ghost sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Suivant</button>
        </div>
      )}

      {editing && (
        <TicketForm ticket={editing} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }} />
      )}
    </>
  );
}

function TicketForm({ ticket, onClose, onSaved }) {
  const isNew = !ticket._id;
  const [f, setF] = useState(isNew ? EMPTY : {
    title: ticket.title, description: ticket.description,
    status: ticket.status, priority: ticket.priority
  });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await (isNew ? api.createTicket(f) : api.updateTicket(ticket._id, f));
      onSaved();
    } catch (err) { setError(err.message); }
  };

  return (
    <Modal title={isNew ? "Nouveau ticket" : "Modifier le ticket"} onClose={onClose}>
      <form onSubmit={submit}>
        <label>Titre<input required value={f.title} onChange={set("title")} autoFocus /></label>
        <label>Description<textarea required rows="4" value={f.description} onChange={set("description")} /></label>
        <div className="two">
          <label>Statut
            <select value={f.status} onChange={set("status")}>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Priorité
            <select value={f.priority} onChange={set("priority")}>
              {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Annuler</button>
          <button className="btn primary">{isNew ? "Créer le ticket" : "Enregistrer"}</button>
        </div>
      </form>
    </Modal>
  );
}
