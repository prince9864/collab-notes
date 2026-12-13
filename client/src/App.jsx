import { useCallback, useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { io } from "socket.io-client";
import { createNote, deleteNote, getNotes, updateNote } from "./api.js";
import { downloadMarkdown, exportPdf } from "./exporters.js";
import NoteCard from "./components/NoteCard.jsx";
import NoteModal from "./components/NoteModal.jsx";

// pinned first, then newest first
const sortNotes = (list) =>
  [...list].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.createdAt) - new Date(a.createdAt)
  );

export default function App() {
  const [notes, setNotes] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState(null);
  const [editing, setEditing] = useState(null); // null | "new" | note object

  // insert-or-replace so a note is never duplicated (API response + socket event)
  const upsert = useCallback(
    (note) =>
      setNotes((prev) =>
        prev.some((n) => n.id === note.id) ? prev.map((n) => (n.id === note.id ? note : n)) : [...prev, note]
      ),
    []
  );

  // initial load
  useEffect(() => {
    getNotes()
      .then((data) => {
        setNotes(data);
        setStatus("ready");
      })
      .catch((e) => {
        setError(e.message);
        setStatus("error");
      });
  }, []);

  // CB3: real-time sync
  useEffect(() => {
    const socket = io();
    socket.on("connect", () => setLive(true));
    socket.on("disconnect", () => setLive(false));
    socket.on("note:created", upsert);
    socket.on("note:updated", upsert);
    socket.on("note:deleted", ({ id }) => setNotes((prev) => prev.filter((n) => n.id !== id)));
    return () => socket.disconnect();
  }, [upsert]);

  const flash = (msg) => {
    setError(msg);
    setTimeout(() => setError(""), 4000);
  };

  const handleSave = async (data) => {
    try {
      const saved = editing === "new" ? await createNote(data) : await updateNote(editing.id, data);
      upsert(saved);
      setEditing(null);
    } catch (e) {
      flash(e.message);
    }
  };

  const handleDelete = async (note) => {
    if (!window.confirm(`Delete "${note.title || "Untitled"}"?`)) return;
    try {
      await deleteNote(note.id);
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
    } catch (e) {
      flash(e.message);
    }
  };

  const handlePin = async (note) => {
    try {
      upsert(await updateNote(note.id, { pinned: !note.pinned }));
    } catch (e) {
      flash(e.message);
    }
  };

  const allTags = useMemo(() => [...new Set(notes.flatMap((n) => n.tags || []))].sort(), [notes]);

  // drop a tag filter if its last note disappears
  useEffect(() => {
    if (activeTag && !allTags.includes(activeTag)) setActiveTag(null);
  }, [allTags, activeTag]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortNotes(notes).filter((n) => {
      if (activeTag && !n.tags?.includes(activeTag)) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags?.some((t) => t.includes(q))
      );
    });
  }, [notes, query, activeTag]);

  return (
    <>
      <div className="screen">
        <header className="topbar">
          <h1>Collab Notes</h1>
          <span className={`live ${live ? "on" : ""}`} title="Real-time connection">
            <i /> {live ? "Live" : "Offline"}
          </span>
          <input
            className="search"
            type="search"
            placeholder="Search notes"
            aria-label="Search notes"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="actions">
            <button className="btn" onClick={() => downloadMarkdown(sortNotes(notes))} disabled={!notes.length}>
              Export Markdown
            </button>
            <button className="btn" onClick={exportPdf} disabled={!notes.length}>
              Export PDF
            </button>
            <button className="btn primary" onClick={() => setEditing("new")}>
              New note
            </button>
          </div>
        </header>

        {allTags.length > 0 && (
          <nav className="chips" aria-label="Filter by tag">
            <button className={`chip ${!activeTag ? "active" : ""}`} onClick={() => setActiveTag(null)}>
              All
            </button>
            {allTags.map((t) => (
              <button
                key={t}
                className={`chip ${activeTag === t ? "active" : ""}`}
                onClick={() => setActiveTag(activeTag === t ? null : t)}
              >
                #{t}
              </button>
            ))}
          </nav>
        )}

        {error && (
          <p className="toast" role="alert">
            {error}
          </p>
        )}

        <main>
          {status === "loading" && <p className="empty">Loading notes…</p>}
          {status === "error" && (
            <p className="empty">Can't reach the server. Start the backend on port 5000, then reload.</p>
          )}
          {status === "ready" && visible.length === 0 && (
            <p className="empty">
              {notes.length ? "No notes match your search or filter." : "No notes yet. Select New note to write your first one."}
            </p>
          )}
          <div className="masonry">
            {visible.map((n) => (
              <NoteCard
                key={n.id}
                note={n}
                onEdit={() => setEditing(n)}
                onDelete={() => handleDelete(n)}
                onPin={() => handlePin(n)}
              />
            ))}
          </div>
        </main>
      </div>

      {/* Print-only view used by "Export PDF" */}
      <section className="print-area">
        <h1>My Notes</h1>
        {sortNotes(notes).map((n) => (
          <article key={n.id}>
            <h2>{n.title || "Untitled"}</h2>
            {n.tags?.length > 0 && <p className="print-tags">{n.tags.map((t) => `#${t}`).join(" ")}</p>}
            <ReactMarkdown>{n.content}</ReactMarkdown>
          </article>
        ))}
      </section>

      {editing && (
        <NoteModal
          note={editing === "new" ? null : editing}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
