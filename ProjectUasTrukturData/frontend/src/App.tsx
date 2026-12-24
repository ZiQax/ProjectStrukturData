import { useEffect, useState } from "react";
import { api, User } from "./api";
import { BrandMark } from "./components/ui/BrandMark";
import { AuthScreen } from "./features/auth/AuthScreen";
import { Dashboard } from "./features/dashboard/Dashboard";

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    api<User>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setCheckingSession(false));
  }, []);

  if (checkingSession) {
    return (
      <main className="session-loading" aria-label="Memeriksa sesi">
        <BrandMark />
        <span className="skeleton-line" />
      </main>
    );
  }

  if (!user) return <AuthScreen onAuthenticated={setUser} />;
  return <Dashboard user={user} onLogout={() => setUser(null)} />;
}

export default App;
