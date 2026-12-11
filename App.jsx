import { Navigate, Route, Routes } from "react-router-dom";
import { homeFor as home, useAuth } from "./auth";
import { Loading } from "./components/ui";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Setup from "./pages/Setup";
import Patient from "./pages/Patient";
import Reception from "./pages/Reception";
import TvBoard from "./pages/TvBoard";
import Doctor from "./pages/Doctor";
import Owner from "./pages/Owner";

// Each role can only open its own area; anything else is sent to its own home screen
function Guard({ role, children }) {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={home[user.role]} replace />;
  return children;
}

// Login/Register pages: logged-in users skip them
function Guest({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  return user ? <Navigate to={home[user.role]} replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Guest><Login /></Guest>} />
      <Route path="/register" element={<Guest><Register /></Guest>} />
      <Route path="/setup" element={<Guest><Setup /></Guest>} />
      <Route path="/patient" element={<Guard role="patient"><Patient /></Guard>} />
      <Route path="/reception" element={<Guard role="reception"><Reception /></Guard>} />
      <Route path="/reception/tv" element={<Guard role="reception"><TvBoard /></Guard>} />
      <Route path="/doctor" element={<Guard role="doctor"><Doctor /></Guard>} />
      <Route path="/owner" element={<Guard role="owner"><Owner /></Guard>} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
