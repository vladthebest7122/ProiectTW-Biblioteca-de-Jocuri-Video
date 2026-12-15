import { useState } from "react";
import { Link } from "react-router-dom";
import {
  acceptaCererePrietenie,
  stergePrietenie,
  trimiteCererePrietenie,
} from "../api.js";
import { reimprospateazaRezumat } from "../rezumat.js";
import styles from "./ButonPrietenie.module.css";

// Butoanele de prietenie pentru un alt utilizator, după relația cu el:
// niciuna → Adaugă prieten; cerere_trimisa → Anulează; cerere_primita → Acceptă / Refuză;
// prieteni → Mesaj (+ Șterge prietenul, dacă cuStergere)
export default function ButonPrietenie({ userId, relatie, onSchimbat, cuStergere = false, mic = false }) {
  const [ocupat, setOcupat] = useState(false);
  const [eroare, setEroare] = useState(null);

  async function actiune(fn, relatieNoua) {
    setOcupat(true);
    setEroare(null);
    try {
      const raspuns = await fn();
      onSchimbat?.(raspuns?.relatie ?? relatieNoua);
      reimprospateazaRezumat();
    } catch (err) {
      setEroare(err.message);
    } finally {
      setOcupat(false);
    }
  }

  const clasa = (tip) => `${styles.btn} ${styles[tip]} ${mic ? styles.mic : ""}`;

  return (
    <span className={styles.grup} data-testid="buton-prietenie">
      {relatie === "niciuna" && (
        <button
          type="button"
          className={clasa("principal")}
          disabled={ocupat}
          onClick={() => actiune(() => trimiteCererePrietenie({ user_id: userId }))}
        >
          + Adaugă prieten
        </button>
      )}

      {relatie === "cerere_trimisa" && (
        <>
          <span className={styles.stare}>Cerere trimisă</span>
          <button
            type="button"
            className={clasa("secundar")}
            disabled={ocupat}
            onClick={() => actiune(() => stergePrietenie(userId), "niciuna")}
          >
            Anulează
          </button>
        </>
      )}

      {relatie === "cerere_primita" && (
        <>
          <button
            type="button"
            className={clasa("principal")}
            disabled={ocupat}
            onClick={() => actiune(() => acceptaCererePrietenie(userId))}
          >
            Acceptă
          </button>
          <button
            type="button"
            className={clasa("secundar")}
            disabled={ocupat}
            onClick={() => actiune(() => stergePrietenie(userId), "niciuna")}
          >
            Refuză
          </button>
        </>
      )}

      {relatie === "prieteni" && (
        <>
          <Link to={`/mesaje/${userId}`} className={clasa("principal")}>
            Mesaj
          </Link>
          {cuStergere && (
            <button
              type="button"
              className={clasa("pericol")}
              disabled={ocupat}
              onClick={() => {
                if (window.confirm("Ștergi acest prieten? Nu veți mai putea vorbi în chat.")) {
                  actiune(() => stergePrietenie(userId), "niciuna");
                }
              }}
            >
              Șterge
            </button>
          )}
        </>
      )}

      {eroare && <span className={styles.eroare}>{eroare}</span>}
    </span>
  );
}
