const express = require("express");

const Ticket = require("../models/Ticket");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const toMap = (rows) =>
  rows.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

// GET /api/stats : statistiques de l'organisation courante uniquement
router.get("/", async (req, res) => {
  // req.organizationId est déjà un ObjectId (venu du document User),
  // ce qui est indispensable dans $match : l'aggregate ne caste pas.
  const match = { $match: { organizationId: req.organizationId } };

  const [byStatus, byPriority, byRole, totalTickets, totalUsers] = await Promise.all([
    Ticket.aggregate([match, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Ticket.aggregate([match, { $group: { _id: "$priority", count: { $sum: 1 } } }]),
    User.aggregate([match, { $group: { _id: "$role", count: { $sum: 1 } } }]),
    Ticket.countDocuments({ organizationId: req.organizationId }),
    User.countDocuments({ organizationId: req.organizationId })
  ]);

  const status = { open: 0, in_progress: 0, closed: 0, ...toMap(byStatus) };
  const priority = { low: 0, medium: 0, high: 0, ...toMap(byPriority) };
  const roles = { admin: 0, user: 0, ...toMap(byRole) };

  res.json({
    organizationId: req.organizationId,
    tickets: { total: totalTickets, byStatus: status, byPriority: priority },
    users: { total: totalUsers, byRole: roles }
  });
});

module.exports = router;
