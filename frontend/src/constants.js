export const PLATFORME = [
  { value: "pc", label: "PC" },
  { value: "playstation", label: "PlayStation" },
  { value: "xbox", label: "Xbox" },
  { value: "switch", label: "Switch" },
];

export const ETICHETE_PLATFORMA = Object.fromEntries(
  PLATFORME.map((p) => [p.value, p.label])
);

// Culorile de profil; cheile sunt aceleași ca în backend/src/validation.js
export const CULORI_PROFIL = [
  { value: "violet", label: "Violet", hex: "#8b5cf6" },
  { value: "albastru", label: "Albastru", hex: "#3b82f6" },
  { value: "verde", label: "Verde", hex: "#22c55e" },
  { value: "rosu", label: "Roșu", hex: "#ef4444" },
  { value: "portocaliu", label: "Portocaliu", hex: "#f97316" },
  { value: "roz", label: "Roz", hex: "#ec4899" },
];

export function culoareProfil(value) {
  return (CULORI_PROFIL.find((c) => c.value === value) ?? CULORI_PROFIL[0]).hex;
}
