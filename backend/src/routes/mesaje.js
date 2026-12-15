import { Router } from "express";
import { pool } from "../db.js";
import { parseId } from "../validation.js";
import { suntPrieteni } from "./prieteni.js";

const router = Router();

const TEXT_MAX = 1000;
const PAGINA = 50;

// Chatul funcționează prin „polling”: pagina cere la câteva secunde doar
// mesajele mai noi decât ultimul primit (?dupa=<id>). Nu e nevoie de WebSocket.

function mapMesaj(r, eu) {
  return {
    id: r.id,
    text: r.text,
    de_la_mine: r.expeditor_id === eu,
    citit: Boolean(r.citit),
    created_at: r.created_at,
  };
}

// GET /mesaje: conversațiile, una pentru fiecare prieten, cu ultimul mesaj și
// numărul de mesaje necitite; cele mai recente sus
router.get("/", async (req, res) => {
  const eu = req.user.id;
  const [rows] = await pool.query(
    `SELECT u.id, u.nume, u.nickname, u.avatar, u.culoare_profil,
            ultim.id AS mesaj_id, ultim.text, ultim.expeditor_id, ultim.created_at,
            (SELECT COUNT(*) FROM mesaje n
             WHERE n.expeditor_id = u.id AND n.destinatar_id = ? AND n.citit = FALSE) AS necitite
     FROM prietenii p
     JOIN users u ON u.id = IF(p.user_mic = ?, p.user_mare, p.user_mic)
     LEFT JOIN mesaje ultim ON ultim.id = (
       SELECT MAX(m.id) FROM mesaje m
       WHERE (m.expeditor_id = ? AND m.destinatar_id = u.id)
          OR (m.expeditor_id = u.id AND m.destinatar_id = ?)
     )
     WHERE (p.user_mic = ? OR p.user_mare = ?) AND p.status = 'acceptata'
     ORDER BY ultim.id IS NULL, ultim.id DESC, COALESCE(u.nickname, u.nume) ASC`,
    [eu, eu, eu, eu, eu, eu]
  );
  res.json(
    rows.map((r) => ({
      id: r.id,
      nume: r.nume,
      nickname: r.nickname,
      avatar: r.avatar,
      culoare_profil: r.culoare_profil,
      necitite: Number(r.necitite),
      ultimul_mesaj: r.mesaj_id
        ? { text: r.text, de_la_mine: r.expeditor_id === eu, created_at: r.created_at }
        : null,
    }))
  );
});

// GET /mesaje/:userId?dupa=<id>  sau  ?inainte=<id>
// Fără parametri: ultimele 50 de mesaje. dupa = mesajele noi (polling),
// inainte = mesajele mai vechi (butonul „mesaje mai vechi”).
// Mesajele primite se marchează ca citite.
router.get("/:userId", async (req, res) => {
  const eu = req.user.id;
  const el = parseId(req.params.userId);
  if (!el) return res.status(400).json({ error: "Id invalid" });
  if (!(await suntPrieteni(eu, el))) {
    return res.status(403).json({ error: "Poți vorbi doar cu prietenii tăi" });
  }

  const dupa = req.query.dupa !== undefined ? parseId(req.query.dupa) : null;
  const inainte = req.query.inainte !== undefined ? parseId(req.query.inainte) : null;
  if ((req.query.dupa !== undefined && !dupa) || (req.query.inainte !== undefined && !inainte)) {
    return res.status(400).json({ error: "Parametru invalid" });
  }

  const conversatie = `((expeditor_id = ? AND destinatar_id = ?) OR (expeditor_id = ? AND destinatar_id = ?))`;
  const params = [eu, el, el, eu];
  let rows;
  if (dupa) {
    [rows] = await pool.query(
      `SELECT * FROM mesaje WHERE ${conversatie} AND id > ? ORDER BY id ASC LIMIT ?`,
      [...params, dupa, PAGINA * 4]
    );
  } else {
    // ultimele PAGINA mesaje (sau cele dinaintea lui „inainte”), apoi în ordine cronologică
    [rows] = await pool.query(
      `SELECT * FROM mesaje WHERE ${conversatie} ${inainte ? "AND id < ?" : ""}
       ORDER BY id DESC LIMIT ?`,
      inainte ? [...params, inainte, PAGINA + 1] : [...params, PAGINA + 1]
    );
    rows.reverse();
  }

  // un rând în plus față de pagină înseamnă că mai există mesaje mai vechi
  const maiSuntVechi = !dupa && rows.length > PAGINA;
  if (maiSuntVechi) rows.shift();

  await pool.query(
    "UPDATE mesaje SET citit = TRUE WHERE expeditor_id = ? AND destinatar_id = ? AND citit = FALSE",
    [el, eu]
  );

  // până unde a citit celălalt mesajele mele (pentru „văzut”)
  const [[citit]] = await pool.query(
    `SELECT COALESCE(MAX(id), 0) AS id FROM mesaje
     WHERE expeditor_id = ? AND destinatar_id = ? AND citit = TRUE`,
    [eu, el]
  );

  res.json({
    mesaje: rows.map((r) => mapMesaj(r, eu)),
    mai_sunt_vechi: maiSuntVechi,
    ultimul_citit: Number(citit.id),
  });
});

// POST /mesaje/:userId cu { text }
router.post("/:userId", async (req, res) => {
  const eu = req.user.id;
  const el = parseId(req.params.userId);
  if (!el) return res.status(400).json({ error: "Id invalid" });

  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) return res.status(400).json({ error: "Mesajul nu poate fi gol" });
  if (text.length > TEXT_MAX) {
    return res.status(400).json({ error: `Mesajul are maximum ${TEXT_MAX} de caractere` });
  }
  if (!(await suntPrieteni(eu, el))) {
    return res.status(403).json({ error: "Poți vorbi doar cu prietenii tăi" });
  }

  const [result] = await pool.query(
    "INSERT INTO mesaje (expeditor_id, destinatar_id, text) VALUES (?, ?, ?)",
    [eu, el, text]
  );
  const [[rand]] = await pool.query("SELECT * FROM mesaje WHERE id = ?", [result.insertId]);
  res.status(201).json(mapMesaj(rand, eu));
});

export default router;
