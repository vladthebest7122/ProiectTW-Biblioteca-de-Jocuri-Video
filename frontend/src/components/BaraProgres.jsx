import { useRef, useState } from "react";
import styles from "./BaraProgres.module.css";

// Bara de progres a unui joc (0-100%), o singură bară care e și slider.
// Cât timp jocul nu e terminat, utilizatorul o poate trage sau poate da click
// pe procent ca să scrie valoarea. Valoarea se trimite la server abia la final.
export default function BaraProgres({ progres, editabil, onSchimba, titlu = "joc" }) {
  const [valoare, setValoare] = useState(progres);
  const [eroare, setEroare] = useState("");
  const [editareText, setEditareText] = useState(false);
  const [text, setText] = useState("");
  const [progresVechi, setProgresVechi] = useState(progres);
  const anulat = useRef(false); // Escape: ieșire din editare fără salvare

  // dacă serverul schimbă progresul (de ex. la bifarea „terminat”), bara se actualizează
  if (progres !== progresVechi) {
    setProgresVechi(progres);
    setValoare(progres);
  }

  async function salveaza(nou) {
    if (nou === progres) return;
    try {
      setEroare("");
      await onSchimba(nou);
    } catch (err) {
      setValoare(progres); // revine la valoarea salvată
      setEroare(err.message);
    }
  }

  function incepeEditareText() {
    anulat.current = false;
    setText(String(valoare));
    setEditareText(true);
  }

  function confirmaText() {
    setEditareText(false);
    if (anulat.current) return;
    const nr = Number(text.trim());
    if (text.trim() === "" || !Number.isFinite(nr)) return; // valoare invalidă: rămâne cea veche
    const nou = Math.min(100, Math.max(0, Math.round(nr)));
    setValoare(nou);
    salveaza(nou);
  }

  return (
    <div className={styles.wrap} data-testid="progres">
      <div className={styles.header}>
        <span>Progres</span>
        {editabil && editareText ? (
          <input
            type="number"
            min={0}
            max={100}
            value={text}
            autoFocus
            className={styles.inputText}
            onChange={(e) => setText(e.target.value)}
            onBlur={confirmaText}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                anulat.current = true;
                setEditareText(false);
              }
            }}
            aria-label={`Scrie progresul pentru ${titlu}`}
            data-testid="progres-input"
          />
        ) : editabil ? (
          <button
            type="button"
            className={styles.procentBtn}
            onClick={incepeEditareText}
            title="Click pentru a scrie procentul"
            data-testid="progres-valoare"
          >
            {valoare}%
          </button>
        ) : (
          <span className={styles.procent} data-testid="progres-valoare">
            {valoare}%
          </span>
        )}
      </div>

      {/* aceeași bară cu gradient e și slider; dezactivată la jocurile terminate */}
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={valoare}
        disabled={!editabil}
        className={styles.slider}
        style={{ "--val": valoare }}
        onChange={(e) => setValoare(Number(e.target.value))}
        onPointerUp={(e) => salveaza(Number(e.currentTarget.value))}
        onKeyUp={(e) => salveaza(Number(e.currentTarget.value))}
        aria-label={`Progres ${titlu}`}
        data-testid="progres-slider"
      />
      {eroare && <p className={styles.eroare}>{eroare}</p>}
    </div>
  );
}
