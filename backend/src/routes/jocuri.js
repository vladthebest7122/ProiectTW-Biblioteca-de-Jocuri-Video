import { Router } from "express";
import { pool } from "../db.js";
import { parseId, valideazaJoc } from "../validation.js";

const router = Router();

// Regula de proprietate: fiecare interogare filtrează după req.user.id,
// adică după id-ul din token, niciodată după un user_id trimis de client.

// JOIN cu categorii, ca răspunsul să conțină și numele categoriei (genul)
export const SELECT_JOC = `
  SELECT j.id, j.titlu, j.terminat, j.progres, j.progres_anterior, j.nota, j.recenzie, j.platforma, j.imagine, j.categorie_id,
         c.nume AS categorie_nume, j.created_at
  FROM jocuri j
  LEFT JOIN categorii c ON c.id = j.categorie_id
`;

// MariaDB întoarce BOOLEAN ca 0 sau 1.
// progres_anterior e folosit doar pe server, nu se trimite clientului.
// Nota și recenzia rămân salvate și după debifarea „terminat”, dar se trimit
// doar cât timp jocul e terminat; la o nouă bifare reapar.
export function mapJoc(row) {
  const { progres_anterior, ...joc } = row;
  const terminat = Boolean(row.terminat);
  return {
    ...joc,
    terminat,
    nota: terminat ? row.nota : null,
    recenzie: terminat ? row.recenzie : null,
  };
}

// Rating-ul și recenzia se pot da doar unui joc terminat (null = ștergere, permisă oricând)
function areRatingSauRecenzie(date) {
  return (
    (date.nota !== undefined && date.nota !== null) ||
    (date.recenzie !== undefined && date.recenzie !== null)
  );
}
const EROARE_RATING = "Rating-ul și recenzia se pot adăuga doar la jocurile terminate";

async function getJoc(id, userId, { brut = false } = {}) {
  const [rows] = await pool.query(
    `${SELECT_JOC} WHERE j.id = ? AND j.user_id = ?`,
    [id, userId]
  );
  if (!rows.length) return null;
  // brut = rândul cu progres_anterior inclus, pentru logica din PATCH
  return brut ? { ...rows[0], terminat: Boolean(rows[0].terminat) } : mapJoc(rows[0]);
}

// Validează :id și încarcă elementul, sau răspunde cu 400 / 404
async function loadJoc(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id invalid" });
    return null;
  }
  const joc = await getJoc(id, req.user.id, { brut: true });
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
  if (joc) res.json(mapJoc(joc));
});

// POST /jocuri
router.post("/", async (req, res) => {
  const { erori, date } = valideazaJoc(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }

  if (!date.terminat && areRatingSauRecenzie(date)) {
    return res.status(400).json({ error: EROARE_RATING });
  }

  // Un joc adăugat direct ca terminat are bara la 100%, iar procentul primit
  // rămâne ca stare anterioară, pentru o eventuală debifare
  let progresAnterior = null;
  if (date.terminat) {
    progresAnterior = date.progres;
    date.progres = 100;
  }

  // Semnele de întrebare țin datele în afara textului SQL: fără SQL injection
  const [result] = await pool.query(
    `INSERT INTO jocuri (user_id, categorie_id, titlu, terminat, progres, progres_anterior, nota, recenzie, platforma, imagine)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      date.categorie_id,
      date.titlu,
      date.terminat,
      date.progres,
      progresAnterior,
      date.nota ?? null,
      date.recenzie ?? null,
      date.platforma,
      date.imagine,
    ]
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

  if (Object.keys(date).length === 0) {
    return res.status(400).json({ error: "Nimic de actualizat" });
  }

  // Bara de progres și butonul „terminat”
  // Bara adusă la 100% bifează automat „terminat”
  if (date.progres === 100 && !joc.terminat && date.terminat === undefined) {
    date.terminat = true;
  }
  const terminatNou = date.terminat ?? joc.terminat;
  if (!terminatNou && areRatingSauRecenzie(date)) {
    return res.status(400).json({ error: EROARE_RATING });
  }
  if (date.progres !== undefined && joc.terminat && terminatNou) {
    // bara se modifică manual doar până la terminarea jocului
    return res
      .status(400)
      .json({ error: "Progresul unui joc terminat nu se poate modifica" });
  }
  if (!joc.terminat && terminatNou) {
    // bifare: se reține procentul de până acum, bara merge la 100%.
    // Dacă bifarea vine din tragerea barei la 100%, se reține procentul salvat
    // înainte, ca la debifare bara să nu rămână tot la 100%.
    date.progres_anterior =
      date.progres !== undefined && date.progres < 100 ? date.progres : joc.progres;
    date.progres = 100;
  } else if (joc.terminat && !terminatNou) {
    // debifare: bara revine la procentul de dinainte de bifare
    date.progres = date.progres ?? joc.progres_anterior ?? 0;
    date.progres_anterior = null;
  }

  // doar câmpurile acceptate de valideazaJoc, plus progres_anterior calculat mai sus
  const coloane = Object.keys(date);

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
