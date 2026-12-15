import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import JocForm from "../components/JocForm.jsx";
import BaraProgres from "../components/BaraProgres.jsx";
import RatingRecenzie from "../components/RatingRecenzie.jsx";
import { deleteJoc, fetchCategorii, fetchJoc, updateJoc } from "../api.js";
import { ETICHETE_PLATFORMA } from "../constants.js";
import styles from "./JocDetaliuPage.module.css";

export default function JocDetaliuPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [joc, setJoc] = useState(null);
  const [categorii, setCategorii] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editare, setEditare] = useState(false);
  const [seSchimbaStatus, setSeSchimbaStatus] = useState(false);

  useEffect(() => {
    let ignore = false;
    Promise.all([fetchJoc(id), fetchCategorii()])
      .then(([dateJoc, dateCategorii]) => {
        if (!ignore) {
          setJoc(dateJoc);
          setCategorii(dateCategorii);
          setError(null);
        }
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
  }, [id]);

  // „Modifică” din CRUD
  async function handleSave(modificari) {
    const actualizat = await updateJoc(joc.id, modificari);
    setJoc(actualizat);
    setEditare(false);
  }

  async function handleProgres(progres) {
    const actualizat = await updateJoc(joc.id, { progres });
    setJoc(actualizat);
  }

  async function handleToggle() {
    try {
      setSeSchimbaStatus(true);
      setError(null);
      const actualizat = await updateJoc(joc.id, { terminat: !joc.terminat });
      setJoc(actualizat);
    } catch (err) {
      setError(err.message);
    } finally {
      setSeSchimbaStatus(false);
    }
  }

  // aruncă eroarea mai departe, ca formularul de rating să o afișeze
  async function handleRating(modificari) {
    const actualizat = await updateJoc(joc.id, modificari);
    setJoc(actualizat);
  }

  async function handleDelete() {
    if (!window.confirm(`Ștergi „${joc.titlu}”?`)) return;
    try {
      await deleteJoc(joc.id);
      navigate("/"); // înapoi la listă după ștergere
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <p className="info" data-testid="loading">
        Se încarcă...
      </p>
    );
  }

  if (error && !joc) {
    return (
      <section className="panel">
        <p className="error" data-testid="error">
          Jocul nu a putut fi încărcat: {error}
        </p>
        <Link to="/" className={styles.back}>Înapoi la bibliotecă</Link>
      </section>
    );
  }

  if (editare) {
    return (
      <section className={`panel ${styles.edit}`} data-testid="detail">
        <Link to="/" className={styles.back}>← Înapoi la bibliotecă</Link>
        <h2>Editează jocul</h2>
        <JocForm
          categorii={categorii}
          initial={joc}
          onSubmit={handleSave}
          submitLabel="Salvează"
          resetDupaSalvare={false}
          arataStatus
        />
        <button className={styles.cancel} onClick={() => setEditare(false)}>
          Renunță
        </button>
      </section>
    );
  }

  // Coperta din Etapa 8: imaginea jocului sub un gradient închis
  const gradient = "linear-gradient(to right, rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.5))";
  const bgStyle = {
    backgroundImage: joc.imagine ? `${gradient}, url('${joc.imagine}')` : gradient,
    backgroundColor: "#1e1b4b",
    backgroundSize: "cover",
    backgroundPosition: "center",
  };

  return (
    <section className={`panel ${styles.detail}`} data-testid="detail" style={bgStyle}>
      <Link to="/" className={styles.back}>← Înapoi la bibliotecă</Link>
      <div className={styles.content}>
        <h2 className={joc.terminat ? styles.done : undefined} data-testid="detail-title">
          {joc.titlu}
        </h2>
        <dl className={styles.meta}>
          <div>
            <dt className={styles.label}>Platformă</dt>
            <dd>
              <span className={`badge badge-${joc.platforma}`}>
                {ETICHETE_PLATFORMA[joc.platforma]}
              </span>
            </dd>
          </div>
          <div>
            <dt className={styles.label}>Gen</dt>
            <dd className={styles.val}>{joc.categorie_nume ?? "Fără gen"}</dd>
          </div>
          <div>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.val}>
              {/* bifarea „terminat” direct din pagina jocului; serverul mută bara
                  la 100% (sau înapoi) și afișează / ascunde rating-ul */}
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={joc.terminat}
                  disabled={seSchimbaStatus}
                  onChange={handleToggle}
                  data-testid="detail-toggle"
                  aria-label={`Marchează ${joc.titlu} ca terminat`}
                />
                {joc.terminat ? "Terminat" : "Neterminat"}
              </label>
            </dd>
          </div>
          <div>
            <dt className={styles.label}>Adăugat la</dt>
            <dd className={styles.val}>{new Date(joc.created_at).toLocaleString("ro-RO")}</dd>
          </div>
        </dl>

        <div className={styles.progres}>
          <BaraProgres
            progres={joc.progres}
            editabil={!joc.terminat}
            onSchimba={handleProgres}
            titlu={joc.titlu}
          />
        </div>

        {/* rating-ul și recenzia apar doar după ce jocul e marcat „Terminat” */}
        {joc.terminat && (
          <div className={styles.progres}>
            <RatingRecenzie
              key={joc.id}
              nota={joc.nota}
              recenzie={joc.recenzie}
              onSalveaza={handleRating}
            />
          </div>
        )}

        {error && (
          <p className="error" data-testid="error">
            {error}
          </p>
        )}

        <div className={styles.actions}>
          <button className="btn" onClick={() => setEditare(true)} data-testid="detail-edit">
            Editează
          </button>
          <button className="btn-danger" onClick={handleDelete} data-testid="detail-delete">
            Șterge
          </button>
        </div>
      </div>
    </section>
  );
}
