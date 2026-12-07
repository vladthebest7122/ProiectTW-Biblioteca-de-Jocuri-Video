// Validare pe server: datele de la client nu sunt niciodată de încredere.
// Valorile trebuie să fie identice cu ENUM-ul din schema.sql și cu frontend/src/constants.js
export const PLATFORME = ["pc", "playstation", "xbox", "switch"];
const TITLU_MAX = 100;
const IMAGINE_MAX = 255;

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
