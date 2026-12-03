const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const User = require("../models/User");
const Ticket = require("../models/Ticket");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

// Toutes les routes : authentifié + administrateur de son organisation
router.use(authenticate, requireRole("admin"));

const checkId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Identifiant invalide" });
  }
  next();
};

// GET /api/users
router.get("/", async (req, res) => {
  const users = await User.find({ organizationId: req.organizationId })
    .select("-password")
    .sort({ createdAt: -1 });
  res.json(users);
});

// POST /api/users
// organizationId est TOUJOURS imposé par le contexte, jamais par le body.
router.post("/", async (req, res) => {
  const { name, email, password, role } = req.body;

  if ([name, email, password].some((v) => typeof v !== "string" || !v.trim())) {
    return res.status(400).json({ message: "name, email et password sont requis" });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères" });
  }
  if (role !== undefined && !["admin", "user"].includes(role)) {
    return res.status(400).json({ message: "Rôle invalide" });
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role: role || "user",
    organizationId: req.organizationId
  });

  const { password: _omit, ...safe } = user.toObject();
  res.status(201).json(safe);
});

// GET /api/users/:id
router.get("/:id", checkId, async (req, res) => {
  const user = await User.findOne({
    _id: req.params.id,
    organizationId: req.organizationId
  }).select("-password");

  if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });
  res.json(user);
});

// PUT /api/users/:id
router.put("/:id", checkId, async (req, res) => {
  const update = {};
  if (typeof req.body.name === "string") update.name = req.body.name;
  if (typeof req.body.email === "string") update.email = req.body.email;

  if (req.body.role !== undefined) {
    if (!["admin", "user"].includes(req.body.role)) {
      return res.status(400).json({ message: "Rôle invalide" });
    }
    if (req.params.id === req.user._id.toString() && req.body.role !== "admin") {
      return res.status(400).json({ message: "Vous ne pouvez pas retirer votre propre rôle admin" });
    }
    update.role = req.body.role;
  }

  if (req.body.password !== undefined) {
    if (typeof req.body.password !== "string" || req.body.password.length < 8) {
      return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères" });
    }
    update.password = await bcrypt.hash(req.body.password, 10);
  }

  const user = await User.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    update,
    { new: true, runValidators: true }
  ).select("-password");

  if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });
  res.json(user);
});

// DELETE /api/users/:id
router.delete("/:id", checkId, async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ message: "Vous ne pouvez pas supprimer votre propre compte" });
  }

  const user = await User.findOneAndDelete({
    _id: req.params.id,
    organizationId: req.organizationId
  });
  if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

  // Les tickets de l'utilisateur restent (historique), seule son entrée disparaît.
  res.json({ message: "Utilisateur supprimé" });
});

module.exports = router;
