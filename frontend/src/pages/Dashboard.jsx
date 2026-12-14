import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { STATUS, PRIORITY, ROLE } from "../labels.js";

function Bars({ title, data, labels, total }) {
  return (
    <section className="panel">
      <h3>{title}</h3>
      {Object.entries(labels).map(([k, label]) => {
        const n = data[k] || 0;
        const pct = total ? (n / total) * 100 : 0;
        return (
          <div className="bar-row" key={k}>
            <span>{label}</span>
            <div className="bar"><i style={{ width: pct + "%" }} /></div>
            <b>{n}</b>
          </div>
        );
      })}
    </section>
  );
}

export default function Dashboard() {
  const { organization, user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.stats().then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p className="center-note">Chargement…</p>;

  const { tickets, users } = stats;

  return (
    <>
      <header className="page-head">
        <h1>Bonjour {user.name}</h1>
        <p>Chiffres de {organization.name} uniquement.</p>
      </header>

      <div className="kpis">
        <div className="kpi"><b>{tickets.total}</b><span>tickets</span></div>
        <div className="kpi"><b>{tickets.byStatus.open}</b><span>ouverts</span></div>
        <div className="kpi"><b>{tickets.byStatus.in_progress}</b><span>en cours</span></div>
        <div className="kpi"><b>{users.total}</b><span>utilisateurs</span></div>
      </div>

      <div className="grid-3">
        <Bars title="Tickets par statut" data={tickets.byStatus} labels={STATUS} total={tickets.total} />
        <Bars title="Tickets par priorité" data={tickets.byPriority} labels={PRIORITY} total={tickets.total} />
        <Bars title="Utilisateurs par rôle" data={users.byRole} labels={ROLE} total={users.total} />
      </div>
    </>
  );
}
