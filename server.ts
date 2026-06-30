import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Middleware to parse incoming JSON
app.use(express.json({ limit: "50mb" }));

// GET API: Retrieve all stored tracker data
app.get("/api/data", (req, res) => {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, "utf-8");
      const data = JSON.parse(content);
      return res.json(data);
    }
    // Return empty state if file doesn't exist yet
    return res.json({});
  } catch (error) {
    console.error("Error reading database file:", error);
    return res.status(500).json({ error: "Failed to read data from server" });
  }
});

// POST API: Save tracker data (atomic overwrite of JSON file)
app.post("/api/data", (req, res) => {
  try {
    const data = req.body;
    // Write atomically to avoid file corruption
    const tempFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), "utf-8");
    fs.renameSync(tempFile, DB_FILE);
    return res.json({ success: true, message: "Data successfully persisted to backend" });
  } catch (error) {
    console.error("Error writing to database file:", error);
    return res.status(500).json({ error: "Failed to persist data to server" });
  }
});

// GET API: Reset all stored tracker data
app.post("/api/data/reset", (req, res) => {
  try {
    if (fs.existsSync(DB_FILE)) {
      fs.unlinkSync(DB_FILE);
    }
    return res.json({ success: true, message: "Data successfully reset on backend" });
  } catch (error) {
    console.error("Error resetting database file:", error);
    return res.status(500).json({ error: "Failed to reset data on server" });
  }
});

// Serve frontend assets & mount Vite middleware
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    
    // In Express v4, use '*' to catch-all routes
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Backend] Full-stack Server running on http://localhost:${PORT}`);
  });
}

setupVite().catch((err) => {
  console.error("Error starting Vite server integration:", err);
});
