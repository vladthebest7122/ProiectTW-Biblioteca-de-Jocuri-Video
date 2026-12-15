import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import Avatar from "./Avatar.jsx";
import { fetchRezumatPrieteni } from "../api.js";
import { laReimprospatare } from "../rezumat.js";
import styles from "./Layout.module.css";

const CHEIE_RESTRANS = "meniuRestrans";
// la câte milisecunde se verifică dacă au venit cereri de prietenie sau mesaje noi
const INTERVAL_REZUMAT = 15000;

function temaInitiala() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function restransInitial() {
  try {
    return localStorage.getItem(CHEIE_RESTRANS) === "1";
  } catch {
    return false;
  }
}

// Numărul mic de pe iconiță (cereri noi / mesaje necitite)
function Bulina({ numar, eticheta }) {
  if (!numar) return null;
  return (
    <span className={styles.bulina} aria-label={eticheta}>
      {numar > 99 ? "99+" : numar}
    </span>
  );
}

function navClass({ isActive }) {
  return isActive ? `${styles.link} ${styles.active}` : styles.link;
}

/* Iconițe simple (SVG inline), vizibile și când meniul e restrâns */
function Icon({ nume }) {
  const cai = {
    jocuri: "M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-3.96 3.43l-.7 4.95A3 3 0 0 0 5 17c1 0 1.9-.5 2.4-1.3L9 14h6l1.6 1.7A3 3 0 0 0 19 17a3 3 0 0 0 2.96-3.62l-.7-4.95A4 4 0 0 0 17.3 5z",
    comunitate: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    prieteni: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM16 11l2 2 4-4",
    mesaje: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
    despre: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01",
    login: "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3",
    register: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6",
    logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
    luna: "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z",
    soare: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42",
    stanga: "M15 18l-6-6 6-6",
    dreapta: "M9 18l6-6-6-6",
    meniu: "M3 6h18M3 12h18M3 18h18",
    inchide: "M18 6L6 18M6 6l12 12",
  };
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={cai[nume]} />
    </svg>
  );
}

export default function Layout() {
  const [tema, setTema] = useState(temaInitiala);
  const [restrans, setRestrans] = useState(restransInitial);
  const [deschisMobil, setDeschisMobil] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [rezumat, setRezumat] = useState({ cereri_primite: 0, mesaje_necitite: 0 });
  const userId = user?.id;

  // cereri de prietenie și mesaje necitite: la pornire, periodic, la schimbarea paginii
  // și când o pagină anunță o schimbare (ai acceptat o cerere, ai citit mesaje)
  useEffect(() => {
    if (!userId) return;
    let activ = true;
    const incarca = () => {
      if (document.hidden) return;
      fetchRezumatPrieteni()
        .then((r) => {
          if (activ) setRezumat(r);
        })
        .catch(() => {});
    };
    incarca();
    const id = setInterval(incarca, INTERVAL_REZUMAT);
    const opreste = laReimprospatare(incarca);
    return () => {
      activ = false;
      clearInterval(id);
      opreste();
    };
  }, [userId, location.pathname]);

  // păstrăm alegerea restrâns/extins între vizite
  useEffect(() => {
    try {
      localStorage.setItem(CHEIE_RESTRANS, restrans ? "1" : "0");
    } catch {
      /* localStorage indisponibil */
    }
  }, [restrans]);

  // pe mobil, meniul se închide după ce alegi o pagină
  const [caleAnterioara, setCaleAnterioara] = useState(location.pathname);
  if (caleAnterioara !== location.pathname) {
    setCaleAnterioara(location.pathname);
    setDeschisMobil(false);
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function handleTema() {
    const noua = tema === "dark" ? "light" : "dark";
    setTema(noua);
    document.documentElement.dataset.theme = noua;
  }

  const numeUser = user ? user.nickname || user.nume : "";
  const claseSidebar = [
    styles.sidebar,
    restrans ? styles.restrans : "",
    deschisMobil ? styles.deschisMobil : "",
  ].join(" ");

  return (
    <div className={`${styles.shell} ${restrans ? styles.shellRestrans : ""}`}>
      {/* bară de sus vizibilă doar pe ecrane mici */}
      <header className={styles.topbar}>
        <button
          className={styles.hamburger}
          onClick={() => setDeschisMobil(true)}
          aria-label="Deschide meniul"
          aria-expanded={deschisMobil}
        >
          <Icon nume="meniu" />
        </button>
        <span className={styles.logoMic}>GameVault</span>
      </header>

      {deschisMobil && (
        <div className={styles.fundal} onClick={() => setDeschisMobil(false)} aria-hidden="true" />
      )}

      <aside className={claseSidebar} aria-label="Meniu principal">
        <div className={styles.antet}>
          <span className={styles.logo}>{restrans ? "GV" : "GameVault"}</span>
          <button
            className={styles.inchideMobil}
            onClick={() => setDeschisMobil(false)}
            aria-label="Închide meniul"
          >
            <Icon nume="inchide" />
          </button>
        </div>

        <nav className={styles.nav} data-testid="nav">
          {user && (
            <>
              <NavLink to="/" end className={navClass} title="Jocuri">
                <Icon nume="jocuri" /><span className={styles.text}>Jocuri</span>
              </NavLink>
              <NavLink to="/comunitate" className={navClass} title="Comunitate">
                <Icon nume="comunitate" /><span className={styles.text}>Comunitate</span>
              </NavLink>
              <NavLink to="/prieteni" className={navClass} title="Prieteni" data-testid="nav-prieteni">
                <span className={styles.iconCuBulina}>
                  <Icon nume="prieteni" />
                  <Bulina numar={rezumat.cereri_primite} eticheta="cereri de prietenie noi" />
                </span>
                <span className={styles.text}>Prieteni</span>
              </NavLink>
              <NavLink to="/mesaje" className={navClass} title="Mesaje" data-testid="nav-mesaje">
                <span className={styles.iconCuBulina}>
                  <Icon nume="mesaje" />
                  <Bulina numar={rezumat.mesaje_necitite} eticheta="mesaje necitite" />
                </span>
                <span className={styles.text}>Mesaje</span>
              </NavLink>
            </>
          )}
          <NavLink to="/despre" className={navClass} title="Despre">
            <Icon nume="despre" /><span className={styles.text}>Despre</span>
          </NavLink>
          {!user && (
            <>
              <NavLink to="/login" className={navClass} title="Autentificare">
                <Icon nume="login" /><span className={styles.text}>Autentificare</span>
              </NavLink>
              <NavLink to="/register" className={navClass} title="Cont nou">
                <Icon nume="register" /><span className={styles.text}>Cont nou</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className={styles.subsol}>
          {user && (
            <>
              {/* numele din meniu duce la profilul propriu */}
              <NavLink
                to={`/profil/${user.id}`}
                className={({ isActive }) =>
                  isActive ? `${styles.user} ${styles.userActiv}` : styles.user
                }
                title={numeUser}
                data-testid="nav-profil"
              >
                <Avatar avatar={user.avatar} nume={numeUser} marime={28} />
                <span className={styles.text}>{numeUser}</span>
              </NavLink>
              <button className={styles.actiune} onClick={handleLogout} title="Ieșire" data-testid="logout">
                <Icon nume="logout" /><span className={styles.text}>Ieșire</span>
              </button>
            </>
          )}
          <button
            className={styles.actiune}
            onClick={handleTema}
            aria-pressed={tema === "dark"}
            title={tema === "dark" ? "Mod luminos" : "Mod întunecat"}
          >
            <Icon nume={tema === "dark" ? "soare" : "luna"} />
            <span className={styles.text}>{tema === "dark" ? "Mod luminos" : "Mod întunecat"}</span>
          </button>
          <button
            className={`${styles.actiune} ${styles.comutator}`}
            onClick={() => setRestrans((r) => !r)}
            aria-label={restrans ? "Extinde meniul" : "Restrânge meniul"}
            aria-expanded={!restrans}
            title={restrans ? "Extinde meniul" : "Restrânge meniul"}
            data-testid="comuta-meniu"
          >
            <Icon nume={restrans ? "dreapta" : "stanga"} />
            <span className={styles.text}>Restrânge</span>
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
