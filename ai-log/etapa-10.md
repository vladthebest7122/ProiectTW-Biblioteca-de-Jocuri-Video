# Etapa 10: Jurnal AI

## Instrumente folosite
- Claude (Claude Code, agent care lucrează direct în repository)

## Conversații
Conversația a avut loc într-un proiect Claude (Claude Code); nu are link public de partajare.

## Solicitări principale
### 1. Refacerea completă a Etapei 10 după ghid
- **Întrebat:** Refacerea completă a Etapei 10 după ghidul oficial (PDF), pornind de la varianta începută de mine, apoi Etapa 11.
- **Primit:** `docker-compose.yml` cu MariaDB 11.4, volum și healthcheck; `database/schema.sql` cu tabelele `users`, `categorii` și `jocuri` (chei primare, chei străine cu `ON DELETE CASCADE` / `SET NULL`, `ENUM` pentru platformă, `BOOLEAN` pentru terminat); `backend/src/db.js` cu pool de conexiuni; rutele `/jocuri` rescrise cu interogări parametrizate și `LEFT JOIN`; ruta nouă `/categorii`; tratarea erorii `ER_NO_REFERENCED_ROW_2` ca 400.
- **Modificat sau respins:** Am păstrat câmpul `imagine` din etapele anterioare, dar l-am făcut opțional (`NULL` în baza de date), pentru că imaginea implicită `/default-game.jpg` din prima variantă nu exista în `public/`. Genurile din baza de date (RPG, Acțiune, Shooter, Platformer) sunt cele din modelul de date din README.

### 2. Editare din pagina de detaliu
- **Întrebat:** Formularul refolosibil pentru adăugare și editare, plus butoanele Editează și Șterge pe pagina de detaliu.
- **Primit:** `JocForm` cu `initial`, `onSubmit`, `submitLabel`, `resetDupaSalvare` și `arataStatus`; select pentru gen (`form-categorie_id`) și bifă `form-terminat`; `JocDetaliuPage` cu două moduri (afișare / editare) și atributele `detail-edit` și `detail-delete`.
- **Modificat sau respins:** Am păstrat coperta cu imaginea jocului din Etapa 8 în modul de afișare; în modul de editare pagina folosește panoul simplu, ca textul formularului să rămână lizibil. Am adăugat clasele comune `.btn` și `.btn-danger` în `index.css`, care lipseau.

### 3. Verificare
- **Întrebat:** Testarea cerințelor din tabelul 10.5.
- **Primit:** Teste cu curl: categoria 99 dă 400, titlul `x'); DROP TABLE jocuri; --` se salvează ca text (201), `GET /jocuri/1 OR 1=1` dă 400, modificarea rămâne după repornirea serverului; editarea și ștergerea testate în browser.

## Ce am învățat
Am înțeles de ce semnul `?` din interogări oprește SQL injection: valoarea călătorește separat de textul comenzii, deci nu poate deveni cod SQL. Am învățat că scriptul din `docker-entrypoint-initdb.d` rulează doar pe un volum gol, deci după o modificare a schemei trebuie `docker compose down -v`, și că MariaDB întoarce `BOOLEAN` ca 0 sau 1, de aceea rândurile se mapează cu `Boolean(...)` înainte de a ajunge în React.
