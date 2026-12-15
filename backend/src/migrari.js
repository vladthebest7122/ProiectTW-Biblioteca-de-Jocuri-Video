import { pool } from "./db.js";
import { seteazaCodNou } from "./codPrieten.js";

// schema.sql rulează doar la prima pornire a containerului (volum gol).
// Pentru o bază creată deja, coloanele noi se adaugă aici, la pornirea serverului.
// Fiecare migrare verifică întâi dacă mai e nevoie de ea, deci poate rula de oricâte ori.

async function existaColoana(tabela, coloana) {
  const [rows] = await pool.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tabela, coloana]
  );
  return rows.length > 0;
}

async function existaIndex(tabela, index) {
  const [rows] = await pool.query(
    `SELECT 1 FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [tabela, index]
  );
  return rows.length > 0;
}

export async function ruleazaMigrari() {
  // Bara de progres: procentul curent și procentul de dinainte de bifarea „terminat”
  if (!(await existaColoana("jocuri", "progres"))) {
    await pool.query(
      "ALTER TABLE jocuri ADD COLUMN progres TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER terminat"
    );
    // jocurile deja terminate pornesc de la 100%
    await pool.query("UPDATE jocuri SET progres = 100 WHERE terminat = TRUE");
    console.log("Migrare: am adăugat coloana jocuri.progres");
  }

  if (!(await existaColoana("jocuri", "progres_anterior"))) {
    await pool.query(
      "ALTER TABLE jocuri ADD COLUMN progres_anterior TINYINT UNSIGNED NULL AFTER progres"
    );
    console.log("Migrare: am adăugat coloana jocuri.progres_anterior");
  }

  // Rating (nota 1-5) și recenzie, permise doar la jocurile terminate
  if (!(await existaColoana("jocuri", "nota"))) {
    await pool.query(
      "ALTER TABLE jocuri ADD COLUMN nota TINYINT UNSIGNED NULL AFTER progres_anterior"
    );
    console.log("Migrare: am adăugat coloana jocuri.nota");
  }

  if (!(await existaColoana("jocuri", "recenzie"))) {
    await pool.query(
      "ALTER TABLE jocuri ADD COLUMN recenzie VARCHAR(1000) NULL AFTER nota"
    );
    console.log("Migrare: am adăugat coloana jocuri.recenzie");
  }

  // Profilul utilizatorului: nickname, biografie, poză, culoare, jocul din vitrină
  // și vizibilitatea profilului pentru ceilalți utilizatori
  const coloaneProfil = [
    ["nickname", "VARCHAR(32) NULL AFTER nume"],
    ["bio", "VARCHAR(500) NULL AFTER nickname"],
    ["avatar", "VARCHAR(255) NULL AFTER bio"],
    ["culoare_profil", "VARCHAR(20) NOT NULL DEFAULT 'violet' AFTER avatar"],
    ["joc_vitrina_id", "INT UNSIGNED NULL AFTER culoare_profil"],
    ["profil_public", "BOOLEAN NOT NULL DEFAULT TRUE AFTER joc_vitrina_id"],
  ];
  for (const [coloana, definitie] of coloaneProfil) {
    if (!(await existaColoana("users", coloana))) {
      await pool.query(`ALTER TABLE users ADD COLUMN ${coloana} ${definitie}`);
      console.log(`Migrare: am adăugat coloana users.${coloana}`);
    }
  }

  // Prieteni: fiecare utilizator are un cod unic pe care îl poate da altora
  if (!(await existaColoana("users", "cod_prieten"))) {
    await pool.query("ALTER TABLE users ADD COLUMN cod_prieten CHAR(8) NULL AFTER profil_public");
    console.log("Migrare: am adăugat coloana users.cod_prieten");
  }
  if (!(await existaIndex("users", "uq_users_cod_prieten"))) {
    await pool.query("ALTER TABLE users ADD UNIQUE INDEX uq_users_cod_prieten (cod_prieten)");
  }
  // utilizatorii existenți (inclusiv cei demo, dacă nu au cod) primesc unul
  const [faraCod] = await pool.query("SELECT id FROM users WHERE cod_prieten IS NULL");
  for (const { id } of faraCod) await seteazaCodNou(id);
  if (faraCod.length) console.log(`Migrare: am generat ${faraCod.length} coduri de prieten`);

  // Prieteniile și cererile de prietenie: un singur rând pentru o pereche de utilizatori.
  // user_mic < user_mare, astfel încât perechea (A, B) și (B, A) să fie același rând.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS prietenii (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_mic INT UNSIGNED NOT NULL,
      user_mare INT UNSIGNED NOT NULL,
      expeditor_id INT UNSIGNED NOT NULL,
      status ENUM('in_asteptare', 'acceptata') NOT NULL DEFAULT 'in_asteptare',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      acceptata_at TIMESTAMP NULL,
      CONSTRAINT fk_prietenii_mic FOREIGN KEY (user_mic) REFERENCES users (id) ON DELETE CASCADE,
      CONSTRAINT fk_prietenii_mare FOREIGN KEY (user_mare) REFERENCES users (id) ON DELETE CASCADE,
      CONSTRAINT fk_prietenii_expeditor FOREIGN KEY (expeditor_id) REFERENCES users (id) ON DELETE CASCADE,
      UNIQUE KEY uq_prietenii_pereche (user_mic, user_mare),
      INDEX idx_prietenii_mare (user_mare)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Mesajele din chat (doar între prieteni, verificat în backend)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS mesaje (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      expeditor_id INT UNSIGNED NOT NULL,
      destinatar_id INT UNSIGNED NOT NULL,
      text VARCHAR(1000) NOT NULL,
      citit BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_mesaje_expeditor FOREIGN KEY (expeditor_id) REFERENCES users (id) ON DELETE CASCADE,
      CONSTRAINT fk_mesaje_destinatar FOREIGN KEY (destinatar_id) REFERENCES users (id) ON DELETE CASCADE,
      INDEX idx_mesaje_conversatie (expeditor_id, destinatar_id, id),
      INDEX idx_mesaje_necitite (destinatar_id, citit)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);
}
