
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },

  password: {
    type: String,
    required: true
  },

  role: {
    type: String,
    enum: ["admin", "user"],
    default: "user"
  },

  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true
  }

}, {
  timestamps: true
});

// Un email ne peut être utilisé qu'une fois
// dans une même organisation.
userSchema.index(
  { organizationId: 1, email: 1 },
  { unique: true }
);

module.exports = mongoose.model("User", userSchema);
