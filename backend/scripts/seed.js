
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/database");

const Organization = require("../models/Organization");
const User = require("../models/User");
const Ticket = require("../models/Ticket");
if (!process.argv.includes("--force")) {
  console.log("Le seed EFFACE toutes les données de la base.");
  console.log("Pour continuer, lancez : npm run seed -- --force");
  process.exit(0);
}

const seedDatabase = async () => {
  try {
    await connectDB();

    // Nettoyer les anciennes données de test
    await Ticket.deleteMany({});
    await User.deleteMany({});
    await Organization.deleteMany({});

    // Créer les organisations
    const organizations = await Organization.insertMany([
      { name: "Entreprise A", email: "contact@a.com" },
      { name: "Entreprise B", email: "contact@b.com" },
      { name: "Entreprise C", email: "contact@c.com" }
    ]);

    // Créer les utilisateurs
    const password = await bcrypt.hash("Password123!", 10);

    const users = await User.insertMany([
      {
        name: "Ali",
        email: "ali@a.com",
        password,
        role: "admin",
        organizationId: organizations[0]._id
      },
      {
        name: "Sara",
        email: "sara@a.com",
        password,
        role: "user",
        organizationId: organizations[0]._id
      },
      {
        name: "Youssef",
        email: "youssef@b.com",
        password,
        role: "admin",
        organizationId: organizations[1]._id
      },
      {
        name: "Salma",
        email: "salma@b.com",
        password,
        role: "user",
        organizationId: organizations[1]._id
      },
      {
        name: "Amine",
        email: "amine@c.com",
        password,
        role: "admin",
        organizationId: organizations[2]._id
      },
      {
        name: "Nadia",
        email: "nadia@c.com",
        password,
        role: "user",
        organizationId: organizations[2]._id
      }
    ]);

    // Créer quelques tickets
    await Ticket.insertMany([
      {
        title: "Problème réseau",
        description: "Internet ne fonctionne pas",
        status: "open",
        priority: "high",
        organizationId: organizations[0]._id,
        createdBy: users[0]._id
      },
      {
        title: "Problème logiciel",
        description: "Application bloquée",
        status: "in_progress",
        priority: "medium",
        organizationId: organizations[1]._id,
        createdBy: users[2]._id
      },
      {
        title: "Problème serveur",
        description: "Serveur indisponible",
        status: "closed",
        priority: "low",
        organizationId: organizations[2]._id,
        createdBy: users[4]._id
      }
    ]);

    console.log("Organisations, utilisateurs et tickets créés !");

    await mongoose.disconnect();
    process.exit(0);

  } catch (error) {
    console.error("Erreur :", error);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedDatabase();
