import express from "express";
import cors from "cors";
import jocuriRouter from "./routes/jocuri.js";
import categoriiRouter from "./routes/categorii.js";
import authRouter from "./routes/auth.js";
import profilRouter, { DIR_UPLOADS } from "./routes/profil.js";
import prieteniRouter from "./routes/prieteni.js";
import mesajeRouter from "./routes/mesaje.js";
import { requireAuth } from "./middleware/auth.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);
// Tot ce e sub /jocuri cere un token valid
app.use("/jocuri", requireAuth, jocuriRouter);
app.use("/categorii", categoriiRouter);
// Profilurile se văd doar de utilizatorii autentificați
app.use("/profil", requireAuth, profilRouter);
// Prieteni (căutare, cod unic, cereri) și chat, doar pentru utilizatori autentificați
app.use("/prieteni", requireAuth, prieteniRouter);
app.use("/mesaje", requireAuth, mesajeRouter);

// Pozele de profil încărcate (fișiere statice); nosniff: browserul nu ghicește alt tip
app.use(
  "/uploads",
  express.static(DIR_UPLOADS, {
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  })
);

app.use((req, res) => {
  res.status(404).json({ error: "Ruta nu există" });
});

app.use((err, req, res, next) => {
  // Cheie străină invalidă, de exemplu categorie_id inexistent
  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ error: "Categoria nu există" });
  }
  // Corp prea mare (de exemplu o poză de profil peste 2 MB)
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Fișierul este prea mare (maximum 2 MB)" });
  }
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: status === 500 ? "Eroare internă" : err.message });
});

export default app;
