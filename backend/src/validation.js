// Validare pe server: datele de la client nu sunt niciodată de încredere.
// Valorile trebuie să fie identice cu ENUM-ul din schema.sql și cu frontend/src/constants.js
export const PLATFORME = ["pc", "playstation", "xbox", "switch"];
const TITLU_MAX = 100;
const IMAGINE_MAX = 255;
const RECENZIE_MAX = 1000;

// partial = true pentru PATCH (se verifică doar câmpurile trimise)
export function valideazaJoc(body, { partial = false } = {}) {
  const erori = [];
  const date = {};

  if (!partial || body.titlu !== undefined) {
    if (typeof body.titlu !== "string" || body.titlu.trim() === "") {
      erori.push("titlu este obligatoriu");
    } else if (body.titlu.trim().length > TITLU_MAX) {
      erori.push(`titlu are maximum ${TITLU_MAX} de caractere`);
    } else {
      date.titlu = body.titlu.trim();
    }
  }

  if (!partial || body.platforma !== undefined) {
    const p = body.platforma ?? "pc";
    if (!PLATFORME.includes(p)) {
      erori.push(`platforma trebuie să fie una din: ${PLATFORME.join(", ")}`);
    } else {
      date.platforma = p;
    }
  }

  if (body.terminat !== undefined) {
    if (typeof body.terminat !== "boolean") {
      erori.push("terminat trebuie să fie true sau false");
    } else {
      date.terminat = body.terminat;
    }
  } else if (!partial) {
    date.terminat = false;
  }

  // bara de progres: număr întreg între 0 și 100
  if (body.progres !== undefined) {
    const pr = body.progres;
    if (!Number.isInteger(pr) || pr < 0 || pr > 100) {
      erori.push("progres trebuie să fie un număr întreg între 0 și 100");
    } else {
      date.progres = pr;
    }
  } else if (!partial) {
    date.progres = 0;
  }

  // rating: notă întreagă 1-5, sau null pentru ștergere.
  // Regula „doar la jocuri terminate” se verifică în routes/jocuri.js
  if (body.nota !== undefined) {
    const n = body.nota;
    if (n !== null && (!Number.isInteger(n) || n < 1 || n > 5)) {
      erori.push("nota trebuie să fie un număr întreg între 1 și 5 sau null");
    } else {
      date.nota = n;
    }
  }

  // recenzie: text opțional; text gol sau null înseamnă fără recenzie
  if (body.recenzie !== undefined) {
    const r = body.recenzie;
    if (r !== null && typeof r !== "string") {
      erori.push("recenzie trebuie să fie text sau null");
    } else if (r !== null && r.trim().length > RECENZIE_MAX) {
      erori.push(`recenzie are maximum ${RECENZIE_MAX} de caractere`);
    } else {
      date.recenzie = r === null || r.trim() === "" ? null : r.trim();
    }
  }

  // imaginea de fundal a cardului este opțională: text gol sau null înseamnă fără imagine
  if (!partial || body.imagine !== undefined) {
    const img = body.imagine ?? null;
    if (img !== null && typeof img !== "string") {
      erori.push("imagine trebuie să fie text sau null");
    } else if (img !== null && img.trim().length > IMAGINE_MAX) {
      erori.push(`imagine are maximum ${IMAGINE_MAX} de caractere`);
    } else {
      date.imagine = img === null || img.trim() === "" ? null : img.trim();
    }
  }

  // null sau lipsă înseamnă fără categorie
  if (!partial || body.categorie_id !== undefined) {
    const c = body.categorie_id ?? null;
    if (c !== null && (!Number.isInteger(c) || c <= 0)) {
      erori.push("categorie_id trebuie să fie un id valid sau null");
    } else {
      date.categorie_id = c;
    }
  }

  return { erori, date };
}

// Id-urile din adresă vin ca text; se acceptă doar numere întregi pozitive
export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Profilul utilizatorului. Cheile culorilor trebuie să fie aceleași ca în
// frontend/src/constants.js (CULORI_PROFIL)
export const CULORI_PROFIL = ["violet", "albastru", "verde", "rosu", "portocaliu", "roz"];
const NUME_MAX = 100;
const NICKNAME_MAX = 32;
const BIO_MAX = 500;

// Toate câmpurile sunt opționale (PATCH); se păstrează doar cele cunoscute
export function valideazaProfil(body) {
  const erori = [];
  const date = {};

  if (body.nume !== undefined) {
    if (typeof body.nume !== "string" || body.nume.trim() === "") {
      erori.push("numele este obligatoriu");
    } else if (body.nume.trim().length > NUME_MAX) {
      erori.push(`numele are maximum ${NUME_MAX} de caractere`);
    } else {
      date.nume = body.nume.trim();
    }
  }

  // nickname și bio: text gol sau null înseamnă că se șterg
  for (const [camp, max] of [["nickname", NICKNAME_MAX], ["bio", BIO_MAX]]) {
    const v = body[camp];
    if (v === undefined) continue;
    if (v !== null && typeof v !== "string") {
      erori.push(`${camp} trebuie să fie text sau null`);
    } else if (v !== null && v.trim().length > max) {
      erori.push(`${camp} are maximum ${max} de caractere`);
    } else {
      date[camp] = v === null || v.trim() === "" ? null : v.trim();
    }
  }

  if (body.culoare_profil !== undefined) {
    if (!CULORI_PROFIL.includes(body.culoare_profil)) {
      erori.push(`culoare_profil trebuie să fie una din: ${CULORI_PROFIL.join(", ")}`);
    } else {
      date.culoare_profil = body.culoare_profil;
    }
  }

  // jocul din vitrină: id-ul unui joc propriu (verificat în routes/profil.js) sau null
  if (body.joc_vitrina_id !== undefined) {
    const j = body.joc_vitrina_id;
    if (j !== null && (!Number.isInteger(j) || j <= 0)) {
      erori.push("joc_vitrina_id trebuie să fie un id valid sau null");
    } else {
      date.joc_vitrina_id = j;
    }
  }

  if (body.profil_public !== undefined) {
    if (typeof body.profil_public !== "boolean") {
      erori.push("profil_public trebuie să fie true sau false");
    } else {
      date.profil_public = body.profil_public;
    }
  }

  return { erori, date };
}
