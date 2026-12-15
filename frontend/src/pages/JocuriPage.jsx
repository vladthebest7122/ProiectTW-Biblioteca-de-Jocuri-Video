import { useEffect, useState } from "react";
import JocList from "../components/JocList.jsx";
import JocForm from "../components/JocForm.jsx";
import {
  createJoc,
  deleteJoc,
  fetchCategorii,
  fetchJocuri,
  updateJoc,
} from "../api.js";
import styles from "./JocuriPage.module.css";

export default function JocuriPage() {
  const [jocuri, setJocuri] = useState([]);
  const [categorii, setCategorii] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const [dateJocuri, dateCategorii] = await Promise.all([
          fetchJocuri(),
          fetchCategorii(),
        ]);
        if (!ignore) {
          setJocuri(dateJocuri);
          setCategorii(dateCategorii);
        }
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  async function handleAdd(joc) {
    const creat = await createJoc(joc);
    setJocuri((prev) => [creat, ...prev]);
  }

  async function handleToggle(id) {
    const joc = jocuri.find((j) => j.id === id);
    if (!joc) return;
    try {
      const actualizat = await updateJoc(id, { terminat: !joc.terminat });
      setJocuri((prev) => prev.map((j) => (j.id === id ? actualizat : j)));
    } catch (err) {
      setError(err.message);
    }
  }

  // Eroarea e afișată de bara de progres, care revine la valoarea salvată
  async function handleProgres(id, progres) {
    const actualizat = await updateJoc(id, { progres });
    setJocuri((prev) => prev.map((j) => (j.id === id ? actualizat : j)));
  }

  async function handleDelete(id) {
    try {
      await deleteJoc(id);
      setJocuri((prev) => prev.filter((j) => j.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  const neterminate = jocuri.filter((j) => !j.terminat).length;

  return (
    <div className={styles.grid}>
      <section className="panel">
        <h2>Adaugă joc</h2>
        <JocForm categorii={categorii} onSubmit={handleAdd} />
      </section>

      <section className="panel">
        <h2>Jocurile mele</h2>
        <p className={styles.summary}>
          {jocuri.length} jocuri, dintre care {neterminate} neterminate
        </p>

        {loading && (
          <p className="info" data-testid="loading">
            Se încarcă...
          </p>
        )}

        {error && (
          <p className="error" data-testid="error">
            {error}
          </p>
        )}

        {!loading && (
          <JocList
            jocuri={jocuri}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onProgres={handleProgres}
          />
        )}
      </section>
    </div>
  );
}