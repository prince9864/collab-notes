// Collaborative Notes - backend (Express REST API + Socket.io real-time sync)
const express = require("express");
const cors = require("cors");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { Server } = require("socket.io");

const PORT = process.env.PORT || 5000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "notes.json");
const CLIENT_DIST = path.join(__dirname, "..", "client", "dist");

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// ---------- tiny JSON-file persistence ----------
let notes = [];
try {
  notes = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
} catch {
  notes = [
    {
      id: randomUUID(),
      title: "Welcome to Collab Notes",
      content:
        "Notes support **Markdown**.\n\n- Open this app in two tabs\n- Edit a note in one\n- Watch it change in the other",
      tags: ["welcome"],
      colour: "yellow",
      pinned: true,
      createdAt: new Date().toISOString(),
    },
  ];
}
const save = () => fs.writeFileSync(DATA_FILE, JSON.stringify(notes, null, 2));

// ---------- validation ----------
const COLOURS = ["yellow", "pink", "blue", "green", "purple", "orange", "white"];

function clean(body, partial = false) {
  const out = {};
  if (!partial || body.title !== undefined) out.title = String(body.title ?? "").trim();
  if (!partial || body.content !== undefined) out.content = String(body.content ?? "");
  if (!partial || body.tags !== undefined) {
    const tags = Array.isArray(body.tags) ? body.tags : [];
    out.tags = [...new Set(tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))];
  }
  if (!partial || body.colour !== undefined)
    out.colour = COLOURS.includes(body.colour) ? body.colour : "yellow";
  if (!partial || body.pinned !== undefined) out.pinned = Boolean(body.pinned);
  return out;
}

// ---------- REST API ----------
app.get("/notes", (_req, res) => res.json(notes));

app.post("/notes", (req, res) => {
  const data = clean(req.body);
  if (!data.title && !data.content)
    return res.status(400).json({ error: "A note needs a title or some content." });
  const note = { id: randomUUID(), ...data, createdAt: new Date().toISOString() };
  notes.push(note);
  save();
  io.emit("note:created", note);
  res.status(201).json(note);
});

app.put("/notes/:id", (req, res) => {
  const i = notes.findIndex((n) => n.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: "Note not found." });
  notes[i] = { ...notes[i], ...clean(req.body, true), id: notes[i].id, createdAt: notes[i].createdAt };
  save();
  io.emit("note:updated", notes[i]);
  res.json(notes[i]);
});

app.delete("/notes/:id", (req, res) => {
  const i = notes.findIndex((n) => n.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: "Note not found." });
  const [removed] = notes.splice(i, 1);
  save();
  io.emit("note:deleted", { id: removed.id });
  res.json({ id: removed.id });
});

io.on("connection", (socket) => {
  console.log("client connected:", socket.id);
  socket.on("disconnect", () => console.log("client left:", socket.id));
});

// Serve built React frontend in production when client/dist exists
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/notes") || req.path.startsWith("/socket.io")) return next();
    res.sendFile(path.join(CLIENT_DIST, "index.html"));
  });
}

server.listen(PORT, () => console.log(`API + Socket.io running on http://localhost:${PORT}`));
