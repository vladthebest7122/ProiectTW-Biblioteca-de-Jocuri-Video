import { Router } from "express";
import { pool } from "../db.js";
import { parseId } from "../validation.js";
import { normalizeazaCod, seteazaCodNou } from "../codPrieten.js";

const router = Router();

const CAUTARE_MIN = 2;
const CAUTARE_MAX = 50;
const CAUTARE_LIMITA = 20;

// O pereche de utilizatori are un singur rând în prietenii (user_mic < user_mare)
function pereche(a, b) {
  return a < b ? [a, b] : [b, a];
}

// Rândul din prietenii dintre doi utilizatori, sau null
export async function relatieIntre(a, b) {
  const [mic, mare] = pereche(a, b);
  const [rows] = await pool.query(
    "SELECT id, expeditor_id, status FROM prietenii WHERE user_mic = ? AND user_mare = ?",
    [mic, mare]
  );
  return rows[0] ?? null;
}

export async function suntPrieteni(a, b) {
  const rel = await relatieIntre(a, b);
  return rel?.status === "acceptata";
}

// Relația văzută de utilizatorul curent: ce buton îi arătăm în interfață
export function statusRelatie(rel, eu) {
  if (!rel) return "niciuna";
  if (rel.status === "acceptata") return "prieteni";
  return rel.expeditor_id === eu ? "cerere_trimisa" : "cerere_primita";
}

// Datele publice ale celuilalt utilizator dintr-o prietenie
const SELECT_CELALALT = `
  SELECT p.id AS relatie_id, p.status, p.expeditor_id, p.created_at, p.acceptata_at,
         u.id, u.nume, u.nickname, u.avatar, u.culoare_profil, u.profil_public
  FROM prietenii p
  JOIN users u ON u.id = IF(p.user_mic = ?, p.user_mare, p.user_mic)
  WHERE (p.user_mic = ? OR p.user_mare = ?)
`;

function mapCelalalt(r) {
  return {
    relatie_id: r.relatie_id,
    id: r.id,
    nume: r.nume,
    nickname: r.nickname,
    avatar: r.avatar,
    culoare_profil: r.culoare_profil,
    profil_public: Boolean(r.profil_public),
    din: r.acceptata_at ?? r.created_at,
  };
}

// Prietenii acceptați ai unui utilizator (folosit și pe pagina de profil)
export async function listaPrieteni(userId) {
  const [rows] = await pool.query(
    `${SELECT_CELALALT} AND p.status = 'acceptata'
     ORDER BY COALESCE(u.nickname, u.nume) ASC`,
    [userId, userId, userId]
  );
  return rows.map(mapCelalalt);
}

// GET /prieteni: codul propriu, prietenii, cererile primite și cele trimise
router.get("/", async (req, res) => {
  const eu = req.user.id;
  const [[user]] = await pool.query("SELECT cod_prieten FROM users WHERE id = ?", [eu]);
  const cod = user?.cod_prieten ?? (await seteazaCodNou(eu));

  const [cereri] = await pool.query(
    `${SELECT_CELALALT} AND p.status = 'in_asteptare' ORDER BY p.created_at DESC`,
    [eu, eu, eu]
  );
  res.json({
    cod,
    prieteni: await listaPrieteni(eu),
    primite: cereri.filter((c) => c.expeditor_id !== eu).map(mapCelalalt),
    trimise: cereri.filter((c) => c.expeditor_id === eu).map(mapCelalalt),
  });
});

// GET /prieteni/rezumat: numerele din meniul lateral (cereri noi, mesaje necitite)
router.get("/rezumat", async (req, res) => {
  const eu = req.user.id;
  const [[cereri]] = await pool.query(
    `SELECT COUNT(*) AS n FROM prietenii
     WHERE status = 'in_asteptare' AND expeditor_id <> ? AND (user_mic = ? OR user_mare = ?)`,
    [eu, eu, eu]
  );
  // se numără doar mesajele de la prieteni (doar pe acelea le poate deschide)
  const [[mesaje]] = await pool.query(
    `SELECT COUNT(*) AS n FROM mesaje m
     JOIN prietenii p
       ON p.user_mic = LEAST(m.expeditor_id, m.destinatar_id)
      AND p.user_mare = GREATEST(m.expeditor_id, m.destinatar_id)
      AND p.status = 'acceptata'
     WHERE m.destinatar_id = ? AND m.citit = FALSE`,
    [eu]
  );
  res.json({ cereri_primite: Number(cereri.n), mesaje_necitite: Number(mesaje.n) });
});

// GET /prieteni/cauta?q=text: caută după nume sau nickname.
// Profilurile private nu apar în căutare; ele pot fi adăugate doar prin cod.
router.get("/cauta", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (q.length < CAUTARE_MIN) {
    return res.status(400).json({ error: `Scrie cel puțin ${CAUTARE_MIN} caractere` });
  }
  if (q.length > CAUTARE_MAX) {
    return res.status(400).json({ error: `Căutarea are maximum ${CAUTARE_MAX} de caractere` });
  }
  // % și _ sunt caractere speciale în LIKE; le căutăm ca text obișnuit
  const model = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const eu = req.user.id;
  const [rows] = await pool.query(
    `SELECT u.id, u.nume, u.nickname, u.avatar, u.culoare_profil,
            p.status, p.expeditor_id
     FROM users u
     LEFT JOIN prietenii p
       ON p.user_mic = LEAST(u.id, ?) AND p.user_mare = GREATEST(u.id, ?)
     WHERE u.id <> ? AND u.profil_public = TRUE
       AND (u.nume LIKE ? OR u.nickname LIKE ?)
     ORDER BY COALESCE(u.nickname, u.nume) ASC
     LIMIT ?`,
    [eu, eu, eu, model, model, CAUTARE_LIMITA]
  );
  res.json(
    rows.map((r) => ({
      id: r.id,
      nume: r.nume,
      nickname: r.nickname,
      avatar: r.avatar,
      culoare_profil: r.culoare_profil,
      relatie: statusRelatie(r.status ? r : null, eu),
    }))
  );
});

// POST /prieteni/cereri cu { user_id } (din căutare / profil) sau { cod } (codul unic).
// Dacă celălalt ți-a trimis deja o cerere, trimiterea ta o acceptă.
router.post("/cereri", async (req, res) => {
  const eu = req.user.id;
  const body = req.body ?? {};
  let tinta;

  if (body.cod !== undefined) {
    const cod = normalizeazaCod(body.cod);
    if (!cod) return res.status(400).json({ error: "Codul are 8 litere și cifre (ex. ABCD-2345)" });
    const [rows] = await pool.query("SELECT id FROM users WHERE cod_prieten = ?", [cod]);
    if (!rows.length) return res.status(404).json({ error: "Nu există niciun utilizator cu acest cod" });
    tinta = rows[0].id;
  } else {
    tinta = parseId(body.user_id);
    if (!tinta) return res.status(400).json({ error: "Trimite user_id sau cod" });
    // prin id se pot adăuga doar profiluri publice (ca la căutare)
    const [rows] = await pool.query(
      "SELECT id FROM users WHERE id = ? AND profil_public = TRUE",
      [tinta]
    );
    if (!rows.length) return res.status(404).json({ error: "Utilizatorul nu există" });
  }

  if (tinta === eu) {
    return res.status(400).json({ error: "Nu te poți adăuga singur ca prieten" });
  }

  const rel = await relatieIntre(eu, tinta);
  if (rel?.status === "acceptata") {
    return res.status(409).json({ error: "Sunteți deja prieteni" });
  }
  if (rel && rel.expeditor_id === eu) {
    return res.status(409).json({ error: "Ai trimis deja o cerere acestui utilizator" });
  }
  if (rel) {
    // cererea lui așteaptă răspunsul tău: o accepți
    await pool.query(
      "UPDATE prietenii SET status = 'acceptata', acceptata_at = NOW() WHERE id = ?",
      [rel.id]
    );
    return res.json({ user_id: tinta, relatie: "prieteni" });
  }

  const [mic, mare] = pereche(eu, tinta);
  try {
    await pool.query(
      "INSERT INTO prietenii (user_mic, user_mare, expeditor_id) VALUES (?, ?, ?)",
      [mic, mare, eu]
    );
  } catch (err) {
    // două cereri trimise exact în același timp
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Există deja o cerere între voi" });
    }
    throw err;
  }
  res.status(201).json({ user_id: tinta, relatie: "cerere_trimisa" });
});

// POST /prieteni/cereri/:userId/accepta: accepți cererea primită de la userId
router.post("/cereri/:userId/accepta", async (req, res) => {
  const eu = req.user.id;
  const el = parseId(req.params.userId);
  if (!el) return res.status(400).json({ error: "Id invalid" });

  const rel = await relatieIntre(eu, el);
  if (!rel || rel.status !== "in_asteptare" || rel.expeditor_id === eu) {
    return res.status(404).json({ error: "Cererea nu există" });
  }
  await pool.query(
    "UPDATE prietenii SET status = 'acceptata', acceptata_at = NOW() WHERE id = ?",
    [rel.id]
  );
  res.json({ user_id: el, relatie: "prieteni" });
});

// DELETE /prieteni/:userId: refuzi o cerere primită, anulezi una trimisă
// sau ștergi un prieten. Mesajele rămân în baza de date, dar chatul se închide.
router.delete("/:userId", async (req, res) => {
  const eu = req.user.id;
  const el = parseId(req.params.userId);
  if (!el) return res.status(400).json({ error: "Id invalid" });

  const [mic, mare] = pereche(eu, el);
  const [result] = await pool.query(
    "DELETE FROM prietenii WHERE user_mic = ? AND user_mare = ?",
    [mic, mare]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: "Nu există nicio prietenie sau cerere" });
  }
  res.status(204).end();
});

// POST /prieteni/cod: generează un cod nou (cel vechi nu mai funcționează)
router.post("/cod", async (req, res) => {
  res.json({ cod: await seteazaCodNou(req.user.id) });
});

export default router;
