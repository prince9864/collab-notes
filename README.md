# Collab Notes

Real-time collaborative note-taking app (React + Express + Socket.io).

## Features
- **CB1 Backend:** REST API `POST/GET/PUT/DELETE /notes` (schema: title, content, tags[], colour, pinned, createdAt), saved to `server/notes.json`
- **CB2 Frontend:** masonry card grid, colour-coded cards, pin to top, tag filter chips, search bar, add/edit modal
- **CB3 Real-time sync:** Socket.io broadcasts `note:created`, `note:updated`, `note:deleted` to every open tab
- **CB4 Markdown:** `react-markdown` rendering + Edit / Preview toggle in the modal
- **CB5 Export:** "Export Markdown" downloads `notes.md`; "Export PDF" opens the print dialog (choose *Save as PDF*)

## Run it (needs Node 18+)

```bash
# 1) install both parts
cd server && npm install
cd ../client && npm install

# 2) terminal 1 - backend (http://localhost:5000)
cd server && npm start

# 3) terminal 2 - frontend (http://localhost:5173)
cd client && npm run dev
```

Open http://localhost:5173 in **two browser tabs**, then edit a note in one and watch the other update.

## API contract
| Method | URL | Body | Result |
|---|---|---|---|
| GET | `/notes` | - | array of notes |
| POST | `/notes` | `{title, content, tags, colour, pinned}` | 201 + note |
| PUT | `/notes/:id` | any subset of the fields | updated note |
| DELETE | `/notes/:id` | - | `{id}` |

Colours: `yellow pink blue green purple orange white`.
Socket events (server -> clients): `note:created` (note), `note:updated` (note), `note:deleted` (`{id}`).

## Lab notes
Keep your **prompt log** here (one line per prompt, who sent it, and whether the Reviewer accepted or rejected the result).
