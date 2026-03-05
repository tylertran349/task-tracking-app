const request = require("supertest");
const { createInMemoryDatabase } = require("../src/db");
const createApp = require("../src/app");

let app;
let db;

beforeAll(async () => {
  db = await createInMemoryDatabase();
  app = createApp(db);
});

afterAll(() => {
  db.close();
});

async function registerAndLogin(email = "test@example.com") {
  const res = await request(app).post("/api/auth/register").send({
    email,
    name: "Test User",
    password: "password123",
  });
  return res.body.token;
}

describe("Auth API", () => {
  test("POST /api/auth/register - creates a new user", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "alice@example.com",
      name: "Alice",
      password: "secret123",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("alice@example.com");
    expect(res.body.token).toBeDefined();
  });

  test("POST /api/auth/register - rejects duplicate email", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "alice@example.com",
      name: "Alice Again",
      password: "secret123",
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/);
  });

  test("POST /api/auth/register - normalizes email casing", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "CaseUser@Example.com",
      name: "Case User",
      password: "secret123",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("caseuser@example.com");
  });

  test("POST /api/auth/register - rejects short password", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "short@example.com",
      name: "Short",
      password: "12345",
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/at least 6/);
  });

  test("POST /api/auth/login - authenticates valid credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
      password: "secret123",
    });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test("POST /api/auth/login - rejects invalid credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
      password: "wrongpassword",
    });

    expect(res.status).toBe(401);
  });
});

describe("Tasks API", () => {
  let token;

  beforeAll(async () => {
    token = await registerAndLogin("taskuser@example.com");
  });

  test("POST /api/tasks - creates a task", async () => {
    const res = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "My first task", description: "Details here" });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe("My first task");
    expect(res.body.status).toBe("todo");
    expect(res.body.owner).toBeDefined();
  });

  test("GET /api/tasks - lists tasks for authenticated user", async () => {
    const res = await request(app)
      .get("/api/tasks")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  test("GET /api/tasks?status=todo - filters by status", async () => {
    const res = await request(app)
      .get("/api/tasks?status=todo")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    res.body.forEach((task) => expect(task.status).toBe("todo"));
  });

  test("GET /api/tasks?q=first - searches by keyword", async () => {
    const res = await request(app)
      .get("/api/tasks?q=first")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  test("PUT /api/tasks/:id - updates a task", async () => {
    const createRes = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Update me" });

    const res = await request(app)
      .put(`/api/tasks/${createRes.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Updated title", status: "doing" });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Updated title");
    expect(res.body.status).toBe("doing");
  });

  test("DELETE /api/tasks/:id - deletes a task", async () => {
    const createRes = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Delete me" });

    const res = await request(app)
      .delete(`/api/tasks/${createRes.body.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(204);
  });

  test("returns 401 when no token provided", async () => {
    const res = await request(app).get("/api/tasks");
    expect(res.status).toBe(401);
  });

  test("returns 403 when modifying another user's task", async () => {
    const createRes = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Owned by first user" });

    const otherToken = await registerAndLogin("other@example.com");

    const res = await request(app)
      .put(`/api/tasks/${createRes.body.id}`)
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ title: "Trying to steal" });

    expect(res.status).toBe(403);
  });
});
