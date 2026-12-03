// Tests d'isolation inter-organisations.
// Lancer avec : npm test   (nécessite MONGO_URI et JWT_SECRET dans .env)
//
// Les tests créent leurs propres organisations (suffixe aléatoire)
// et les suppriment à la fin : la base de seed n'est pas touchée.

require("dotenv").config();
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const connectDB = require("../config/database");
const app = require("../app");
const Organization = require("../models/Organization");
const User = require("../models/User");
const Ticket = require("../models/Ticket");

const suffix = Date.now().toString(36);
let server, base;
const A = {}; // organisation A
const B = {}; // organisation B

const api = async (method, path, token, body) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const register = async (label) => {
  const { status, data } = await api("POST", "/api/auth/register-organization", null, {
    organizationName: `Org ${label} ${suffix}`,
    organizationEmail: `org-${label}-${suffix}@test.com`,
    name: `Admin ${label}`,
    email: `admin-${label}-${suffix}@test.com`,
    password: "Password123!"
  });
  assert.equal(status, 201);
  return data;
};

before(async () => {
  await connectDB();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;

  const a = await register("a");
  const b = await register("b");
  A.token = a.token; A.orgId = a.organization.id; A.adminId = a.user.id;
  B.token = b.token; B.orgId = b.organization.id; B.adminId = b.user.id;

  // Un utilisateur simple dans A
  const u = await api("POST", "/api/users", A.token, {
    name: "Simple A", email: `user-a-${suffix}@test.com`, password: "Password123!"
  });
  assert.equal(u.status, 201);
  A.userId = u.data._id;
  const login = await api("POST", "/api/auth/login", null, {
    email: `user-a-${suffix}@test.com`, password: "Password123!"
  });
  A.userToken = login.data.token;

  // Un ticket dans chaque organisation
  const ta = await api("POST", "/api/tickets", A.token, { title: "Ticket A", description: "secret A" });
  const tb = await api("POST", "/api/tickets", B.token, { title: "Ticket B", description: "secret B" });
  A.ticketId = ta.data._id;
  B.ticketId = tb.data._id;
});

after(async () => {
  const ids = [A.orgId, B.orgId].filter(Boolean);
  await Ticket.deleteMany({ organizationId: { $in: ids } });
  await User.deleteMany({ organizationId: { $in: ids } });
  await Organization.deleteMany({ _id: { $in: ids } });
  await mongoose.disconnect();
  server.close();
});

test("accès sans token refusé", async () => {
  assert.equal((await api("GET", "/api/tickets")).status, 401);
  assert.equal((await api("GET", "/api/stats", "faux.token.ici")).status, 401);
});

test("la liste des tickets ne contient que ceux de son organisation", async () => {
  const { status, data } = await api("GET", "/api/tickets", A.token);
  assert.equal(status, 200);
  assert.equal(data.tickets.length, 1);
  assert.equal(data.tickets[0].title, "Ticket A");
});

test("lecture d'un ticket d'une autre organisation → 404", async () => {
  assert.equal((await api("GET", `/api/tickets/${B.ticketId}`, A.token)).status, 404);
});

test("modification d'un ticket d'une autre organisation → 404", async () => {
  const r = await api("PUT", `/api/tickets/${B.ticketId}`, A.token, { title: "piraté" });
  assert.equal(r.status, 404);
  const still = await Ticket.findById(B.ticketId);
  assert.equal(still.title, "Ticket B");
});

test("suppression d'un ticket d'une autre organisation → 404", async () => {
  assert.equal((await api("DELETE", `/api/tickets/${B.ticketId}`, A.token)).status, 404);
  assert.ok(await Ticket.findById(B.ticketId));
});

test("organizationId dans le body est ignoré à la création d'un ticket", async () => {
  const r = await api("POST", "/api/tickets", A.token, {
    title: "Tentative", description: "x", organizationId: B.orgId
  });
  assert.equal(r.status, 201);
  assert.equal(r.data.organizationId, A.orgId);
});

test("organizationId dans le body est ignoré à la création d'un utilisateur", async () => {
  const r = await api("POST", "/api/users", A.token, {
    name: "Intrus", email: `intrus-${suffix}@test.com`, password: "Password123!",
    organizationId: B.orgId
  });
  assert.equal(r.status, 201);
  assert.equal(r.data.organizationId, A.orgId);
});

test("la liste des utilisateurs ne contient que ceux de son organisation", async () => {
  const { data } = await api("GET", "/api/users", A.token);
  assert.ok(data.length >= 2);
  assert.ok(data.every((u) => u.organizationId === A.orgId));
  assert.ok(data.every((u) => u.password === undefined));
});

test("accès à un utilisateur d'une autre organisation → 404", async () => {
  assert.equal((await api("GET", `/api/users/${B.adminId}`, A.token)).status, 404);
  assert.equal((await api("PUT", `/api/users/${B.adminId}`, A.token, { name: "x" })).status, 404);
  assert.equal((await api("DELETE", `/api/users/${B.adminId}`, A.token)).status, 404);
  assert.ok(await User.findById(B.adminId));
});

test("les statistiques sont propres à chaque organisation", async () => {
  const a = await api("GET", "/api/stats", A.token);
  const b = await api("GET", "/api/stats", B.token);
  assert.equal(a.status, 200);
  assert.equal(b.data.tickets.total, 1);
  assert.equal(b.data.users.total, 1);
  assert.equal(a.data.organizationId, A.orgId);
  assert.equal(b.data.organizationId, B.orgId);
  assert.notEqual(a.data.tickets.total, b.data.tickets.total);
});

test("un utilisateur simple ne peut pas gérer les utilisateurs (403)", async () => {
  assert.equal((await api("GET", "/api/users", A.userToken)).status, 403);
  const r = await api("POST", "/api/users", A.userToken, {
    name: "x", email: `x-${suffix}@test.com`, password: "Password123!"
  });
  assert.equal(r.status, 403);
});

test("un utilisateur simple ne modifie pas le ticket d'un autre membre de son organisation", async () => {
  const r = await api("PUT", `/api/tickets/${A.ticketId}`, A.userToken, { title: "x" });
  assert.equal(r.status, 403);
});

test("l'admin ne peut pas se supprimer ni se rétrograder", async () => {
  assert.equal((await api("DELETE", `/api/users/${A.adminId}`, A.token)).status, 400);
  const r = await api("PUT", `/api/users/${A.adminId}`, A.token, { role: "user" });
  assert.equal(r.status, 400);
});

test("un token reste invalide si l'utilisateur est supprimé", async () => {
  const created = await api("POST", "/api/users", A.token, {
    name: "Temp", email: `temp-${suffix}@test.com`, password: "Password123!"
  });
  const login = await api("POST", "/api/auth/login", null, {
    email: `temp-${suffix}@test.com`, password: "Password123!"
  });
  await api("DELETE", `/api/users/${created.data._id}`, A.token);
  assert.equal((await api("GET", "/api/tickets", login.data.token)).status, 401);
});
