import { useState } from "react";
import { PLATFORME } from "../constants.js";
import styles from "./JocForm.module.css";

const TITLU_MAX = 100;
const GOL = { titlu: "", platforma: "pc", imagine: "", categorie_id: null, terminat: false };

// Folosit și la adăugare (pagina cu lista), și la editare (pagina de detaliu).
export default function JocForm({
  categorii = [],
  initial = GOL,
  onSubmit,
  submitLabel = "Adaugă",
  resetDupaSalvare = true,
  arataStatus = false,
}) {
  const [titlu, setTitlu] = useState(initial.titlu);
  const [platforma, setPlatforma] = useState(initial.platforma);
  const [categorieId, setCategorieId] = useState(initial.categorie_id ?? null);
  const [imagine, setImagine] = useState(initial.imagine ?? "");
  const [terminat, setTerminat] = useState(initial.terminat);
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);

  function valideaza() {
    const t = titlu.trim();
    if (t === "") return "Titlul este obligatoriu.";
    if (t.length > TITLU_MAX) return `Titlul are maximum ${TITLU_MAX} de caractere.`;
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const mesaj = valideaza();
    if (mesaj) {
      setEroare(mesaj);
      return;
    }
    setEroare("");
    setTrimite(true);
    try {
      await onSubmit({
        titlu: titlu.trim(),
        platforma,
        categorie_id: categorieId,
        imagine: imagine.trim() || null,
        terminat,
      });
      if (resetDupaSalvare) {
        setTitlu(GOL.titlu);
        setPlatforma(GOL.platforma);
        setCategorieId(GOL.categorie_id);
        setImagine(GOL.imagine);
        setTerminat(GOL.terminat);
      }
    } catch (err) {
      setEroare(err.message);
    } finally {
      setTrimite(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate data-testid="form">
      <label>
        Titlul jocului
        <input
          type="text"
          value={titlu}
          onChange={(e) => setTitlu(e.target.value)}
          placeholder="Ex: Cyberpunk 2077"
          maxLength={TITLU_MAX}
          aria-invalid={Boolean(eroare)}
          data-testid="form-title"
        />
      </label>

      <label>
        Platformă
        <select
          value={platforma}
          onChange={(e) => setPlatforma(e.target.value)}
          data-testid="form-platforma"
        >
          {PLATFORME.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Gen
        {/* valorile din select sunt text; se convertesc înapoi în număr sau null */}
        <select
          value={categorieId ?? ""}
          onChange={(e) =>
            setCategorieId(e.target.value === "" ? null : Number(e.target.value))
          }
          data-testid="form-categorie_id"
        >
          <option value="">Fără gen</option>
          {categorii.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nume}
            </option>
          ))}
        </select>
      </label>

      <label>
        Imagine (opțional)
        <input
          type="text"
          value={imagine}
          onChange={(e) => setImagine(e.target.value)}
          placeholder="Ex: /witcher3.jpg"
          data-testid="form-imagine"
        />
      </label>

      {arataStatus && (
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={terminat}
            onChange={(e) => setTerminat(e.target.checked)}
            data-testid="form-terminat"
          />
          Terminat
        </label>
      )}

      {eroare && (
        <p className="error" data-testid="form-error">
          {eroare}
        </p>
      )}

      <button type="submit" disabled={trimite} data-testid="form-submit">
        {trimite ? "Se salvează..." : submitLabel}
      </button>
    </form>
  );
}
