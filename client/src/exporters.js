// CB5: export helpers

export function notesToMarkdown(notes) {
  return notes
    .map((n) => {
      const tags = n.tags?.length ? `\n*Tags: ${n.tags.map((t) => `#${t}`).join(" ")}*\n` : "";
      const pin = n.pinned ? " 📌" : "";
      const date = new Date(n.createdAt).toLocaleString();
      return `## ${n.title || "Untitled"}${pin}\n*${date}*\n${tags}\n${n.content}\n`;
    })
    .join("\n---\n\n");
}

export function downloadMarkdown(notes) {
  const blob = new Blob([`# My Notes\n\n${notesToMarkdown(notes)}`], {
    type: "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "notes.md";
  a.click();
  URL.revokeObjectURL(url);
}

// Uses the browser print dialog ("Save as PDF"); print styles live in index.css
export const exportPdf = () => window.print();
