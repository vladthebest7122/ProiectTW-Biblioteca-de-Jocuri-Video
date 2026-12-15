// Numerele din meniul lateral (cereri noi, mesaje necitite) se reîncarcă periodic.
// După o acțiune (accepți o cerere, citești mesaje) paginile cer o reîncărcare imediată.
const EVENIMENT = "gamevault:rezumat";

export function reimprospateazaRezumat() {
  window.dispatchEvent(new Event(EVENIMENT));
}

export function laReimprospatare(fn) {
  window.addEventListener(EVENIMENT, fn);
  return () => window.removeEventListener(EVENIMENT, fn);
}

// Codul se păstrează fără cratimă; se afișează ca ABCD-2345
export function formateazaCod(cod) {
  return cod ? `${cod.slice(0, 4)}-${cod.slice(4)}` : "";
}
