export const STATUS = { open: "Ouvert", in_progress: "En cours", closed: "Fermé" };
export const PRIORITY = { low: "Basse", medium: "Moyenne", high: "Haute" };
export const ROLE = { admin: "Administrateur", user: "Utilisateur" };

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

// Teinte stable par organisation : chaque client a sa propre couleur d'interface.
export const hueFor = (s = "") => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
