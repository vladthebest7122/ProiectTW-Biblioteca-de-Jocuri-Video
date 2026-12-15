import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./auth/ProtectedRoute.jsx";
import JocuriPage from "./pages/JocuriPage.jsx";
import JocDetaliuPage from "./pages/JocDetaliuPage.jsx";
import DesprePage from "./pages/DesprePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProfilPage, { ProfilulMeu } from "./pages/ProfilPage.jsx";
import ComunitatePage from "./pages/ComunitatePage.jsx";
import PrieteniPage from "./pages/PrieteniPage.jsx";
import MesajePage from "./pages/MesajePage.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Publice */}
        <Route path="/despre" element={<DesprePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Private: doar pentru utilizatori autentificați */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<JocuriPage />} />
          <Route path="/jocuri/:id" element={<JocDetaliuPage />} />
          <Route path="/profil" element={<ProfilulMeu />} />
          <Route path="/profil/:id" element={<ProfilPage />} />
          <Route path="/comunitate" element={<ComunitatePage />} />
          <Route path="/prieteni" element={<PrieteniPage />} />
          <Route path="/mesaje" element={<MesajePage />} />
          <Route path="/mesaje/:id" element={<MesajePage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
