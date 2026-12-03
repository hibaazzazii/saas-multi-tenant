const jwt = require("jsonwebtoken");
const User = require("../models/User");

// 1) Vérifie le JWT
// 2) Recharge l'utilisateur en base
// 3) Fixe le contexte organisationnel : req.organizationId
//    Toutes les routes doivent utiliser UNIQUEMENT cette valeur
//    (jamais un organizationId venant du body, des params ou de la query).
const authenticate = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentification requise" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ message: "Token invalide ou expiré" });
  }

  const user = await User.findById(payload.sub).select("-password");
  if (!user) {
    return res.status(401).json({ message: "Utilisateur introuvable" });
  }

  req.user = user;
  req.organizationId = user.organizationId;
  next();
};

// Contrôle d'accès par rôle
const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Accès refusé : rôle insuffisant" });
    }
    next();
  };

module.exports = { authenticate, requireRole };
