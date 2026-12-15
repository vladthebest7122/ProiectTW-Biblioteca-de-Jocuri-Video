import { useRef, useState } from "react";
import Avatar from "./Avatar.jsx";
import { deleteAvatar, updateProfil, uploadAvatar } from "../api.js";
import { CULORI_PROFIL } from "../constants.js";
import styles from "./ProfilEditare.module.css";

// Aceleași limite ca în backend/src/validation.js și routes/profil.js
const NUME_MAX = 100;
const NICKNAME_MAX = 32;
const BIO_MAX = 500;
const AVATAR_MAX_MB = 2;
const TIPURI_AVATAR = ["image/png", "image/jpeg", "image/webp", "image/gif"];

// Formularul de editare a profilului propriu.
// Poza se încarcă imediat după alegere; restul câmpurilor se salvează cu „Salvează”.
export default function ProfilEditare({ profil, onSalvat, onAvatar, onRenunta }) {
  const [nume, setNume] = useState(profil.nume);
  const [nickname, setNickname] = useState(profil.nickname ?? "");
  const [bio, setBio] = useState(profil.bio ?? "");
  const [culoare, setCuloare] = useState(profil.culoare_profil);
  const [vitrina, setVitrina] = useState(profil.joc_vitrina_id ?? "");
  const [public_, setPublic] = useState(profil.profil_public);
  const [eroare, setEroare] = useState("");
  const [eroareAvatar, setEroareAvatar] = useState("");
  const [seSalveaza, setSeSalveaza] = useState(false);
  const [seIncarca, setSeIncarca] = useState(false);
  const inputFisier = useRef(null);

  async function handleFisier(e) {
    const fisier = e.target.files?.[0];
    e.target.value = ""; // același fișier se poate alege din nou
    if (!fisier) return;
    if (!TIPURI_AVATAR.includes(fisier.type)) {
      setEroareAvatar("Alege o imagine PNG, JPEG, WEBP sau GIF");
      return;
    }
    if (fisier.size > AVATAR_MAX_MB * 1024 * 1024) {
      setEroareAvatar(`Imaginea are maximum ${AVATAR_MAX_MB} MB`);
      return;
    }
    try {
      setSeIncarca(true);
      setEroareAvatar("");
      const { avatar } = await uploadAvatar(fisier);
      onAvatar(avatar);
    } catch (err) {
      setEroareAvatar(err.message);
    } finally {
      setSeIncarca(false);
    }
  }

  async function handleStergeAvatar() {
    try {
      setEroareAvatar("");
      await deleteAvatar();
      onAvatar(null);
    } catch (err) {
      setEroareAvatar(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (nume.trim() === "") {
      setEroare("Numele este obligatoriu");
      return;
    }
    try {
      setSeSalveaza(true);
      setEroare("");
      const actualizat = await updateProfil({
        nume: nume.trim(),
        nickname: nickname.trim() === "" ? null : nickname.trim(),
        bio: bio.trim() === "" ? null : bio.trim(),
        culoare_profil: culoare,
        joc_vitrina_id: vitrina === "" ? null : Number(vitrina),
        profil_public: public_,
      });
      onSalvat(actualizat);
    } catch (err) {
      setEroare(err.message);
    } finally {
      setSeSalveaza(false);
    }
  }

  return (
    <section className={`panel ${styles.wrap}`} data-testid="profil-form">
      <h2>Editează profilul</h2>

      <div className={styles.avatarRand}>
        <Avatar
          avatar={profil.avatar}
          nume={nickname || nume}
          culoare={culoare}
          marime={112}
        />
        <div className={styles.avatarActiuni}>
          <span className={styles.eticheta}>Poza de profil</span>
          <div className={styles.butoane}>
            <button
              type="button"
              className="btn"
              onClick={() => inputFisier.current.click()}
              disabled={seIncarca}
              data-testid="avatar-upload"
            >
              {seIncarca ? "Se încarcă..." : profil.avatar ? "Schimbă poza" : "Încarcă o poză"}
            </button>
            {profil.avatar && (
              <button type="button" className="btn-danger" onClick={handleStergeAvatar} data-testid="avatar-delete">
                Șterge poza
              </button>
            )}
          </div>
          <span className={styles.ajutor}>PNG, JPEG, WEBP sau GIF, maximum {AVATAR_MAX_MB} MB</span>
          <input
            ref={inputFisier}
            type="file"
            accept={TIPURI_AVATAR.join(",")}
            onChange={handleFisier}
            hidden
            data-testid="avatar-input"
          />
          {eroareAvatar && <p className={styles.eroare}>{eroareAvatar}</p>}
        </div>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.doua}>
          <label>
            Nickname
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={NICKNAME_MAX}
              placeholder="Numele afișat pe profil"
              data-testid="profil-input-nickname"
            />
          </label>
          <label>
            Nume
            <input
              value={nume}
              onChange={(e) => setNume(e.target.value)}
              maxLength={NUME_MAX}
              required
              data-testid="profil-input-nume"
            />
          </label>
        </div>

        <label>
          Biografie
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={BIO_MAX}
            rows={4}
            placeholder="Câteva cuvinte despre tine și jocurile tale preferate"
            data-testid="profil-input-bio"
          />
          <span className={styles.contor}>
            {bio.length}/{BIO_MAX}
          </span>
        </label>

        <fieldset className={styles.culori}>
          <legend>Culoarea profilului</legend>
          <div className={styles.swatches}>
            {CULORI_PROFIL.map((c) => (
              <label
                key={c.value}
                className={culoare === c.value ? `${styles.swatch} ${styles.ales}` : styles.swatch}
                style={{ "--c": c.hex }}
                title={c.label}
              >
                <input
                  type="radio"
                  name="culoare"
                  value={c.value}
                  checked={culoare === c.value}
                  onChange={() => setCuloare(c.value)}
                  aria-label={c.label}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <label>
          Joc preferat (vitrina profilului)
          <select
            value={vitrina}
            onChange={(e) => setVitrina(e.target.value)}
            data-testid="profil-input-vitrina"
          >
            <option value="">Fără joc preferat</option>
            {profil.jocuri.map((j) => (
              <option key={j.id} value={j.id}>
                {j.titlu}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.bifa}>
          <input
            type="checkbox"
            checked={public_}
            onChange={(e) => setPublic(e.target.checked)}
            data-testid="profil-input-public"
          />
          Profil vizibil pentru ceilalți utilizatori
        </label>

        {eroare && <p className={styles.eroare}>{eroare}</p>}

        <div className={styles.butoane}>
          <button type="submit" className="btn" disabled={seSalveaza} data-testid="profil-save">
            {seSalveaza ? "Se salvează..." : "Salvează"}
          </button>
          <button type="button" className={styles.renunta} onClick={onRenunta}>
            Renunță
          </button>
        </div>
      </form>
    </section>
  );
}
