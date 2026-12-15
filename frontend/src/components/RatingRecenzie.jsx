import { useState } from "react";
import styles from "./RatingRecenzie.module.css";

const RECENZIE_MAX = 1000; // aceeași limită ca în backend/src/validation.js

// Stele de afișare (doar citire), folosite pe card și în pagina de detaliu
export function Stele({ nota, mic = false }) {
  return (
    <span
      className={mic ? `${styles.stele} ${styles.mic}` : styles.stele}
      aria-label={`Rating ${nota} din 5`}
      data-testid="rating-afisat"
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= nota ? styles.plina : styles.goala}>
          ★
        </span>
      ))}
    </span>
  );
}

// Rating (1-5 stele) și recenzie pentru un joc terminat.
// Componenta apare doar la jocurile terminate; serverul verifică și el regula.
export default function RatingRecenzie({ nota, recenzie, onSalveaza }) {
  const [editare, setEditare] = useState(false);
  const [notaNoua, setNotaNoua] = useState(nota ?? 0);
  const [text, setText] = useState(recenzie ?? "");
  const [hover, setHover] = useState(0);
  const [eroare, setEroare] = useState("");
  const [seSalveaza, setSeSalveaza] = useState(false);

  function incepeEditare() {
    setNotaNoua(nota ?? 0);
    setText(recenzie ?? "");
    setEroare("");
    setEditare(true);
  }

  async function salveaza(e) {
    e.preventDefault();
    if (notaNoua < 1) {
      setEroare("Alege o notă între 1 și 5 stele");
      return;
    }
    try {
      setSeSalveaza(true);
      setEroare("");
      await onSalveaza({ nota: notaNoua, recenzie: text.trim() === "" ? null : text.trim() });
      setEditare(false);
    } catch (err) {
      setEroare(err.message);
    } finally {
      setSeSalveaza(false);
    }
  }

  async function sterge() {
    if (!window.confirm("Ștergi rating-ul și recenzia?")) return;
    try {
      setEroare("");
      await onSalveaza({ nota: null, recenzie: null });
      setEditare(false);
    } catch (err) {
      setEroare(err.message);
    }
  }

  const areCeva = nota != null || recenzie != null;

  if (!editare) {
    return (
      <div className={styles.wrap} data-testid="rating">
        <div className={styles.header}>
          <span className={styles.titlu}>Rating și recenzie</span>
        </div>
        {areCeva ? (
          <>
            {nota != null && <Stele nota={nota} />}
            {recenzie && (
              <p className={styles.recenzie} data-testid="recenzie-afisata">
                {recenzie}
              </p>
            )}
            <div className={styles.actiuni}>
              <button type="button" className="btn" onClick={incepeEditare} data-testid="rating-edit">
                Modifică
              </button>
              <button type="button" className="btn-danger" onClick={sterge} data-testid="rating-delete">
                Șterge
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="btn" onClick={incepeEditare} data-testid="rating-add">
            Adaugă rating și recenzie
          </button>
        )}
        {eroare && <p className={styles.eroare}>{eroare}</p>}
      </div>
    );
  }

  const afisata = hover || notaNoua;
  return (
    <form className={styles.wrap} onSubmit={salveaza} data-testid="rating-form">
      <div className={styles.header}>
        <span className={styles.titlu}>Rating și recenzie</span>
      </div>
      <div className={styles.alegere} onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Notă">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={notaNoua === i}
            aria-label={`${i} ${i === 1 ? "stea" : "stele"}`}
            className={i <= afisata ? `${styles.stea} ${styles.plina}` : `${styles.stea} ${styles.goala}`}
            onMouseEnter={() => setHover(i)}
            onClick={() => setNotaNoua(i)}
            data-testid={`rating-stea-${i}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        className={styles.textarea}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={RECENZIE_MAX}
        rows={4}
        placeholder="Ce părere ai despre joc? (opțional)"
        aria-label="Recenzie"
        data-testid="recenzie-input"
      />
      <div className={styles.contor}>
        {text.length}/{RECENZIE_MAX}
      </div>
      {eroare && <p className={styles.eroare}>{eroare}</p>}
      <div className={styles.actiuni}>
        <button type="submit" className="btn" disabled={seSalveaza} data-testid="rating-save">
          {seSalveaza ? "Se salvează..." : "Salvează"}
        </button>
        <button type="button" className={styles.renunta} onClick={() => setEditare(false)}>
          Renunță
        </button>
      </div>
    </form>
  );
}
