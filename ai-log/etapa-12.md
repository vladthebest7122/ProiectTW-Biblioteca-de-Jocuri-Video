# Etapa 12: Jurnal AI

## Instrumente folosite
- Claude (Claude Code, agent care lucrează direct în repository)

## Conversații
Conversația a avut loc într-un proiect Claude (Claude Code), același ca pentru etapele 10 și 11; nu are link public de partajare.

## Solicitări principale
### 1. Backendul în container
- **Întrebat:** Etapa 12 după ghidul oficial (PDF): întreaga aplicație pornită cu `docker compose up --build`.
- **Primit:** `server.js` cu funcția `asteaptaDb` (10 încercări, la 3 secunde), `backend/Dockerfile` pe `node:22-alpine` cu `npm ci --omit=dev` și `USER node`, plus `backend/.dockerignore`.
- **Modificat sau respins:** Față de ghid, migrările din `migrari.js` rulează în continuare după conectare, ca o bază mai veche să primească tabelele și coloanele noi. Pozele de profil se salvează în `uploads/`, iar containerul nu rulează ca root, deci Dockerfile-ul creează folderul `uploads/avatare` și îl dă utilizatorului `node`; `uploads` e adăugat și în `.dockerignore`.

### 2. Frontendul servit de nginx
- **Întrebat:** Dockerfile în doi pași pentru React și configurarea nginx.
- **Primit:** `frontend/Dockerfile` (build cu Node, apoi doar `dist/` copiat în `nginx:1.27-alpine`), `VITE_API_URL` ca argument de build, `frontend/nginx.conf` cu `try_files $uri $uri/ /index.html` și cache lung pentru `/assets/`, plus `frontend/.dockerignore`.
- **Modificat sau respins:** Nimic; am verificat că imaginea finală nu conține Node și are aproximativ 80 MB, față de 260 MB cât are imaginea backendului.

### 3. Compose cu trei servicii
- **Întrebat:** `docker-compose.yml` complet și `.env.example` care pornește aplicația așa cum este.
- **Primit:** serviciile `db`, `backend` și `frontend`, cu `DB_HOST: db`, `CORS_ORIGIN` pe portul 8080, `depends_on` cu `condition: service_healthy` și `${JWT_SECRET:?...}` pentru secrete; `.env.example` cu porturile și un `JWT_SECRET` de test de peste 32 de caractere.
- **Modificat sau respins:** Numele bazei, utilizatorul și containerele sunt adaptate temei (`gamevault`). Am adăugat al doilea volum, `uploads_data`, ca pozele de profil să rămână după `docker compose down`, la fel ca datele din `db_data`. Baza nu mai publică portul 3306; pentru lucrul cu `npm run dev` am adăugat `docker-compose.dev.yml`, care publică doar portul bazei.

### 4. Testul de pornire de la zero
- **Întrebat:** Verificarea de la pasul 7, pe o copie curată a proiectului.
- **Primit:** pe o copie fără `node_modules` și fără `.env`: `cp .env.example .env`, `docker compose up --build -d`. Cele trei servicii au pornit; `/health` pe 3001 răspunde `ok`; `/` și `/jocuri/1` pe 8080 întorc aplicația (200, nu 404-ul lui nginx); preflight-ul CORS de la `http://localhost:8080` e acceptat; autentificarea cu contul Anei funcționează. Un joc adăugat și o poză de profil încărcată au rămas după `docker compose down` și `up -d`. Cu baza oprită, backendul a numărat încercările și s-a conectat când baza a pornit din nou.
- **Modificat sau respins:** Nimic.

### 5. Funcționalități adăugate după Etapa 11
- **Întrebat:** Funcționalități proprii, dincolo de ghid, care apar pentru prima dată pe GitHub în commitul acestei etape.
- **Primit:** bara de progres pentru fiecare joc, nota și recenzia, profil customizabil (nickname, bio, culoare, poză de profil încărcată pe server), meniu lateral, prieteni (cod unic, cereri de prietenie, pagina Comunitate) și chat între prieteni. Schimbările de schemă trec prin `backend/src/migrari.js`, care rulează la pornirea serverului și verifică întâi dacă mai e nevoie de fiecare migrare.
- **Modificat sau respins:** Tipul real al pozei de profil se verifică din primii octeți ai fișierului, nu din antetul trimis de client, iar fișierele se servesc cu `X-Content-Type-Options: nosniff`.

## Ce am învățat
Codul React rulează în browser, nu în container, deci `VITE_API_URL` trebuie să fie adresa văzută de pe calculator (`http://localhost:3001`), nu numele serviciului `backend`, pe care browserul nu îl poate rezolva. Tot de aceea adresa se dă ca argument de build: Vite o scrie în fișierele JavaScript la `npm run build`. În rețeaua compose, numele serviciului ține loc de adresă, deci backendul vorbește cu `db`, nu cu `localhost`. Ordinea liniilor din Dockerfile contează pentru cache: dependențele se instalează înaintea copierii codului. Orice fișier scris de aplicație (baza de date, dar și pozele încărcate) are nevoie de un volum, altfel dispare odată cu containerul.
