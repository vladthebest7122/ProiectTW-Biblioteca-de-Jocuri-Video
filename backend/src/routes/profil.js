import { Router } from "express";
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../db.js";
import { parseId, valideazaProfil } from "../validation.js";
import { SELECT_JOC, mapJoc } from "./jocuri.js";
import { listaPrieteni, relatieIntre, statusRelatie } from "./prieteni.js";

const router = Router();

// Pozele de profil se salvează în backend/uploads/avatare și se servesc din /uploads
export const DIR_UPLOADS = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../uploads"
);
const DIR_AVATARE = path.join(DIR_UPLOADS, "avatare");
const AVATAR_MAX = "2mb";

// Tipul real al imaginii se citește din primii octeți ai fișierului,
// nu din antetul Content-Type trimis de client
function tipImagine(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.toString("ascii", 1, 4) === "PNG") return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.toString("ascii", 0, 4) === "GIF8") return "gif";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    return "webp";
  }
  return null;
}

// Șterge un avatar vechi; doar fișiere din folderul de avatare
async function stergeAvatar(url) {
  if (!url || !url.startsWith("/uploads/avatare/")) return;
  const fisier = path.join(DIR_AVATARE, path.basename(url));
  await fs.unlink(fisier).catch(() => {});
}

// Datele publice ale unui utilizator (fără email și fără hash-ul parolei)
const SELECT_USER = `
  SELECT id, nume, nickname, bio, avatar, culoare_profil, joc_vitrina_id,
         profil_public, created_at
  FROM users
`;

function mapUser(row) {
  return { ...row, profil_public: Boolean(row.profil_public) };
}

// Profilul complet: date, statistici, vitrină, jocuri, recenzii și prieteni.
// eu = utilizatorul care se uită la profil
async function construiesteProfil(userId, eu) {
  const esteAlMeu = userId === eu;
  const [useri] = await pool.query(`${SELECT_USER} WHERE id = ?`, [userId]);
  if (!useri.length) return null;
  const user = mapUser(useri[0]);

  const [rows] = await pool.query(
    `${SELECT_JOC} WHERE j.user_id = ? ORDER BY j.terminat ASC, j.created_at DESC, j.id DESC`,
    [userId]
  );
  const jocuri = rows.map(mapJoc);

  const terminate = jocuri.filter((j) => j.terminat);
  const cuNota = terminate.filter((j) => j.nota != null);
  const recenzii = terminate
    .filter((j) => j.nota != null || j.recenzie != null)
    .map((j) => ({
      joc_id: j.id,
      titlu: j.titlu,
      imagine: j.imagine,
      platforma: j.platforma,
      nota: j.nota,
      recenzie: j.recenzie,
    }));

  const statistici = {
    total: jocuri.length,
    terminate: terminate.length,
    in_progres: jocuri.length - terminate.length,
    nr_recenzii: recenzii.filter((r) => r.recenzie).length,
    nota_medie: cuNota.length
      ? Math.round((cuNota.reduce((s, j) => s + j.nota, 0) / cuNota.length) * 10) / 10
      : null,
    progres_mediu: jocuri.length
      ? Math.round(jocuri.reduce((s, j) => s + j.progres, 0) / jocuri.length)
      : 0,
  };

  // Jocul din vitrină trebuie să fie încă al utilizatorului (poate fi fost șters)
  const vitrina = jocuri.find((j) => j.id === user.joc_vitrina_id) ?? null;

  // Prietenii: pe profilul altcuiva nu apar prietenii cu profil privat (în afară de tine)
  const prieteni = (await listaPrieteni(userId))
    .filter((p) => esteAlMeu || p.profil_public || p.id === eu)
    .map((p) => ({
      id: p.id,
      nume: p.nume,
      nickname: p.nickname,
      avatar: p.avatar,
      culoare_profil: p.culoare_profil,
      din: p.din,
    }));
  const relatie = esteAlMeu ? null : statusRelatie(await relatieIntre(eu, userId), eu);

  return {
    ...user,
    joc_vitrina_id: vitrina ? vitrina.id : null,
    este_al_meu: esteAlMeu,
    relatie,
    prieteni,
    vitrina,
    statistici,
    jocuri,
    recenzii,
  };
}

// GET /profil (lista profilurilor publice, plus profilul propriu)
router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.id, u.nume, u.nickname, u.avatar, u.culoare_profil,
            COUNT(j.id) AS nr_jocuri,
            COALESCE(SUM(j.terminat), 0) AS nr_terminate
     FROM users u
     LEFT JOIN jocuri j ON j.user_id = u.id
     WHERE u.profil_public = TRUE OR u.id = ?
     GROUP BY u.id
     ORDER BY u.id = ? DESC, COALESCE(u.nickname, u.nume) ASC`,
    [req.user.id, req.user.id]
  );
  res.json(
    rows.map((r) => ({
      ...r,
      nr_jocuri: Number(r.nr_jocuri),
      nr_terminate: Number(r.nr_terminate),
      este_al_meu: r.id === req.user.id,
    }))
  );
});

// GET /profil/:id
// Un profil privat se vede doar de proprietar; pentru ceilalți răspunsul e 404,
// ca la jocuri: nu se confirmă nici măcar că utilizatorul există.
router.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Id invalid" });

  const profil = await construiesteProfil(id, req.user.id);
  if (!profil || (!profil.profil_public && !profil.este_al_meu)) {
    return res.status(404).json({ error: "Profilul nu există sau este privat" });
  }
  res.json(profil);
});

// PATCH /profil (doar profilul propriu: id-ul vine din token)
router.patch("/", async (req, res) => {
  const { erori, date } = valideazaProfil(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  if (Object.keys(date).length === 0) {
    return res.status(400).json({ error: "Nimic de actualizat" });
  }

  // În vitrină poate sta doar un joc din biblioteca proprie
  if (date.joc_vitrina_id != null) {
    const [rows] = await pool.query(
      "SELECT 1 FROM jocuri WHERE id = ? AND user_id = ?",
      [date.joc_vitrina_id, req.user.id]
    );
    if (!rows.length) {
      return res.status(400).json({ error: "Jocul ales pentru vitrină nu există" });
    }
  }

  const coloane = Object.keys(date);
  const set = coloane.map((col) => `${col} = ?`).join(", ");
  await pool.query(`UPDATE users SET ${set} WHERE id = ?`, [
    ...coloane.map((col) => date[col]),
    req.user.id,
  ]);
  res.json(await construiesteProfil(req.user.id, req.user.id));
});

// PUT /profil/avatar: corpul cererii este chiar imaginea (Content-Type: image/...)
router.put(
  "/avatar",
  express.raw({ type: "image/*", limit: AVATAR_MAX }),
  async (req, res) => {
    const buf = Buffer.isBuffer(req.body) ? req.body : null;
    const ext = buf ? tipImagine(buf) : null;
    if (!ext) {
      return res
        .status(400)
        .json({ error: "Poza de profil trebuie să fie o imagine PNG, JPEG, WEBP sau GIF" });
    }

    await fs.mkdir(DIR_AVATARE, { recursive: true });
    // nume aleator: nu se poate ghici și nu se suprapune cu alte fișiere
    const numeFisier = `u${req.user.id}-${crypto.randomBytes(8).toString("hex")}.${ext}`;
    await fs.writeFile(path.join(DIR_AVATARE, numeFisier), buf);

    const [rows] = await pool.query("SELECT avatar FROM users WHERE id = ?", [req.user.id]);
    const avatarVechi = rows[0]?.avatar;
    const avatar = `/uploads/avatare/${numeFisier}`;
    await pool.query("UPDATE users SET avatar = ? WHERE id = ?", [avatar, req.user.id]);
    await stergeAvatar(avatarVechi);

    res.json({ avatar });
  }
);

// DELETE /profil/avatar
router.delete("/avatar", async (req, res) => {
  const [rows] = await pool.query("SELECT avatar FROM users WHERE id = ?", [req.user.id]);
  await pool.query("UPDATE users SET avatar = NULL WHERE id = ?", [req.user.id]);
  await stergeAvatar(rows[0]?.avatar);
  res.status(204).end();
});

export default router;
