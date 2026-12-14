import { useState } from "react";
import { useAuth } from "../auth.jsx";



export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({
    email: "", password: "", organizationEmail: "",
    organizationName: "", name: ""
  });
  const [multi, setMulti] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        const body = { email: f.email, password: f.password };
        if (multi && f.organizationEmail) body.organizationEmail = f.organizationEmail;
        await login(body);
      } else {
        await register({
          organizationName: f.organizationName,
          organizationEmail: f.organizationEmail,
          name: f.name,
          email: f.email,
          password: f.password
        });
      }
    } catch (err) {
      setError(err.message);
      // L'API signale l'ambiguïté d'email : on affiche le champ organisation
      if (err.message.includes("organizationEmail")) setMulti(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-intro">
        <h1>Chaque organisation voit uniquement ses propres données.</h1>
        <p>
          Tickets, utilisateurs et statistiques sont isolés par organisation. Connectez-vous à votre
          espace ou créez celui de votre entreprise.
        </p>
      </div>

      <form className="auth-card" onSubmit={submit}>
        <div className="tabs">
          <button type="button" className={mode === "login" ? "on" : ""} onClick={() => setMode("login")}>
            Connexion
          </button>
          <button type="button" className={mode === "register" ? "on" : ""} onClick={() => setMode("register")}>
            Créer une organisation
          </button>
        </div>

        {mode === "register" && (
          <>
            <label>Nom de l'organisation
              <input required value={f.organizationName} onChange={set("organizationName")} />
            </label>
            <label>Email de l'organisation
              <input type="email" required value={f.organizationEmail} onChange={set("organizationEmail")} />
            </label>
            <label>Votre nom
              <input required value={f.name} onChange={set("name")} />
            </label>
          </>
        )}

        <label>Email
          <input type="email" required value={f.email} onChange={set("email")} autoComplete="username" />
        </label>
        <label>Mot de passe
          <input type="password" required minLength={mode === "register" ? 8 : undefined}
            value={f.password} onChange={set("password")}
            autoComplete={mode === "login" ? "current-password" : "new-password"} />
        </label>

        {mode === "login" && (
          <>
            <label className="check">
              <input type="checkbox" checked={multi} onChange={(e) => setMulti(e.target.checked)} />
              Mon email existe dans plusieurs organisations
            </label>
            {multi && (
              <label>Email de l'organisation
                <input type="email" value={f.organizationEmail} onChange={set("organizationEmail")} />
              </label>
            )}
          </>
        )}

        {error && <p className="error" role="alert">{error}</p>}

        <button className="btn primary" disabled={busy}>
          {busy ? "Patientez…" : mode === "login" ? "Se connecter" : "Créer l'organisation"}
        </button>

        
      </form>
    </div>
  );
}
