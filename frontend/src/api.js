// Toate cererile HTTP stau aici; componentele nu apelează fetch direct.
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

const TOKEN_KEY = "gamevault_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// AuthProvider înregistrează aici o funcție de ieșire din cont, pentru 401
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Funcție comună: trimite JSON și aruncă eroare dacă răspunsul nu este 2xx
async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    // API-ul propriu răspunde cu { error: "..." }
    const body = await res.json().catch(() => ({}));
    // Token expirat sau invalid pe o rută protejată: ieșire din cont
    if (res.status === 401 && token && !path.startsWith("/auth/")) {
      onUnauthorized();
    }
    throw new Error(body.error || `Eroare server: ${res.status}`);
  }

  // 204 No Content nu are corp
  return res.status === 204 ? null : res.json();
}

// Autentificare
export function login(email, parola) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, parola }),
  });
}

export function register(nume, email, parola) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ nume, email, parola }),
  });
}

export function fetchMe() {
  return request("/auth/me");
}

// Jocuri
export function fetchJocuri() {
  return request("/jocuri");
}

export function fetchJoc(id) {
  return request(`/jocuri/${id}`);
}

export function createJoc(joc) {
  return request("/jocuri", { method: "POST", body: JSON.stringify(joc) });
}

export function updateJoc(id, changes) {
  return request(`/jocuri/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteJoc(id) {
  return request(`/jocuri/${id}`, { method: "DELETE" });
}

// Genuri (tabela categorii)
export function fetchCategorii() {
  return request("/categorii");
}

// Profiluri
export function fetchProfiluri() {
  return request("/profil");
}

export function fetchProfil(id) {
  return request(`/profil/${id}`);
}

export function updateProfil(changes) {
  return request("/profil", { method: "PATCH", body: JSON.stringify(changes) });
}

// Poza se trimite ca atare (corpul cererii este fișierul), nu ca JSON
export function uploadAvatar(fisier) {
  return request("/profil/avatar", {
    method: "PUT",
    body: fisier,
    headers: { "Content-Type": fisier.type },
  });
}

export function deleteAvatar() {
  return request("/profil/avatar", { method: "DELETE" });
}

// Pozele de profil sunt servite de API, nu de serverul Vite
export function urlAvatar(cale) {
  return cale ? `${API_URL}${cale}` : null;
}

// Prieteni
export function fetchPrieteni() {
  return request("/prieteni");
}

// numerele din meniul lateral: cereri de prietenie noi și mesaje necitite
export function fetchRezumatPrieteni() {
  return request("/prieteni/rezumat");
}

export function cautaUtilizatori(q) {
  return request(`/prieteni/cauta?q=${encodeURIComponent(q)}`);
}

// prin căutare / profil: { user_id }; prin cod: { cod }
export function trimiteCererePrietenie(date) {
  return request("/prieteni/cereri", { method: "POST", body: JSON.stringify(date) });
}

export function acceptaCererePrietenie(userId) {
  return request(`/prieteni/cereri/${userId}/accepta`, { method: "POST" });
}

// refuză o cerere primită, anulează una trimisă sau șterge un prieten
export function stergePrietenie(userId) {
  return request(`/prieteni/${userId}`, { method: "DELETE" });
}

export function regenereazaCodPrieten() {
  return request("/prieteni/cod", { method: "POST" });
}

// Chat
export function fetchConversatii() {
  return request("/mesaje");
}

// optiuni: { dupa } pentru mesajele noi, { inainte } pentru cele mai vechi
export function fetchMesaje(userId, optiuni = {}) {
  const params = new URLSearchParams();
  if (optiuni.dupa) params.set("dupa", optiuni.dupa);
  if (optiuni.inainte) params.set("inainte", optiuni.inainte);
  const qs = params.toString();
  return request(`/mesaje/${userId}${qs ? `?${qs}` : ""}`);
}

export function trimiteMesaj(userId, text) {
  return request(`/mesaje/${userId}`, { method: "POST", body: JSON.stringify({ text }) });
}
