# Etapa 11: Jurnal AI

## Instrumente folosite
- Claude (Claude Code, agent care lucrează direct în repository)

## Conversații
Conversația a avut loc într-un proiect Claude (Claude Code), aceeași ca pentru Etapa 10; nu are link public de partajare.

## Solicitări principale
### 1. Autentificare pe server
- **Întrebat:** Etapa 11 după ghidul oficial (PDF): conturi de utilizator, parole cu hash, JWT și rute protejate.
- **Primit:** `backend/src/routes/auth.js` (`POST /auth/register`, `POST /auth/login`, `GET /auth/me`), `backend/src/middleware/auth.js` cu `requireAuth`, ruta `/jocuri` protejată în `app.js`, verificarea lui `JWT_SECRET` la pornire în `server.js` și cele două variabile noi în `backend/.env.example`.
- **Modificat sau respins:** Conturile demo sunt adaptate temei: `ana@gamevault.local` și `bogdan@gamevault.local`, cu parola `parola123`; hash-ul bcrypt din `schema.sql` a fost generat local cu `bcryptjs`, nu copiat din ghid. Ana are jocurile din modelul de date (The Witcher 3, God of War, Halo Infinite), iar Bogdan are alte două (Hollow Knight, Minecraft).

### 2. Regula de proprietate
- **Întrebat:** Înlocuirea utilizatorului demo din Etapa 10 cu utilizatorul din token.
- **Primit:** `DEMO_USER_ID` a dispărut din `routes/jocuri.js`; toate cele cinci locuri folosesc `req.user.id`. Un `user_id` trimis în corpul cererii este ignorat, deoarece `valideazaJoc` păstrează doar câmpurile cunoscute.
- **Modificat sau respins:** Nimic; am verificat cu curl că Ana primește 404 la GET, PATCH și DELETE pe jocul lui Bogdan și că un `user_id: 2` trimis la POST nu are efect.

### 3. Autentificare în React
- **Întrebat:** Contextul de autentificare, rutele private și paginile de autentificare.
- **Primit:** `auth/AuthContext.jsx`, `auth/ProtectedRoute.jsx`, `pages/LoginPage.jsx`, `pages/RegisterPage.jsx`, `pages/AuthForm.module.css`, token salvat în `localStorage` și trimis automat din `api.js`, antetul cu numele utilizatorului și butonul Ieșire (`data-testid="logout"`).
- **Modificat sau respins:** Am păstrat butonul de temă luminoasă/întunecată din antet. Stilurile formularelor și ale butonului Ieșire folosesc variabilele temei proprii (efectul de sticlă), nu culorile din exemplul TaskFlow, ca să fie lizibile în ambele teme.

## Ce am învățat
Am înțeles că bcrypt nu se decriptează: la autentificare se calculează din nou hash-ul și se compară, iar salt-ul face ca doi utilizatori cu aceeași parolă să aibă hash-uri diferite. Conținutul unui JWT se poate citi de oricine (este doar base64url), dar nu se poate modifica fără secret, de aceea id-ul utilizatorului se ia exclusiv din token. Răspunsul 404 (nu 403) pentru jocul altui utilizator nu confirmă nici măcar că elementul există. Păstrarea token-ului în `localStorage` este simplă, dar orice script din pagină îl poate citi; aplicațiile reale preferă cookie-uri `httpOnly`.
