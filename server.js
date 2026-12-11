require("dotenv").config();
const express = require("express");
const path = require("path");
const { createClient } = require("@libsql/client");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Conexión a SQLite (local.db en PC o Turso en Vercel)
const db = createClient({
  url: process.env.DATABASE_URL || "file:local.db",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

let dbReady = false;

async function initDB() {
  if (dbReady) return;

  await db.execute(`
    CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      precio REAL NOT NULL,
      categoria TEXT NOT NULL,
      imagen TEXT NOT NULL,
      disponible INTEGER NOT NULL DEFAULT 1
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_nombre TEXT NOT NULL,
      tipo_entrega TEXT NOT NULL,
      items_json TEXT NOT NULL,
      total REAL NOT NULL,
      estado TEXT NOT NULL DEFAULT 'Pendiente',
      fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const countRes = await db.execute("SELECT COUNT(*) as total FROM productos");
  if (Number(countRes.rows[0].total) === 0) {
    const iniciales = [
      ["Espresso Doble", "Extracción intensa 100% arábica tostado medio.", 3.50, "Cafés", "☕", 1],
      ["Cappuccino Artesanal", "Espresso con leche vaporizada cremosa y cacao.", 4.50, "Cafés", "🥛", 1],
      ["Iced Caramel Latte", "Café frío con leche, hielo y sirope de caramelo.", 5.00, "Fríos", "🧊", 1],
      ["Croissant de Mantequilla", "Hojaldre francés horneado cada mañana.", 3.25, "Panadería", "🥐", 1],
      ["Cheesecake Frutos Rojos", "Base crocante de galleta con crema y frutos.", 5.50, "Postres", "🍰", 1],
      ["Matcha Latte", "Té verde ceremonial japonés batido con leche.", 4.80, "Especiales", "🍵", 1]
    ];

    for (const p of iniciales) {
      await db.execute({
        sql: "INSERT INTO productos (nombre, descripcion, precio, categoria, imagen, disponible) VALUES (?, ?, ?, ?, ?, ?)",
        args: p,
      });
    }
  }

  dbReady = true;
}

// --- RUTAS HTML ---
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// --- API LOGIN ADMIN ---
app.post("/api/login", (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    return res.json({ ok: true });
  }
  res.status(401).json({ error: "Contraseña incorrecta" });
});

// --- API PRODUCTOS ---
app.get("/api/productos", async (req, res) => {
  try {
    await initDB();
    const result = await db.execute("SELECT * FROM productos ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/productos", async (req, res) => {
  try {
    await initDB();
    const { nombre, descripcion, precio, categoria, imagen, password } = req.body;
    if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "No autorizado" });

    await db.execute({
      sql: "INSERT INTO productos (nombre, descripcion, precio, categoria, imagen, disponible) VALUES (?, ?, ?, ?, ?, 1)",
      args: [nombre, descripcion || "Especialidad de la casa", Number(precio), categoria || "Cafés", imagen || "☕"],
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/productos/:id", async (req, res) => {
  try {
    await initDB();
    const { disponible, password } = req.body;
    if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "No autorizado" });

    await db.execute({
      sql: "UPDATE productos SET disponible = ? WHERE id = ?",
      args: [disponible ? 1 : 0, Number(req.params.id)],
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/productos/:id", async (req, res) => {
  try {
    await initDB();
    const password = req.query.password;
    if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "No autorizado" });

    await db.execute({
      sql: "DELETE FROM productos WHERE id = ?",
      args: [Number(req.params.id)],
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- API PEDIDOS ---
app.get("/api/pedidos", async (req, res) => {
  try {
    await initDB();
    const result = await db.execute("SELECT * FROM pedidos ORDER BY id DESC LIMIT 50");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/pedidos", async (req, res) => {
  try {
    await initDB();
    const { cliente_nombre, tipo_entrega, items, total } = req.body;
    const result = await db.execute({
      sql: "INSERT INTO pedidos (cliente_nombre, tipo_entrega, items_json, total, estado) VALUES (?, ?, ?, ?, 'Pendiente')",
      args: [cliente_nombre, tipo_entrega, JSON.stringify(items), Number(total)],
    });
    res.json({ ok: true, id: Number(result.lastInsertRowid) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/pedidos/:id", async (req, res) => {
  try {
    await initDB();
    const { estado, password } = req.body;
    if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: "No autorizado" });

    await db.execute({
      sql: "UPDATE pedidos SET estado = ? WHERE id = ?",
      args: [estado, Number(req.params.id)],
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Iniciar servidor local si no es serverless
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
    console.log(`Vista Cliente: http://localhost:${PORT}/`);
    console.log(`Vista Admin:   http://localhost:${PORT}/admin`);
  });
}

module.exports = app;
