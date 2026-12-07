import { Router } from "express";
import { pool } from "../db.js";
import { parseId, valideazaJoc } from "../validation.js";

const router = Router();

// Regula de proprietate: fiecare interogare filtrează după req.user.id,
// adică după id-ul din token, niciodată după un user_id trimis de client.

// JOIN cu categorii, ca răspunsul să conțină și numele categoriei (genul)
const SELECT_JOC = `
  SELECT j.id, j.titlu, j.terminat, j.platforma, j.imagine, j.categorie_id,
         c.nume AS categorie_nume, j.created_at
  FROM jocuri j
  LEFT JOIN categorii c ON c.id = j.categorie_id
`;

// MariaDB întoarce BOOLEAN ca 0 sau 1
function mapJoc(row) {
  return { ...row, terminat: Boolean(row.terminat) };
}

async function getJoc(id, userId) {
  const [rows] = await pool.query(
    `${SELECT_JOC} WHERE j.id = ? AND j.user_id = ?`,
    [id, userId]
  );
  return rows.length ? mapJoc(rows[0]) : null;
}

// Validează :id și încarcă elementul, sau răspunde cu 400 / 404
async function loadJoc(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id invalid" });
    return null;
  }
  const joc = await getJoc(id, req.user.id);
  if (!joc) {
    res.status(404).json({ error: "Jocul nu există" });
    return null;
  }
  return joc;
}

// GET /jocuri
router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    `${SELECT_JOC} WHERE j.user_id = ? ORDER BY j.terminat ASC, j.created_at DESC, j.id DESC`,
    [req.user.id]
  );
  res.json(rows.map(mapJoc));
});

// GET /jocuri/:id
router.get("/:id", async (req, res) => {
  const joc = await loadJoc(req, res);
  if (joc) res.json(joc);
});

// POST /jocuri
router.post("/", async (req, res) => {
  const { erori, date } = valideazaJoc(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }

  // Semnele de întrebare țin datele în afara textului SQL: fără SQL injection
  const [result] = await pool.query(
    `INSERT INTO jocuri (user_id, categorie_id, titlu, terminat, platforma, imagine)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, date.categorie_id, date.titlu, date.terminat, date.platforma, date.imagine]
  );
  res.status(201).json(await getJoc(result.insertId, req.user.id));
});

// PATCH /jocuri/:id (modificare parțială)
router.patch("/:id", async (req, res) => {
  const joc = await loadJoc(req, res);
  if (!joc) return;

  const { erori, date } = valideazaJoc(req.body ?? {}, { partial: true });
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }

  const coloane = Object.keys(date); // doar câmpurile acceptate de valideazaJoc
  if (coloane.length === 0) {
    return res.status(400).json({ error: "Nimic de actualizat" });
  }

  const set = coloane.map((col) => `${col} = ?`).join(", ");
  await pool.query(
    `UPDATE jocuri SET ${set} WHERE id = ? AND user_id = ?`,
    [...coloane.map((col) => date[col]), joc.id, req.user.id]
  );
  res.json(await getJoc(joc.id, req.user.id));
});

// DELETE /jocuri/:id
router.delete("/:id", async (req, res) => {
  const joc = await loadJoc(req, res);
  if (!joc) return;

  await pool.query("DELETE FROM jocuri WHERE id = ? AND user_id = ?", [
    joc.id,
    req.user.id,
  ]);
  res.status(204).end();
});

export default router;
