const express = require("express");
const bcrypt = require("bcryptjs");

const Organization = require("../models/Organization");
const User = require("../models/User");
const { signToken } = require("../utils/token");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

const isString = (v) => typeof v === "string" && v.trim().length > 0;

// POST /api/auth/register-organization
// Crée une nouvelle organisation + son premier administrateur.
router.post("/register-organization", async (req, res) => {
  const { organizationName, organizationEmail, name, email, password } = req.body;

  if (![organizationName, organizationEmail, name, email, password].every(isString)) {
    return res.status(400).json({
      message: "organizationName, organizationEmail, name, email et password sont requis"
    });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères" });
  }

  const organization = await Organization.create({
    name: organizationName,
    email: organizationEmail
  });

  try {
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role: "admin",
      organizationId: organization._id
    });

    res.status(201).json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      organization: { id: organization._id, name: organization.name }
    });
  } catch (err) {
    // Évite de laisser une organisation sans administrateur
    await Organization.deleteOne({ _id: organization._id });
    throw err;
  }
});

// POST /api/auth/login
// Comme un même email peut exister dans plusieurs organisations,
// on peut préciser organizationEmail pour lever l'ambiguïté.
router.post("/login", async (req, res) => {
  const { email, password, organizationEmail } = req.body;

  if (!isString(email) || !isString(password)) {
    return res.status(400).json({ message: "email et password sont requis" });
  }

  const filter = { email: email.trim().toLowerCase() };

  if (organizationEmail !== undefined) {
    if (!isString(organizationEmail)) {
      return res.status(400).json({ message: "organizationEmail invalide" });
    }
    const organization = await Organization.findOne({
      email: organizationEmail.trim().toLowerCase()
    });
    if (!organization) {
      return res.status(401).json({ message: "Identifiants invalides" });
    }
    filter.organizationId = organization._id;
  }

  const candidates = await User.find(filter);

  if (candidates.length > 1) {
    return res.status(400).json({
      message: "Cet email existe dans plusieurs organisations : précisez organizationEmail"
    });
  }

  const user = candidates[0];
  const valid = user && (await bcrypt.compare(password, user.password));
  if (!valid) {
    return res.status(401).json({ message: "Identifiants invalides" });
  }

  const organization = await Organization.findById(user.organizationId);

  res.json({
    token: signToken(user),
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
    organization: { id: organization._id, name: organization.name }
  });
});

// GET /api/auth/me
router.get("/me", authenticate, async (req, res) => {
  const organization = await Organization.findById(req.organizationId);
  res.json({ user: req.user, organization });
});

module.exports = router;
