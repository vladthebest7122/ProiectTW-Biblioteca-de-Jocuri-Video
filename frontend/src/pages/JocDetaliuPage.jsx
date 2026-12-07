import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import JocForm from "../components/JocForm.jsx";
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
            <dd className={styles.val}>{joc.terminat ? "Terminat" : "Neterminat"}</dd>
          </div>
          <div>
            <dt className={styles.label}>Adăugat la</dt>
            <dd className={styles.val}>{new Date(joc.created_at).toLocaleString("ro-RO")}</dd>
          </div>
        </dl>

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
