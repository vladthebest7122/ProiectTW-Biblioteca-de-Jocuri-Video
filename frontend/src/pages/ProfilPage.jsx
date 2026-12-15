import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Avatar from "../components/Avatar.jsx";
import ProfilEditare from "../components/ProfilEditare.jsx";
import ButonPrietenie from "../components/ButonPrietenie.jsx";
import { Stele } from "../components/RatingRecenzie.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { fetchProfil } from "../api.js";
import { ETICHETE_PLATFORMA, culoareProfil } from "../constants.js";
import styles from "./ProfilPage.module.css";

// /profil trimite la profilul propriu
export function ProfilulMeu() {
  const { user } = useAuth();
  return <Navigate to={`/profil/${user.id}`} replace />;
}

// key={id}: la trecerea la alt profil, starea paginii pornește de la zero
export default function ProfilPage() {
  const { id } = useParams();
  return <Profil key={id} id={id} />;
}

function dataInscrierii(iso) {
  return new Date(iso).toLocaleDateString("ro-RO", { month: "long", year: "numeric" });
}

// Fundalul unui joc: imaginea lui sub un gradient închis, ca pe cardurile din listă
function fundalJoc(imagine) {
  const gradient = "linear-gradient(to bottom, rgba(15, 23, 42, 0.35), rgba(15, 23, 42, 0.92))";
  return { backgroundImage: imagine ? `${gradient}, url('${imagine}')` : gradient };
}

function Profil({ id }) {
  const { actualizeazaUser } = useAuth();
  const [profil, setProfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editare, setEditare] = useState(false);
  const [tab, setTab] = useState("jocuri");
  // crește după o acțiune de prietenie, ca profilul (și lista de prieteni) să se reîncarce
  const [versiune, setVersiune] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetchProfil(id)
      .then((date) => {
        if (!ignore) setProfil(date);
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
  }, [id, versiune]);

  // după salvare: profilul nou vine de la server, iar antetul se actualizează
  function handleSalvat(actualizat) {
    setProfil(actualizat);
    actualizeazaUser({
      nume: actualizat.nume,
      nickname: actualizat.nickname,
      avatar: actualizat.avatar,
    });
    setEditare(false);
  }

  if (loading) {
    return (
      <p className="info" data-testid="loading">
        Se încarcă profilul...
      </p>
    );
  }

  if (error) {
    return (
      <section className="panel">
        <p className="error" data-testid="error">
          {error}
        </p>
        <Link to="/comunitate">← Înapoi la comunitate</Link>
      </section>
    );
  }

  const { statistici: st } = profil;
  const numeAfisat = profil.nickname || profil.nume;
  const culoare = culoareProfil(profil.culoare_profil);

  if (editare) {
    return (
      <ProfilEditare
        profil={profil}
        onSalvat={handleSalvat}
        onAvatar={(avatar) => {
          setProfil((p) => ({ ...p, avatar }));
          actualizeazaUser({ avatar });
        }}
        onRenunta={() => setEditare(false)}
      />
    );
  }

  return (
    <div className={styles.profil} style={{ "--profil": culoare }} data-testid="profil">
      {/* Antetul profilului: fundalul este imaginea jocului din vitrină */}
      <section className={styles.antet} style={fundalJoc(profil.vitrina?.imagine)}>
        <Avatar
          avatar={profil.avatar}
          nume={numeAfisat}
          culoare={profil.culoare_profil}
          marime={148}
          className={styles.avatarMare}
        />
        <div className={styles.identitate}>
          <h1 className={styles.nickname} data-testid="profil-nickname">
            {numeAfisat}
          </h1>
          {profil.nickname && (
            <p className={styles.numeReal} data-testid="profil-nume">
              {profil.nume}
            </p>
          )}
          <p className={styles.membru}>
            Membru din {dataInscrierii(profil.created_at)}
            {!profil.profil_public && <span className={styles.privat}>Profil privat</span>}
          </p>
          <p className={profil.bio ? styles.bio : `${styles.bio} ${styles.gol}`} data-testid="profil-bio">
            {profil.bio || (profil.este_al_meu ? "Nu ai scris încă o biografie." : "Fără biografie.")}
          </p>
        </div>
        {profil.este_al_meu && (
          <button
            type="button"
            className={styles.btnEdit}
            onClick={() => setEditare(true)}
            data-testid="profil-edit"
          >
            Editează profilul
          </button>
        )}
        {!profil.este_al_meu && (
          <div className={styles.actiuniPrietenie}>
            <ButonPrietenie
              userId={profil.id}
              relatie={profil.relatie}
              onSchimbat={() => setVersiune((v) => v + 1)}
            />
          </div>
        )}
      </section>

      <div className={styles.grid}>
        <div className={styles.coloanaPrincipala}>
          {/* Vitrina: jocul preferat, ales de utilizator */}
          {profil.vitrina && (
            <section className={styles.cutie}>
              <h2 className={styles.titluCutie}>Joc preferat</h2>
              <div className={styles.vitrina} style={fundalJoc(profil.vitrina.imagine)} data-testid="vitrina">
                <div>
                  <span className={`badge badge-${profil.vitrina.platforma}`}>
                    {ETICHETE_PLATFORMA[profil.vitrina.platforma]}
                  </span>
                  <h3 className={styles.vitrinaTitlu}>{profil.vitrina.titlu}</h3>
                  {profil.vitrina.categorie_nume && (
                    <span className={styles.gen}>{profil.vitrina.categorie_nume}</span>
                  )}
                </div>
                <div className={styles.vitrinaJos}>
                  <BaraMica progres={profil.vitrina.progres} />
                  {profil.vitrina.nota != null && <Stele nota={profil.vitrina.nota} />}
                </div>
              </div>
            </section>
          )}

          <section className={styles.cutie}>
            <div className={styles.taburi} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "jocuri"}
                className={tab === "jocuri" ? `${styles.tab} ${styles.tabActiv}` : styles.tab}
                onClick={() => setTab("jocuri")}
                data-testid="tab-jocuri"
              >
                Jocuri ({st.total})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "recenzii"}
                className={tab === "recenzii" ? `${styles.tab} ${styles.tabActiv}` : styles.tab}
                onClick={() => setTab("recenzii")}
                data-testid="tab-recenzii"
              >
                Recenzii și rating-uri ({profil.recenzii.length})
              </button>
            </div>

            {tab === "jocuri" ? (
              <ListaJocuri jocuri={profil.jocuri} cuLinkuri={profil.este_al_meu} />
            ) : (
              <ListaRecenzii recenzii={profil.recenzii} cuLinkuri={profil.este_al_meu} />
            )}
          </section>
        </div>

        <div className={styles.coloanaLaterala}>
          {/* Coloana laterală: statistici și prieteni */}
          <aside className={styles.cutie} data-testid="statistici">
            <h2 className={styles.titluCutie}>Statistici</h2>
            <dl className={styles.statistici}>
              <Stat valoare={st.total} eticheta="Jocuri în bibliotecă" />
              <Stat valoare={st.terminate} eticheta="Terminate" />
              <Stat valoare={st.in_progres} eticheta="În progres" />
              <Stat valoare={st.nr_recenzii} eticheta="Recenzii scrise" />
              <Stat
                valoare={st.nota_medie != null ? st.nota_medie.toFixed(1) : "–"}
                eticheta="Nota medie dată"
              />
            </dl>
            <div className={styles.progresMediu}>
              <span>Progres mediu</span>
              <BaraMica progres={st.progres_mediu} />
            </div>
          </aside>

          <SectiunePrieteni prieteni={profil.prieteni} esteAlMeu={profil.este_al_meu} />
        </div>
      </div>
    </div>
  );
}

// Prietenii utilizatorului, ca grilă de avatare; pe profilul propriu, link spre pagina Prieteni
function SectiunePrieteni({ prieteni, esteAlMeu }) {
  return (
    <section className={styles.cutie} data-testid="profil-prieteni">
      <div className={styles.titluCuLink}>
        <h2 className={styles.titluCutie}>Prieteni ({prieteni.length})</h2>
        {esteAlMeu && (
          <Link to="/prieteni" className={styles.linkMic}>
            {prieteni.length ? "Gestionează" : "Adaugă"}
          </Link>
        )}
      </div>
      {prieteni.length === 0 ? (
        <p className={styles.gol}>
          {esteAlMeu ? "Nu ai încă prieteni." : "Niciun prieten de afișat."}
        </p>
      ) : (
        <ul className={styles.gridPrieteni}>
          {prieteni.map((p) => {
            const nume = p.nickname || p.nume;
            return (
              <li key={p.id}>
                <Link to={`/profil/${p.id}`} className={styles.prieten} title={nume}>
                  <Avatar avatar={p.avatar} nume={nume} culoare={p.culoare_profil} marime={56} />
                  <span className={styles.numePrieten}>{nume}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Stat({ valoare, eticheta }) {
  return (
    <div className={styles.stat}>
      <dt>{eticheta}</dt>
      <dd>{valoare}</dd>
    </div>
  );
}

// Bară de progres doar pentru afișare (pe profil progresul nu se modifică)
function BaraMica({ progres }) {
  return (
    <div className={styles.baraMica} aria-label={`Progres ${progres}%`}>
      <div className={styles.baraFundal}>
        <div className={styles.baraPlina} style={{ width: `${progres}%` }} />
      </div>
      <span className={styles.baraProcent}>{progres}%</span>
    </div>
  );
}

// Pe profilul propriu titlurile duc la pagina jocului; la alții nu (jocul e al lor)
function TitluJoc({ id, titlu, cuLink }) {
  return cuLink ? (
    <Link to={`/jocuri/${id}`} className={styles.titluJoc}>
      {titlu}
    </Link>
  ) : (
    <span className={styles.titluJoc}>{titlu}</span>
  );
}

function ListaJocuri({ jocuri, cuLinkuri }) {
  if (jocuri.length === 0) {
    return <p className={styles.gol}>Biblioteca este goală.</p>;
  }
  return (
    <ul className={styles.listaJocuri} data-testid="profil-jocuri">
      {jocuri.map((j) => (
        <li key={j.id} className={styles.randJoc}>
          <div
            className={styles.miniatura}
            style={fundalJoc(j.imagine)}
            aria-hidden="true"
          />
          <div className={styles.randInfo}>
            <div className={styles.randSus}>
              <TitluJoc id={j.id} titlu={j.titlu} cuLink={cuLinkuri} />
              <span className={`badge badge-${j.platforma}`}>{ETICHETE_PLATFORMA[j.platforma]}</span>
            </div>
            <div className={styles.randJos}>
              <BaraMica progres={j.progres} />
              {j.terminat ? (
                j.nota != null ? <Stele nota={j.nota} mic /> : <span className={styles.eticheta}>Terminat</span>
              ) : (
                <span className={styles.eticheta}>În progres</span>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ListaRecenzii({ recenzii, cuLinkuri }) {
  if (recenzii.length === 0) {
    return <p className={styles.gol}>Nicio recenzie sau rating încă.</p>;
  }
  return (
    <ul className={styles.listaRecenzii} data-testid="profil-recenzii">
      {recenzii.map((r) => (
        <li key={r.joc_id} className={styles.recenzie} style={fundalJoc(r.imagine)}>
          <div className={styles.randSus}>
            <TitluJoc id={r.joc_id} titlu={r.titlu} cuLink={cuLinkuri} />
            {r.nota != null && <Stele nota={r.nota} mic />}
          </div>
          {r.recenzie ? (
            <p className={styles.textRecenzie}>„{r.recenzie}”</p>
          ) : (
            <p className={styles.gol}>Doar rating, fără text.</p>
          )}
        </li>
      ))}
    </ul>
  );
}
