const express = require("express");
const mongoose = require("mongoose");

const Ticket = require("../models/Ticket");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const STATUSES = Ticket.schema.path("status").enumValues;
const PRIORITIES = Ticket.schema.path("priority").enumValues;

const checkId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Identifiant invalide" });
  }
  next();
};

// Un admin gère tous les tickets de son organisation,
// un simple utilisateur ne modifie/supprime que les siens.
const canModify = (req, ticket) =>
  req.user.role === "admin" || ticket.createdBy.equals(req.user._id);

// GET /api/tickets?status=&priority=&page=&limit=
router.get("/", async (req, res) => {
  const filter = { organizationId: req.organizationId };

  if (typeof req.query.status === "string") {
    if (!STATUSES.includes(req.query.status)) {
      return res.status(400).json({ message: "status invalide" });
    }
    filter.status = req.query.status;
  }
  if (typeof req.query.priority === "string") {
    if (!PRIORITIES.includes(req.query.priority)) {
      return res.status(400).json({ message: "priority invalide" });
    }
    filter.priority = req.query.priority;
  }

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("createdBy", "name email"),
    Ticket.countDocuments(filter)
  ]);

  res.json({ tickets, total, page, pages: Math.ceil(total / limit) });
});

// POST /api/tickets
router.post("/", async (req, res) => {
  const { title, description, status, priority } = req.body;

  if (typeof title !== "string" || !title.trim() ||
      typeof description !== "string" || !description.trim()) {
    return res.status(400).json({ message: "title et description sont requis" });
  }
  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ message: "status invalide" });
  }
  if (priority !== undefined && !PRIORITIES.includes(priority)) {
    return res.status(400).json({ message: "priority invalide" });
  }

  const ticket = await Ticket.create({
    title,
    description,
    status,
    priority,
    organizationId: req.organizationId, // imposé par le contexte
    createdBy: req.user._id
  });

  res.status(201).json(ticket);
});

// GET /api/tickets/:id
router.get("/:id", checkId, async (req, res) => {
  const ticket = await Ticket.findOne({
    _id: req.params.id,
    organizationId: req.organizationId
  }).populate("createdBy", "name email");

  if (!ticket) return res.status(404).json({ message: "Ticket introuvable" });
  res.json(ticket);
});

// PUT /api/tickets/:id
router.put("/:id", checkId, async (req, res) => {
  const ticket = await Ticket.findOne({
    _id: req.params.id,
    organizationId: req.organizationId
  });
  if (!ticket) return res.status(404).json({ message: "Ticket introuvable" });

  if (!canModify(req, ticket)) {
    return res.status(403).json({ message: "Vous ne pouvez modifier que vos propres tickets" });
  }

  const { title, description, status, priority } = req.body;
  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ message: "status invalide" });
  }
  if (priority !== undefined && !PRIORITIES.includes(priority)) {
    return res.status(400).json({ message: "priority invalide" });
  }
  if (typeof title === "string") ticket.title = title;
  if (typeof description === "string") ticket.description = description;
  if (status !== undefined) ticket.status = status;
  if (priority !== undefined) ticket.priority = priority;

  await ticket.save();
  res.json(ticket);
});

// DELETE /api/tickets/:id
router.delete("/:id", checkId, async (req, res) => {
  const ticket = await Ticket.findOne({
    _id: req.params.id,
    organizationId: req.organizationId
  });
  if (!ticket) return res.status(404).json({ message: "Ticket introuvable" });

  if (!canModify(req, ticket)) {
    return res.status(403).json({ message: "Vous ne pouvez supprimer que vos propres tickets" });
  }

  await ticket.deleteOne();
  res.json({ message: "Ticket supprimé" });
});

module.exports = router;
