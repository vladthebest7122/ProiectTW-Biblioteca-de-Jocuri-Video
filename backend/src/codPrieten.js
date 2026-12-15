import crypto from "node:crypto";
import { pool } from "./db.js";

// Codul de prieten: 8 caractere, fără cele ușor de confundat (0/O, 1/I/L).
// Se afișează ca XXXX-XXXX, dar în baza de date se păstrează fără cratimă.
const ALFABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const LUNGIME = 8;

export function genereazaCod() {
  const octeti = crypto.randomBytes(LUNGIME);
  let cod = "";
  for (const o of octeti) cod += ALFABET[o % ALFABET.length];
  return cod;
}

// Ce scrie utilizatorul („abcd-1234”, „ ABCD 1234 ”) devine „ABCD1234”;
// orice altceva decât 8 litere/cifre întoarce null
export function normalizeazaCod(text) {
  if (typeof text !== "string") return null;
  const cod = text.toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z0-9]{8}$/.test(cod) ? cod : null;
}

// Dă utilizatorului un cod nou. Coloana e UNIQUE, deci la o coliziune
// (foarte puțin probabilă) se încearcă alt cod.
export async function seteazaCodNou(userId) {
  for (let incercare = 0; incercare < 5; incercare++) {
    const cod = genereazaCod();
    try {
      await pool.query("UPDATE users SET cod_prieten = ? WHERE id = ?", [cod, userId]);
      return cod;
    } catch (err) {
      if (err.code !== "ER_DUP_ENTRY") throw err;
    }
  }
  throw new Error("Nu am putut genera un cod de prieten unic");
}
