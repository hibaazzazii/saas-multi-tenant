
const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema({

  title: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    required: true
  },

  status: {
    type: String,
    enum: ["open", "in_progress", "closed"],
    default: "open"
  },

  priority: {
    type: String,
    enum: ["low", "medium", "high"],
    default: "medium"
  },

  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }

}, {
  timestamps: true
});

// Index pour filtrer les tickets par organisation
ticketSchema.index({
  organizationId: 1,
  createdAt: -1
});

module.exports = mongoose.model("Ticket", ticketSchema);
