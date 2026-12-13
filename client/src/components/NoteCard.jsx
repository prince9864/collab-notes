import ReactMarkdown from "react-markdown";

export default function NoteCard({ note, onEdit, onDelete, onPin }) {
  return (
    <article className={`card c-${note.colour}`} onDoubleClick={onEdit}>
      <header>
        <h2>{note.title || "Untitled"}</h2>
        {note.pinned && <span className="pin-mark" aria-label="Pinned">Pinned</span>}
      </header>

      <div className="card-body">
        <ReactMarkdown>{note.content}</ReactMarkdown>
      </div>

      {note.tags?.length > 0 && (
        <ul className="tags">
          {note.tags.map((t) => (
            <li key={t}>#{t}</li>
          ))}
        </ul>
      )}

      <footer>
        <time dateTime={note.createdAt}>{new Date(note.createdAt).toLocaleDateString()}</time>
        <span className="card-actions">
          <button onClick={onPin}>{note.pinned ? "Unpin" : "Pin"}</button>
          <button onClick={onEdit}>Edit</button>
          <button onClick={onDelete}>Delete</button>
        </span>
      </footer>
    </article>
  );
}
