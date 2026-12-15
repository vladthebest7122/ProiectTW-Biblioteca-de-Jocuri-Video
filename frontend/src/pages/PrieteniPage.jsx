import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "../components/Avatar.jsx";
import ButonPrietenie from "../components/ButonPrietenie.jsx";
import {
  cautaUtilizatori,
  fetchPrieteni,
  regenereazaCodPrieten,
  trimiteCererePrietenie,
} from "../api.js";
import { formateazaCod, reimprospateazaRezumat } from "../rezumat.js";
import styles from "./PrieteniPage.module.css";

// Pagina de prieteni: codul propriu, adăugare prin cod sau căutare, cereri și lista de prieteni
export default function PrieteniPage() {
  const [date, setDate] = useState(null);
  const [error, setError] = useState(null);

  const incarca = useCallback(() => {
    return fetchPrieteni()
      .then((d) => {
        setDate(d);
        setError(null);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    incarca();
  }, [incarca]);

  if (!date && !error) return <p className="info">Se încarcă prietenii...</p>;
  if (!date) return <p className="error">{error}</p>;

  return (
    <div className={styles.pagina} data-testid="prieteni">
      <section className={`panel ${styles.sus}`}>
        <h2>Prieteni</h2>
        <div className={styles.douaColoane}>
          <CodulMeu cod={date.cod} onCodNou={(cod) => setDate((d) => ({ ...d, cod }))} />
          <AdaugaPrinCod onAdaugat={incarca} />
        </div>
        <Cautare onSchimbat={incarca} />
      </section>

      {(date.primite.length > 0 || date.trimise.length > 0) && (
        <section className="panel">
          <h3 className={styles.titlu}>Cereri de prietenie</h3>
          {date.primite.length > 0 && (
            <ListaUtilizatori
              titlu={`Primite (${date.primite.length})`}
              useri={date.primite}
              relatie="cerere_primita"
              onSchimbat={incarca}
              testid="cereri-primite"
            />
          )}
          {date.trimise.length > 0 && (
            <ListaUtilizatori
              titlu={`Trimise (${date.trimise.length})`}
              useri={date.trimise}
              relatie="cerere_trimisa"
              onSchimbat={incarca}
              testid="cereri-trimise"
            />
          )}
        </section>
      )}

      <section className="panel">
        <h3 className={styles.titlu}>Prietenii mei ({date.prieteni.length})</h3>
        {date.prieteni.length === 0 ? (
          <p className={styles.gol}>
            Nu ai încă prieteni. Caută pe cineva mai sus sau dă-le codul tău.
          </p>
        ) : (
          <ListaUtilizatori
            useri={date.prieteni}
            relatie="prieteni"
            onSchimbat={incarca}
            cuStergere
            testid="lista-prieteni"
          />
        )}
      </section>
    </div>
  );
}

function CodulMeu({ cod, onCodNou }) {
  const [copiat, setCopiat] = useState(false);
  const [ocupat, setOcupat] = useState(false);

  async function copiaza() {
    try {
      await navigator.clipboard.writeText(formateazaCod(cod));
      setCopiat(true);
      setTimeout(() => setCopiat(false), 2000);
    } catch {
      /* clipboard indisponibil (de ex. pagină fără HTTPS): codul rămâne vizibil */
    }
  }

  async function regenereaza() {
    if (!window.confirm("Generezi un cod nou? Codul vechi nu va mai funcționa.")) return;
    setOcupat(true);
    try {
      const { cod: nou } = await regenereazaCodPrieten();
      onCodNou(nou);
    } finally {
      setOcupat(false);
    }
  }

  return (
    <div className={styles.cutie}>
      <span className={styles.eticheta}>Codul tău de prieten</span>
      <code className={styles.cod} data-testid="cod-prieten">
        {formateazaCod(cod)}
      </code>
      <p className={styles.ajutor}>Dă-l cuiva ca să te adauge, chiar dacă profilul tău e privat.</p>
      <div className={styles.actiuni}>
        <button type="button" className="btn" onClick={copiaza}>
          {copiat ? "Copiat ✓" : "Copiază"}
        </button>
        <button type="button" className={styles.link} onClick={regenereaza} disabled={ocupat}>
          Generează alt cod
        </button>
      </div>
    </div>
  );
}

function AdaugaPrinCod({ onAdaugat }) {
  const [cod, setCod] = useState("");
  const [mesaj, setMesaj] = useState(null);
  const [ocupat, setOcupat] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setOcupat(true);
    setMesaj(null);
    try {
      const { relatie } = await trimiteCererePrietenie({ cod });
      setMesaj({
        ok: true,
        text: relatie === "prieteni" ? "Acum sunteți prieteni!" : "Cererea de prietenie a fost trimisă.",
      });
      setCod("");
      onAdaugat();
      reimprospateazaRezumat();
    } catch (err) {
      setMesaj({ ok: false, text: err.message });
    } finally {
      setOcupat(false);
    }
  }

  return (
    <form className={styles.cutie} onSubmit={handleSubmit} data-testid="adauga-cod">
      <label className={styles.eticheta} htmlFor="cod-prieten">
        Adaugă prin cod
      </label>
      <div className={styles.rand}>
        <input
          id="cod-prieten"
          className={styles.input}
          value={cod}
          onChange={(e) => setCod(e.target.value)}
          placeholder="ABCD-2345"
          maxLength={12}
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="btn" disabled={ocupat || cod.trim().length < 8}>
          Trimite
        </button>
      </div>
      {mesaj && <p className={mesaj.ok ? styles.ok : styles.eroare}>{mesaj.text}</p>}
    </form>
  );
}

function Cautare({ onSchimbat }) {
  const [q, setQ] = useState("");
  const [rezultate, setRezultate] = useState(null);
  const [error, setError] = useState(null);

  // căutare la 300 ms după ultima tastă
  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) return;
    let ignore = false;
    const t = setTimeout(() => {
      cautaUtilizatori(text)
        .then((r) => {
          if (!ignore) {
            setRezultate(r);
            setError(null);
          }
        })
        .catch((err) => {
          if (!ignore) setError(err.message);
        });
    }, 300);
    return () => {
      ignore = true;
      clearTimeout(t);
    };
  }, [q]);

  // după o cerere trimisă din rezultate, butonul se schimbă pe loc
  function schimbaRelatie(id, relatie) {
    setRezultate((r) => r.map((u) => (u.id === id ? { ...u, relatie } : u)));
    onSchimbat();
  }

  const activ = q.trim().length >= 2;

  return (
    <div className={styles.cautare}>
      <label className={styles.eticheta} htmlFor="cauta-prieteni">
        Caută după nume sau nickname
      </label>
      <input
        id="cauta-prieteni"
        type="search"
        className={styles.input}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="ex. AnaPlays"
        autoComplete="off"
        data-testid="cauta-prieteni"
      />
      {activ && error && <p className={styles.eroare}>{error}</p>}
      {activ && rezultate && !error && (
        rezultate.length === 0 ? (
          <p className={styles.gol}>Niciun utilizator găsit. Profilurile private se adaugă doar prin cod.</p>
        ) : (
          <ListaUtilizatori useri={rezultate} onSchimbat={schimbaRelatie} testid="rezultate-cautare" />
        )
      )}
    </div>
  );
}

// relatie: aceeași pentru toți (cereri, prieteni) sau, dacă lipsește, u.relatie (căutare).
// onSchimbat primește (id, relatieNoua).
function ListaUtilizatori({ titlu, useri, relatie, onSchimbat, cuStergere = false, testid }) {
  return (
    <div className={styles.grup}>
      {titlu && <h4 className={styles.subtitlu}>{titlu}</h4>}
      <ul className={styles.lista} data-testid={testid}>
        {useri.map((u) => {
          const nume = u.nickname || u.nume;
          return (
            <li key={u.id} className={styles.rand}>
              <Link to={`/profil/${u.id}`} className={styles.persoana}>
                <Avatar avatar={u.avatar} nume={nume} culoare={u.culoare_profil} marime={44} />
                <span className={styles.nume}>
                  {nume}
                  {u.nickname && <span className={styles.numeReal}>{u.nume}</span>}
                </span>
              </Link>
              <ButonPrietenie
                userId={u.id}
                relatie={relatie ?? u.relatie}
                onSchimbat={(nou) => onSchimbat(u.id, nou)}
                cuStergere={cuStergere}
                mic
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
