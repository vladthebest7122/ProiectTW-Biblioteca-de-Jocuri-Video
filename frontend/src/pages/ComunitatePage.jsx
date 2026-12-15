import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "../components/Avatar.jsx";
import { fetchProfiluri } from "../api.js";
import { culoareProfil } from "../constants.js";
import styles from "./ComunitatePage.module.css";

// Lista profilurilor publice (plus profilul propriu, chiar dacă e privat)
export default function ComunitatePage() {
  const [profiluri, setProfiluri] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    fetchProfiluri()
      .then((date) => {
        if (!ignore) setProfiluri(date);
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
  }, []);

  if (loading) return <p className="info">Se încarcă...</p>;

  return (
    <section className="panel">
      <h2>Comunitate</h2>
      {error ? (
        <p className="error">{error}</p>
      ) : (
        <ul className={styles.grila} data-testid="comunitate">
          {profiluri.map((p) => {
            const nume = p.nickname || p.nume;
            return (
              <li key={p.id}>
                <Link
                  to={`/profil/${p.id}`}
                  className={styles.card}
                  style={{ "--profil": culoareProfil(p.culoare_profil) }}
                >
                  <Avatar avatar={p.avatar} nume={nume} culoare={p.culoare_profil} marime={64} />
                  <span className={styles.info}>
                    <span className={styles.nume}>
                      {nume}
                      {p.este_al_meu && <span className={styles.tu}>tu</span>}
                    </span>
                    <span className={styles.detalii}>
                      {p.nr_jocuri} {p.nr_jocuri === 1 ? "joc" : "jocuri"} · {p.nr_terminate} terminate
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
