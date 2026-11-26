
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/database");

const testConnection = async () => {
  await connectDB();
  await mongoose.disconnect();

  console.log("Test terminé !");
};

testConnection();
