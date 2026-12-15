# GameVault
A personal library to track owned video games and their completion status.

## Data model
| Field | Type | Notes |
| --- | --- | --- |
| Title | text | required, max 100 chars |
| Completed | boolean | toggled from the list, default false |
| Platform | fixed values | PC, PlayStation, Xbox, Switch |
| Genre | relation | table `categorii`: RPG, Acțiune, Shooter, Platformer (optional) |
| Owner | relation | `user_id`, always taken from the JWT token (from stage 11) |

Sample data used across all stages:
1. The Witcher 3, completed, PC, RPG
2. God of War, active, PlayStation, Acțiune
3. Halo Infinite, active, Xbox, Shooter

## AI usage
| Stage | Tool | Used for |
| --- | --- | --- |
| Stage 1 | Gemini | Initial HTML/CSS static mockup and Markdown documentation. |
| Stage 2 | Gemini | Immutable array functions and data logic in JavaScript. |
| Stage 3 | Gemini | Vite + React project initialization and adapting the mockup to JSX. |
| Stage 4 | Gemini | Extracting reusable React components (`JocList`, `JocCard`) and custom Glassmorphism styling with background images. |
| Stage 5 | Gemini | Local state (`useState`), interactive toggle/delete events, and manual light/dark mode switch. |
| Stage 6 | Gemini | `json-server` mock API setup, `api.js`, and loading/error states with `useEffect`. |
| Stage 7 | Gemini | Controlled form (`JocForm`) with validation, full CRUD API actions, `tw.json`, and `data-testid` attributes. |
| Stage 8 | Gemini | React Router setup (list, detail, about, 404 pages), shared `Layout`, and CSS Modules migration. |
| Stage 9 | Gemini | Node.js and Express backend, REST routes, server-side validation, CORS configuration, and removing `json-server`. |
| Stage 10 | Claude (Claude Code) | MariaDB in Docker Compose, schema with foreign keys, connection pool, parameterized queries with a LEFT JOIN, and editing from the detail page. |
| Stage 11 | Claude (Claude Code) | Register and login with bcrypt and JWT, the `requireAuth` middleware, the ownership rule (`req.user.id`), and the React auth context with private routes. |
| Stage 12 | Claude (Claude Code) | Dockerfiles for backend and frontend (multi-stage build with nginx), the full three-service `docker-compose.yml`, DB connection retries, and the clean-clone start test. |

Details per stage:
- Stage 1: Used Gemini to generate the initial HTML, CSS, and Markdown files. See `ai-log/etapa-01.md`.
- Stage 2: Used Gemini to implement the immutable array functions in JavaScript. See `ai-log/etapa-02.md`.
- Stage 3: Used Gemini to initialize the Vite + React project and adapt the mockup to JSX. See `ai-log/etapa-03.md`.
- Stage 4: Used Gemini to extract reusable React components (`JocList`, `JocCard`) and create custom Glassmorphism styling with background images. See `ai-log/etapa-04.md`.
- Stage 5: Used Gemini to implement local state (`useState`), interactive toggle/delete events, and a manual light/dark mode switch. See `ai-log/etapa-05.md`.
- Stage 6: Used Gemini to configure `json-server`, create `api.js`, and handle loading and error states with `useEffect`. See `ai-log/etapa-06.md`.
- Stage 7: Used Gemini to build the controlled form (`JocForm`) with validation, connect full CRUD actions to the API, and add `tw.json` and `data-testid` attributes. See `ai-log/etapa-07.md`.
- Stage 8: Used Gemini to set up React Router (list, detail, about, and 404 pages), create a shared `Layout`, and migrate styles to CSS Modules. See `ai-log/etapa-08.md`.
- Stage 9: Used Gemini to build the Node.js and Express backend, implement REST routes with server-side validation and CORS, and remove `json-server`. See `ai-log/etapa-09.md`.
- Stage 10: Used Claude (Claude Code) to move the data into MariaDB (Docker Compose, `schema.sql`, `db.js`), rewrite the routes with parameterized queries and a JOIN, and reuse the form for editing on the detail page. See `ai-log/etapa-10.md`.
- Stage 11: Used Claude (Claude Code) to add accounts (bcrypt password hashes, JWT tokens, `requireAuth` middleware), filter every query by the user id from the token, and build the login, register and private routes in React. See `ai-log/etapa-11.md`.
- Stage 12: Used Claude (Claude Code) to containerize the whole app (backend Dockerfile running as `node`, multi-stage frontend Dockerfile served by nginx with `try_files`), wire the three services in `docker-compose.yml`, and retry the DB connection on startup. See `ai-log/etapa-12.md`.

## How to run
Docker Desktop must be running. The whole app starts with one command:
```bash
cp .env.example .env        # then change the passwords and JWT_SECRET
docker compose up --build   # app on http://localhost:8080, API on http://localhost:3001
```
Stop: `docker compose down` (data is kept). Reset the database to the sample data: `docker compose down -v`, then `docker compose up --build`.

For development with hot reload, only the database runs in Docker:
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db   # MariaDB on DB_PORT (default 3306)
cd backend && cp .env.example .env         # same DB_* values as in the root .env, plus your own JWT_SECRET
npm install && npm run dev                 # terminal 1, port 3001
cd frontend && npm install && npm run dev  # terminal 2, port 5173
```

Demo accounts: `ana@gamevault.local` and `bogdan@gamevault.local`, password `parola123`.

## Stage 2: data logic
Plain JavaScript, no DOM. `jocuri.js` holds the array and the functions that read and change it. Results are printed in the browser console (F12).

## Stage 3: Vite and React project
The app now lives in `frontend/`, built with Vite. The data from stage 2 moved into the main component; the list is still printed raw.

## Stage 4: components
The list is rendered from the data, through two components:
`JocList` receives the whole array and renders one card per item.
`JocCard` receives a single item through props and displays it.

## Stage 5: local state and events
The list lives in React state. Checking and deleting work from the page, and the counters in the header follow automatically. A button in the header switches between light and dark mode. Changes are lost on refresh, which is what stage 6 and stage 10 fix.

## Stage 6: data from a mock API
The list is served by json-server from `db.json`. The app fetches it on load and shows a loading state and an error state.

## Stage 7: form and validation
Tasks can be added from the page. The form is controlled and validated, and every change (add, toggle, delete) goes to the API before it shows up in the list.

## Stage 8: routing and detail page
Three pages behind React Router: the list, a detail page at `/jocuri/:id`, and an about page, plus a 404 page. Component styles moved to CSS Modules.

## Stage 9: own backend
`json-server` is gone. The API is an Express server in `backend/`, with REST routes, server-side validation and CORS. Data is still kept in memory and resets on restart.

## Stage 10: MariaDB and full CRUD
MariaDB runs in Docker. Data lives in three tables (`users`, `categorii`, `jocuri`), with foreign keys, parameterized queries and a JOIN that brings the genre name with every game. Editing is done on the detail page, with the same form used for adding.

    cp .env.example .env
    docker compose up -d

## Stage 11: authentication
Register and login with hashed passwords and JWT. Every game belongs to a user, and the user id always comes from the token, never from the request body. Demo accounts: ana@gamevault.local and bogdan@gamevault.local, password parola123.

## Stage 12: Docker Compose
The whole app runs with one command: nginx serves the built frontend,
Node runs the API, MariaDB keeps the data.

    cp .env.example .env
    docker compose up --build

App: http://localhost:8080 · API: http://localhost:3001

## Status
- [x] Stage 1: static mockup
- [x] Stage 2: data logic in JavaScript
- [x] Stage 3: Vite and React project
- [x] Stage 4: components rendered from data
- [x] Stage 5: local state and events
- [x] Stage 6: loading data from a mock API
- [x] Stage 7: form and validation
- [x] Stage 8: routing and detail page
- [x] Stage 9: own backend with Express
- [x] Stage 10: MariaDB and full CRUD
- [x] Stage 11: authentication with JWT
- [x] Stage 12: Docker Compose
- [ ] Stage 13: final presentation

---

## Stage 1 Checklist

| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S1-R1 | README: description, fields, sample data, how to run | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/main/README.md) | read |
| S1-R2 | AI usage section | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/main/README.md) | read |
| S1-R3 | AI log for stage 1 | [ai-log/etapa-01.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/main/ai-log/etapa-01.md) | read |
| S1-R4 | header, form (text + select), 3 cards with own data | [index.html#L10-L55](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/1cac591ef32dce6bc025329259bf1b534f5ca7db/index.html#L10-L62) | open the page |
| S1-R5 | finished card looks different | [style.css#L115-L118](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/1cac591ef32dce6bc025329259bf1b534f5ca7db/style.css#L109-L153) | look at the card |
| S1-R6 | 2 columns on desktop, 1 under 700px | [style.css#L131-L135](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/1cac591ef32dce6bc025329259bf1b534f5ca7db/style.css#L170-L174) | resize < 700px |
| S1-R7 | visible focus, readable dark theme | [style.css#L125-L128_SI_L138-L150](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/1cac591ef32dce6bc025329259bf1b534f5ca7db/style.css#L177-L190) | Tab; dark mode |
| S1-R8 | commit "Etapa 1: Mockup HTML si CSS" pushed | [Link către commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/1cac591ef32dce6bc025329259bf1b534f5ca7db) | commit history |

## Stage 2 Checklist

| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S2-R1 | JS file linked, logs on page load | [index.html#L55](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/21d54b26113de844dea46ad9fdb60174c4c48e77/index.html#L66) | open page, F12 |
| S2-R2 | 3+ items with id, name, state, tag | [jocuri.js#L2-L6](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/21d54b26113de844dea46ad9fdb60174c4c48e77/jocuri.js#L2-L6) | read |
| S2-R3 | list, count, search, add, toggle, delete | [jocuri.js#L11-L60](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/21d54b26113de844dea46ad9fdb60174c4c48e77/jocuri.js#L10-L64) | console output |
| S2-R4 | add rejects empty name and invalid tag | [jocuri.js#L35-L42](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/21d54b26113de844dea46ad9fdb60174c4c48e77/jocuri.js#L33-L41) | last 2 console lines |
| S2-R5 | original array unchanged after add | [jocuri.js#L76](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/21d54b26113de844dea46ad9fdb60174c4c48e77/jocuri.js#L78) | console line |
| S2-R6 | README Stage 2 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/21d54b26113de844dea46ad9fdb60174c4c48e77/README.md?plain=1#L30-L31) și [etapa-02.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/21d54b26113de844dea46ad9fdb60174c4c48e77/ai-log/etapa-02.md?plain=1#L1-L16) | read |
| S2-R7 | commit "Stage 2" pushed | [Link către commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/21d54b26113de844dea46ad9fdb60174c4c48e77) | commit history |


## Stage 3 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S3-R1 | npm run dev starts without errors | [frontend/package.json](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/df9f9b3e98c471d1d96ec3bb7123155def4e85d2/frontend/package.json#L1-L27) | npm install, npm run dev |
| S3-R2 | app name and counter computed from data | [frontend/src/App.jsx#L13-L17](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/df9f9b3e98c471d1d96ec3bb7123155def4e85d2/frontend/src/App.jsx#L13-L17) | edit data, save |
| S3-R3 | data from README, not from the example | [frontend/src/App.jsx#L1-L5](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/df9f9b3e98c471d1d96ec3bb7123155def4e85d2/frontend/src/App.jsx#L1-L5) | compare with README |
| S3-R4 | stage 1 styles reused | [frontend/src/App.css](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/df9f9b3e98c471d1d96ec3bb7123155def4e85d2/frontend/src/App.css#L1-L192) | look at the page |
| S3-R5 | node_modules ignored, build passes | [frontend/.gitignore](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/df9f9b3e98c471d1d96ec3bb7123155def4e85d2/frontend/.gitignore#L1-L24) | npm run build |
| S3-R6 | README Stage 3 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/df9f9b3e98c471d1d96ec3bb7123155def4e85d2/README.md?plain=1#L1-L63) and [ai-log/etapa-03.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/df9f9b3e98c471d1d96ec3bb7123155def4e85d2/ai-log/etapa-03.md?plain=1#L1-L16) | read |
| S3-R7 | commit "Stage 3" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/df9f9b3e98c471d1d96ec3bb7123155def4e85d2) | commit history |

## Stage 4 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S4-R1 | 2+ components in src/components/ | [frontend/src/components/](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/tree/main/frontend/src/components) | open folder |
| S4-R2 | card receives data through props | [frontend/src/components/JocCard.jsx#L3-L5](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/0bd5b84924cbedcdb9fb7e1dc7d6a4bb4de27ef7/frontend/src/components/JocCard.jsx#L4-L6) | read |
| S4-R3 | map + key={id}, no console warnings | [frontend/src/components/JocList.jsx#L10-L14](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/0bd5b84924cbedcdb9fb7e1dc7d6a4bb4de27ef7/frontend/src/components/JocList.jsx#L10-L14) | F12, Console |
| S4-R4 | message for empty list | [frontend/src/components/JocList.jsx#L4-L6](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/0bd5b84924cbedcdb9fb7e1dc7d6a4bb4de27ef7/frontend/src/components/JocList.jsx#L4-L7) | set array to [] |
| S4-R5 | state changes the card look | [frontend/src/components/JocCard.jsx#L6](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/0bd5b84924cbedcdb9fb7e1dc7d6a4bb4de27ef7/frontend/src/components/JocCard.jsx#L6) | toggle a done flag |
| S4-R6 | README Stage 4 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/0bd5b84924cbedcdb9fb7e1dc7d6a4bb4de27ef7/README.md?plain=1#L1-L88) and [ai-log/etapa-04.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/0bd5b84924cbedcdb9fb7e1dc7d6a4bb4de27ef7/ai-log/etapa-04.md?plain=1#L1-L16) | read |
| S4-R7 | commit "Stage 4" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/2c3fa23c7861f595cd4e746de1a9e606898b617b) | commit history |

## Stage 5 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S5-R1 | list kept in useState, in App | [frontend/src/App.jsx#L17](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/frontend/src/App.jsx#L17) | read |
| S5-R2 | toggling changes state and card look | [frontend/src/App.jsx#L21-L25](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/frontend/src/App.jsx#L21-L25) and [frontend/src/components/JocCard.jsx#L15-L19](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/frontend/src/components/JocCard.jsx#L15-L19) | click a checkbox |
| S5-R3 | delete removes the item | [frontend/src/App.jsx#L28-L30](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/frontend/src/App.jsx#L28-L30) and [frontend/src/components/JocCard.jsx#L32-L34](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/frontend/src/components/JocCard.jsx#L30-L34) | click Delete |
| S5-R4 | header counter derived, not in state | [frontend/src/App.jsx#L41](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/frontend/src/App.jsx#L40) | toggle, watch header |
| S5-R5 | immutable updates | [frontend/src/App.jsx#L21-L30](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/frontend/src/App.jsx#L21-L30) | read |
| S5-R6 | light/dark toggle: state + html attr | [frontend/src/App.jsx#L33-L38](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/frontend/src/App.jsx#L33-L37) and [frontend/src/App.css#L22-L41](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/frontend/src/App.css#L25-L37) | click button, test themes |
| S5-R7 | no console warnings; logs | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/README.md?plain=1#L1-L99) and [ai-log/etapa-05.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/d69a2c3a43212eb20fbf474b444e615fc4176a25/ai-log/etapa-05.md?plain=1#L1-L16) | F12, Console |
| S5-R8 | commit "Stage 5" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/81c3ab72f6f60b22a8aa56a9a36f04e51b648316) | commit history |

## Stage 6 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S6-R1 | npm run api starts, route shows JSON | [frontend/package.json#L11](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/frontend/package.json#L11) and [frontend/db.json](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/frontend/db.json#L1-L9) | open localhost:3001/jocuri |
| S6-R2 | data no longer in React code | [frontend/src/App.jsx#L11](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/frontend/src/App.jsx#L11) | read |
| S6-R3 | loading message while waiting | [frontend/src/App.jsx#L12](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/frontend/src/App.jsx#L12), [frontend/src/App.jsx#L75](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/frontend/src/App.jsx#L75), [frontend/src/api.js#L2-L8](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/frontend/src/api.js#L1-L10) and [frontend/.env.example](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/frontend/.env.example#L1-L2) | --delay 4000 |
| S6-R4 | error message when API is down | [frontend/src/App.jsx#L77-L81](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/frontend/src/App.jsx#L77-L81) | stop npm run api, refresh |
| S6-R5 | fetch only in api.js, URL from env | [frontend/src/api.js#L5](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/frontend/src/api.js#L5) | search for fetch |
| S6-R6 | README Stage 6 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/README.md?plain=1#L1-L120) and [ai-log/etapa-06.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/40ca502cd71c64e33d29be87dd0be37760855299/ai-log/etapa-06.md?plain=1#L1-L16) | read |
| S6-R7 | commit "Stage 6" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/40ca502cd71c64e33d29be87dd0be37760855299) | commit history |

## Stage 7 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S7-R1 | controlled form: value + onChange on every field | [frontend/src/components/JocForm.jsx#L60-L110](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/frontend/src/components/JocForm.jsx#L60-L110) | read |
| S7-R2 | empty title shows an error, nothing is sent | [frontend/src/components/JocForm.jsx#L19-L24](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/frontend/src/components/JocForm.jsx#L19-L24) | submit empty, watch Network |
| S7-R3 | added item shows in the list and survives refresh | [frontend/src/App.jsx#L34-L38](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/frontend/src/App.jsx#L34-L38) and [frontend/src/api.js#L22-L24](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/frontend/src/api.js#L22-L24) | add, refresh |
| S7-R4 | toggle and delete survive refresh | [frontend/src/App.jsx#L40-L59](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/frontend/src/App.jsx#L40-L59) | toggle/delete, refresh |
| S7-R5 | button disabled while sending, form cleared on success | [frontend/src/components/JocForm.jsx#L49-L58](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/frontend/src/components/JocForm.jsx#L49-L58) | --delay 3000 |
| S7-R6 | tw.json and the data-testid attributes | [tw.json](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/tw.json#L1-L6) and [frontend/src/components/JocCard.jsx#L12-L24](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/frontend/src/components/JocCard.jsx#L12-L24) | querySelectorAll |
| S7-R7 | README Stage 7 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/README.md?plain=1#L1-L135) and [ai-log/etapa-07.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/bcf12630bd5a5a59487b3c79f524c53faadc69e3/ai-log/etapa-07.md?plain=1#L1-L16) | read |
| S7-R8 | commit "Stage 7" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/40ca502cd71c64e33d29be87dd0be37760855299) | commit history |

## Stage 8 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S8-R1 | header navigation changes page without reload | [frontend/src/App.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/App.jsx#L1-L19) and [frontend/src/components/Layout.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/components/Layout.jsx#L1-L45) | click links, watch Network |
| S8-R2 | click on an item opens its detail page | [frontend/src/components/JocCard.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/components/JocCard.jsx#L1-L29) and [frontend/src/pages/JocDetaliuPage.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/pages/JocDetaliuPage.jsx#L1-L65) | click a title |
| S8-R3 | refresh on the detail URL works; missing id shows an error | [frontend/src/pages/JocDetaliuPage.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/pages/JocDetaliuPage.jsx#L1-L65) | refresh /jocuri/1, open /jocuri/999 |
| S8-R4 | unknown URL shows the app 404 page | [frontend/src/App.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/App.jsx#L1-L19) and [frontend/src/pages/NotFoundPage.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/pages/NotFoundPage.jsx#L1-L12) | open /ceva |
| S8-R5 | each component has its .module.css; index.css only shared styles | [frontend/src/components](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/tree/main/frontend/src/components), [frontend/src/pages](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/tree/main/frontend/src/pages), [frontend/src/index.css](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/index.css#L1-L108) | read |
| S8-R6 | data-testid attributes from tables 7.3 and 8.2; detail route /<resource>/:id | [frontend/src/components/Layout.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/components/Layout.jsx#L1-L45), [frontend/src/components/JocCard.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/components/JocCard.jsx#L1-L29), [frontend/src/pages/JocDetaliuPage.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/frontend/src/pages/JocDetaliuPage.jsx#L1-L65), [frontend/src/pages/NotFoundPage.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/frontend/src/pages/NotFoundPage.jsx#L1-L12) | querySelectorAll in the console |
| S8-R7 | README Stage 8 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/README.md?plain=1#L1-L151) and [ai-log/etapa-08.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/c6a869e85a71b6ebc11002c913dc167229d226e4/ai-log/etapa-08.md?plain=1#L1-L16) | read |
| S8-R8 | commit "Stage 8" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/1de5905933a3b57c714224b6044baef2a676962a) | commit history |

## Stage 9 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S9-R1 | npm run dev in backend/ starts the API on 3001 | [backend/package.json](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/backend/package.json#L1-L15), [backend/src/server.js](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/backend/src/server.js#L1-L7) | run it, open /health |
| S9-R2 | all five routes answer with the right codes | [backend/src/routes/jocuri.js](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/backend/src/routes/jocuri.js#L1-L74) | curl commands |
| S9-R3 | invalid data returns 400 with a clear message | [backend/src/validation.js](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/backend/src/validation.js#L1-L56) | POST with empty title |
| S9-R4 | React app works with json-server removed | [frontend/package.json](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/backend/package.json#L1-L15), [frontend/src/api.js](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/frontend/src/api.js#L1-L41) | stop everything but backend |
| S9-R5 | no CORS errors in the browser console | [backend/src/app.js](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/backend/src/app.js#L1-L31) | open console |
| S9-R6 | README Stage 9 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/README.md?plain=1#L1-L181), [ai-log/etapa-09.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/532731917cd0e0f3b473cd0bb50c55596b331c8b/ai-log/etapa-09.md?plain=1#L1-L16) | read |
| S9-R7 | commit "Stage 9" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/532731917cd0e0f3b473cd0bb50c55596b331c8b) | commit history |
## Stage 10 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S10-R1 | three tables with primary and foreign keys | [database/schema.sql#L18-L46](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/database/schema.sql#L18-L46) | read |
| S10-R2 | data survives server and container restart | [docker-compose.yml#L17-L22](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/docker-compose.yml#L17-L22) (volume `db_data`) | restart, refresh |
| S10-R3 | list shows the category name via JOIN | [backend/src/routes/jocuri.js#L11-L16](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/backend/src/routes/jocuri.js#L11-L16) (`SELECT_JOC`) and [frontend/src/components/JocCard.jsx#L38-L41](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/frontend/src/components/JocCard.jsx#L38-L41) | open the list |
| S10-R4 | add, edit, toggle, delete from the UI | [frontend/src/pages/JocDetaliuPage.jsx#L38-L53](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/frontend/src/pages/JocDetaliuPage.jsx#L38-L53), [frontend/src/pages/JocDetaliuPage.jsx#L139-L146](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/frontend/src/pages/JocDetaliuPage.jsx#L139-L146) and [frontend/src/pages/JocuriPage.jsx#L43-L66](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/frontend/src/pages/JocuriPage.jsx#L43-L66) | try each |
| S10-R5 | no SQL built from client values | [backend/src/routes/jocuri.js](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/backend/src/routes/jocuri.js#L1-L112) (all queries use `?`) and [backend/src/app.js#L22-L30](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/backend/src/app.js#L22-L30) | search for `${` in queries |
| S10-R6 | .env not on GitHub, app user is not root | [.gitignore](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/.gitignore#L1-L6), [.env.example](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/.env.example#L1-L7), [backend/.env.example](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/backend/.env.example#L1-L8) | repo file list |
| S10-R7 | compose up starts the DB, down -v resets it | [docker-compose.yml](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/docker-compose.yml#L1-L30) | run both |
| S10-R8 | README Stage 10 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/README.md?plain=1#L81-L87) and [ai-log/etapa-10.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/eb848af648887ec46fad3f4e9ce837ea74bd74da/ai-log/etapa-10.md?plain=1#L1-L25) | read |
| S10-R9 | commit "Stage 10" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/eb848af648887ec46fad3f4e9ce837ea74bd74da) | commit history |

## Stage 11 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S11-R1 | register creates an account; password stored only as a bcrypt hash | [backend/src/routes/auth.js#L27-L54](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/backend/src/routes/auth.js#L27-L54) and [database/schema.sql#L51-L56](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/database/schema.sql#L51-L56) | SELECT parola_hash FROM users |
| S11-R2 | wrong login returns 401 with a message that does not say what was wrong | [backend/src/routes/auth.js#L57-L73](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/backend/src/routes/auth.js#L57-L73) | wrong password, unknown email |
| S11-R3 | protected route returns 401 without token | [backend/src/app.js#L17-L19](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/backend/src/app.js#L17-L19), [backend/src/middleware/auth.js](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/backend/src/middleware/auth.js#L1-L18) | curl without header |
| S11-R4 | two users see different lists | [backend/src/routes/jocuri.js#L46-L53](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/backend/src/routes/jocuri.js#L46-L53) (`req.user.id`) | log in as Ana, then Bogdan |
| S11-R5 | another user's item gives 404 on read, update and delete | [backend/src/routes/jocuri.js#L31-L43](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/backend/src/routes/jocuri.js#L31-L43) (`loadJoc`) | curl with Ana's token on Bogdan's id |
| S11-R6 | user_id comes only from req.user.id | [backend/src/routes/jocuri.js](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/backend/src/routes/jocuri.js#L1-L112) | search for DEMO_USER_ID, req.body.user_id |
| S11-R7 | refresh keeps the session, logout closes it | [frontend/src/auth/AuthContext.jsx#L11-L25](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/frontend/src/auth/AuthContext.jsx#L11-L25), [frontend/src/auth/ProtectedRoute.jsx](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/frontend/src/auth/ProtectedRoute.jsx#L1-L14), [frontend/src/components/Layout.jsx#L19-L22](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/frontend/src/components/Layout.jsx#L19-L22) | refresh, then Ieșire |
| S11-R8 | README Stage 11 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/README.md?plain=1#L91-L92) and [ai-log/etapa-11.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/9768486b5f97c0dcf4f68fe499e7f12f761943af/ai-log/etapa-11.md?plain=1#L1-L26) | read |
| S11-R9 | commit "Stage 11" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/9768486b5f97c0dcf4f68fe499e7f12f761943af) | commit history |

## Stage 12 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S12-R1 | on a clean clone, compose up --build starts all three services | [docker-compose.yml](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/docker-compose.yml#L1-L65), [backend/Dockerfile](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/backend/Dockerfile#L1-L18), [frontend/Dockerfile](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/frontend/Dockerfile#L1-L16) | clone, `cp .env.example .env`, `docker compose up --build` |
| S12-R2 | app opens on 8080 and login works | [docker-compose.yml#L33](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/docker-compose.yml#L33) (`CORS_ORIGIN`) and [docker-compose.yml#L55](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/docker-compose.yml#L55) (`VITE_API_URL`) | open localhost:8080, log in as ana@gamevault.local |
| S12-R3 | refresh on a detail page is not a 404 | [frontend/nginx.conf#L7-L10](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/frontend/nginx.conf#L7-L10) (`try_files`) | refresh /jocuri/1 |
| S12-R4 | data survives compose down + up | [docker-compose.yml#L17](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/docker-compose.yml#L17) and [docker-compose.yml#L63-L65](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/docker-compose.yml#L63-L65) (`db_data`, `uploads_data`) | down, up, check |
| S12-R5 | .env.example in the repo, .env not | [.env.example](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/.env.example#L1-L11), [.gitignore](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/.gitignore#L1-L6) | repo file list |
| S12-R6 | package-lock.json committed for both projects | [backend/package-lock.json](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/backend/package-lock.json), [frontend/package-lock.json](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/frontend/package-lock.json) | repo file list |
| S12-R7 | README Stage 12 section + AI log | [README.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/README.md?plain=1#L101-L108) and [ai-log/etapa-12.md](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/blob/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06/ai-log/etapa-12.md?plain=1#L1-L36) | read |
| S12-R8 | commit "Stage 12" pushed | [Link to commit](https://github.com/vladthebest7122/ProiectTW-Biblioteca-de-Jocuri-Video/commit/cf076920c0ac90f37e3d901e0ddc0a7de2bdce06) | commit history |
