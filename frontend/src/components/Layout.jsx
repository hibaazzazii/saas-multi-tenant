import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { hueFor, ROLE } from "../labels.js";

export default function Layout() {
  const { user, organization, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const hue = hueFor(organization?.name);

  return (
    <div className="shell" style={{ "--hue": hue }}>
      <aside className="sidebar">
        <div className="org-badge">
          <span className="org-initial">{organization?.name?.[0]?.toUpperCase()}</span>
          <div>
            <strong>{organization?.name}</strong>
            <small>Espace privé</small>
          </div>
        </div>

        <nav>
          <NavLink to="/" end>Tableau de bord</NavLink>
          <NavLink to="/tickets">Tickets</NavLink>
          {isAdmin && <NavLink to="/users">Utilisateurs</NavLink>}
          <NavLink to="/organization">Organisation</NavLink>
        </nav>

        <div className="me">
          <div>
            <strong>{user?.name}</strong>
            <small>{ROLE[user?.role]}</small>
          </div>
          <button
            className="btn ghost"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Se déconnecter
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
