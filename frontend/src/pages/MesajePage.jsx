import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Avatar from "../components/Avatar.jsx";
import { fetchConversatii, fetchMesaje, trimiteMesaj } from "../api.js";
import { reimprospateazaRezumat } from "../rezumat.js";
import styles from "./MesajePage.module.css";

// Chatul se actualizează prin polling: la câteva secunde se cer doar noutățile
const INTERVAL_CONVERSATIE = 3000;
const INTERVAL_LISTA = 6000;
const TEXT_MAX = 1000;

// Rulează fn la fiecare `ms` milisecunde, dar nu cât timp tab-ul e ascuns
function usePolling(fn, ms) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) ref.current();
    }, ms);
    return () => clearInterval(id);
  }, [ms]);
}

function ora(iso) {
  const d = new Date(iso);
  const azi = new Date();
  const oraText = d.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === azi.toDateString()) return oraText;
  return `${d.toLocaleDateString("ro-RO", { day: "numeric", month: "short" })}, ${oraText}`;
}

export default function MesajePage() {
  const { id } = useParams();
  const [conversatii, setConversatii] = useState(null);
  const [error, setError] = useState(null);

  const incarcaLista = useCallback(() => {
    return fetchConversatii()
      .then((c) => {
        setConversatii(c);
        setError(null);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    incarcaLista();
  }, [incarcaLista]);
  usePolling(incarcaLista, INTERVAL_LISTA);

  const idActiv = id ? Number(id) : null;
  const activ = conversatii?.find((c) => c.id === idActiv) ?? null;

  return (
    <section className={`${styles.chat} ${idActiv ? styles.cuConversatie : ""}`} data-testid="mesaje">
      <aside className={styles.lista}>
        <h2 className={styles.titlu}>Mesaje</h2>
        {error && <p className={styles.eroare}>{error}</p>}
        {!conversatii && !error && <p className={styles.gol}>Se încarcă...</p>}
        {conversatii?.length === 0 && (
          <p className={styles.gol}>
            Poți vorbi doar cu prietenii. <Link to="/prieteni">Adaugă prieteni</Link>
          </p>
        )}
        <ul className={styles.conversatii} data-testid="conversatii">
          {conversatii?.map((c) => {
            const nume = c.nickname || c.nume;
            const clase = [styles.conversatie, c.id === idActiv ? styles.conversatieActiva : ""];
            return (
              <li key={c.id}>
                <Link to={`/mesaje/${c.id}`} className={clase.join(" ")}>
                  <Avatar avatar={c.avatar} nume={nume} culoare={c.culoare_profil} marime={44} />
                  <span className={styles.previzualizare}>
                    <span className={styles.numeRand}>
                      <span className={styles.nume}>{nume}</span>
                      {c.ultimul_mesaj && (
                        <span className={styles.oraMica}>{ora(c.ultimul_mesaj.created_at)}</span>
                      )}
                    </span>
                    <span className={c.necitite ? `${styles.ultim} ${styles.necitit}` : styles.ultim}>
                      {c.ultimul_mesaj
                        ? `${c.ultimul_mesaj.de_la_mine ? "Tu: " : ""}${c.ultimul_mesaj.text}`
                        : "Niciun mesaj încă"}
                    </span>
                  </span>
                  {c.necitite > 0 && <span className={styles.bulina}>{c.necitite}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </aside>

      <div className={styles.panou}>
        {idActiv ? (
          <Conversatie
            key={idActiv}
            userId={idActiv}
            persoana={activ}
            onSchimbare={incarcaLista}
          />
        ) : (
          <p className={styles.alege}>Alege o conversație din stânga.</p>
        )}
      </div>
    </section>
  );
}

function Conversatie({ userId, persoana, onSchimbare }) {
  const [mesaje, setMesaje] = useState([]);
  const [maiSuntVechi, setMaiSuntVechi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [eroareTrimitere, setEroareTrimitere] = useState(null);
  const [ultimulCitit, setUltimulCitit] = useState(0); // ultimul mesaj al meu văzut de el
  const [text, setText] = useState("");
  const [trimitere, setTrimitere] = useState(false);
  const zonaRef = useRef(null);
  const laFinal = useRef(true); // derulăm automat doar dacă utilizatorul e deja jos
  const pastreazaPozitia = useRef(null); // la încărcarea mesajelor vechi

  // id-ul ultimului mesaj primit, pentru ?dupa=
  const ultimId = mesaje.length ? mesaje[mesaje.length - 1].id : null;

  useEffect(() => {
    let ignore = false;
    fetchMesaje(userId)
      .then((r) => {
        if (ignore) return;
        setMesaje(r.mesaje);
        setMaiSuntVechi(r.mai_sunt_vechi);
        setUltimulCitit(r.ultimul_citit);
        reimprospateazaRezumat();
        onSchimbare();
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [userId, onSchimbare]);

  // adaugă mesaje noi fără dubluri (un mesaj trimis poate veni și din polling)
  const adauga = useCallback((noi) => {
    if (!noi.length) return;
    setMesaje((vechi) => {
      const existente = new Set(vechi.map((m) => m.id));
      const deAdaugat = noi.filter((m) => !existente.has(m.id));
      return deAdaugat.length ? [...vechi, ...deAdaugat].sort((a, b) => a.id - b.id) : vechi;
    });
  }, []);

  usePolling(() => {
    if (loading || error) return;
    fetchMesaje(userId, { dupa: ultimId ?? undefined })
      .then((r) => {
        if (r.mesaje.some((m) => !m.de_la_mine)) {
          reimprospateazaRezumat();
          onSchimbare();
        }
        adauga(r.mesaje);
        setUltimulCitit(r.ultimul_citit);
      })
      // o eroare trecătoare de rețea nu oprește chatul: se reîncearcă la următorul pas
      .catch(() => {});
  }, INTERVAL_CONVERSATIE);

  // derulare: jos la mesaje noi, pe loc la mesaje vechi
  useLayoutEffect(() => {
    const zona = zonaRef.current;
    if (!zona) return;
    if (pastreazaPozitia.current != null) {
      zona.scrollTop = zona.scrollHeight - pastreazaPozitia.current;
      pastreazaPozitia.current = null;
    } else if (laFinal.current) {
      zona.scrollTop = zona.scrollHeight;
    }
  }, [mesaje]);

  function handleScroll() {
    const zona = zonaRef.current;
    laFinal.current = zona.scrollHeight - zona.scrollTop - zona.clientHeight < 80;
  }

  async function incarcaVechi() {
    const zona = zonaRef.current;
    const r = await fetchMesaje(userId, { inainte: mesaje[0].id });
    pastreazaPozitia.current = zona.scrollHeight - zona.scrollTop;
    setMesaje((m) => [...r.mesaje, ...m]);
    setMaiSuntVechi(r.mai_sunt_vechi);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const curat = text.trim();
    if (!curat) return;
    setTrimitere(true);
    setEroareTrimitere(null);
    try {
      const mesaj = await trimiteMesaj(userId, curat);
      laFinal.current = true;
      adauga([mesaj]);
      setText("");
      onSchimbare();
    } catch (err) {
      setEroareTrimitere(err.message);
    } finally {
      setTrimitere(false);
    }
  }

  // Enter trimite, Shift+Enter face rând nou
  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      e.currentTarget.form.requestSubmit();
    }
  }

  const nume = persoana ? persoana.nickname || persoana.nume : "";
  // „văzut” apare doar sub ultimul mesaj al meu pe care l-a citit
  const idVazut = mesaje.filter((m) => m.de_la_mine && m.id <= ultimulCitit).at(-1)?.id;

  return (
    <div className={styles.conversatieActivaPanou}>
      <header className={styles.antet}>
        <Link to="/mesaje" className={styles.inapoi} aria-label="Înapoi la conversații">
          ←
        </Link>
        {persoana && (
          <Link to={`/profil/${userId}`} className={styles.persoana}>
            <Avatar avatar={persoana.avatar} nume={nume} culoare={persoana.culoare_profil} marime={40} />
            <span className={styles.nume}>{nume}</span>
          </Link>
        )}
      </header>

      <div className={styles.mesaje} ref={zonaRef} onScroll={handleScroll} data-testid="lista-mesaje">
        {loading && <p className={styles.gol}>Se încarcă mesajele...</p>}
        {error && <p className={styles.eroare}>{error}</p>}
        {maiSuntVechi && (
          <button type="button" className={styles.maiVechi} onClick={incarcaVechi}>
            Mesaje mai vechi
          </button>
        )}
        {!loading && !error && mesaje.length === 0 && (
          <p className={styles.gol}>Niciun mesaj încă. Spune salut! 👋</p>
        )}
        {mesaje.map((m) => (
          <div
            key={m.id}
            className={m.de_la_mine ? `${styles.mesaj} ${styles.alMeu}` : styles.mesaj}
            data-testid="mesaj"
          >
            <p className={styles.text}>{m.text}</p>
            <span className={styles.ora}>
              {ora(m.created_at)}
              {m.id === idVazut && " · văzut"}
            </span>
          </div>
        ))}
      </div>

      {eroareTrimitere && <p className={`${styles.eroare} ${styles.eroareTrimitere}`}>{eroareTrimitere}</p>}
      <form className={styles.compune} onSubmit={handleSubmit}>
        <textarea
          className={styles.input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Scrie un mesaj..."
          rows={1}
          maxLength={TEXT_MAX}
          disabled={Boolean(error)}
          aria-label="Mesaj"
          data-testid="mesaj-nou"
        />
        <button type="submit" className="btn" disabled={trimitere || !text.trim()}>
          Trimite
        </button>
      </form>
    </div>
  );
}
