const express = require("express");
const Organization = require("../models/Organization");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

// GET /api/organization : son organisation uniquement
router.get("/", async (req, res) => {
  const organization = await Organization.findById(req.organizationId);
  res.json(organization);
});

// PUT /api/organization : admin uniquement
router.put("/", requireRole("admin"), async (req, res) => {
  const update = {};
  if (typeof req.body.name === "string") update.name = req.body.name;
  if (typeof req.body.email === "string") update.email = req.body.email;

  const organization = await Organization.findByIdAndUpdate(req.organizationId, update, {
    new: true,
    runValidators: true
  });
  res.json(organization);
});

module.exports = router;