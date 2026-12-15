import { urlAvatar } from "../api.js";
import { culoareProfil } from "../constants.js";
import styles from "./Avatar.module.css";

// Poza de profil; fără poză se afișează inițialele pe culoarea profilului
export default function Avatar({ avatar, nume, culoare, marime = 40, className = "" }) {
  const initiale = (nume || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
  const stil = {
    width: marime,
    height: marime,
    fontSize: marime * 0.4,
    "--culoare": culoareProfil(culoare),
  };

  return avatar ? (
    <img
      src={urlAvatar(avatar)}
      alt={`Poza de profil a lui ${nume}`}
      className={`${styles.avatar} ${className}`}
      style={stil}
      data-testid="avatar"
    />
  ) : (
    <span
      className={`${styles.avatar} ${styles.initiale} ${className}`}
      style={stil}
      role="img"
      aria-label={`Avatar ${nume}`}
      data-testid="avatar"
    >
      {initiale}
    </span>
  );
}
