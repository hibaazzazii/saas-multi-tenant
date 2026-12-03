const jwt = require("jsonwebtoken");

// Le token ne contient que l'id de l'utilisateur.
// L'organisation et le rôle sont relus en base à chaque requête :
// un token ne peut donc jamais "choisir" son organisation.
const signToken = (user) =>
  jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "8h"
  });

module.exports = { signToken };
