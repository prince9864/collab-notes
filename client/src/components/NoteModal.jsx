import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

export const COLOURS = ["yellow", "pink", "blue", "green", "purple", "orange", "white"];

export default function NoteModal({ note, onSave, onClose }) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [tagText, setTagText] = useState((note?.tags ?? []).join(", "));
  const [colour, setColour] = useState(note?.colour ?? "yellow");
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [mode, setMode] = useState("edit"); // CB4: edit | preview
  const titleRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const canSave = title.trim() || content.trim();

  const submit = () => {
    if (!canSave) return;
    onSave({
      title: title.trim(),
      content,
      tags: tagText.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean),
      colour,
      pinned,
    });
  };

  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal c-${colour}`} role="dialog" aria-modal="true" aria-label={note ? "Edit note" : "New note"}>
        <input
          ref={titleRef}
          className="m-title"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === "edit"} className={mode === "edit" ? "on" : ""} onClick={() => setMode("edit")}>
            Edit
          </button>
          <button role="tab" aria-selected={mode === "preview"} className={mode === "preview" ? "on" : ""} onClick={() => setMode("preview")}>
            Preview
          </button>
        </div>

        {mode === "edit" ? (
          <textarea
            className="m-content"
            placeholder="Write in Markdown: **bold**, # headings, - lists"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        ) : (
          <div className="m-content preview">
            {content.trim() ? <ReactMarkdown>{content}</ReactMarkdown> : <p className="muted">Nothing to preview yet.</p>}
          </div>
        )}

        <label className="field">
          Tags
          <input placeholder="work, ideas, shopping" value={tagText} onChange={(e) => setTagText(e.target.value)} />
        </label>

        <div className="row">
          <div className="swatches" role="radiogroup" aria-label="Colour">
            {COLOURS.map((c) => (
              <button
                key={c}
                role="radio"
                aria-checked={colour === c}
                aria-label={c}
                title={c}
                className={`sw c-${c} ${colour === c ? "sel" : ""}`}
                onClick={() => setColour(c)}
              />
            ))}
          </div>
          <label className="check">
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            Pin to top
          </label>
        </div>

        <div className="m-actions">
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={submit} disabled={!canSave}>
            Save note
          </button>
        </div>
      </div>
    </div>
  );
}
