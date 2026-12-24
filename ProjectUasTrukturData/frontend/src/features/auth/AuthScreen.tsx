import { FormEvent, useState } from "react";
import { api, User } from "../../api";
import { BrandMark } from "../../components/ui/BrandMark";
import { Button } from "../../components/ui/Button";

type AuthMode = "login" | "register";

type AuthScreenProps = {
  onAuthenticated: (user: User) => void;
};

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await api<User>(`/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      onAuthenticated(user);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Terjadi kesalahan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="auth-brand"><BrandMark /><span>NiskalaFarm <strong>Monitor</strong></span></div>
        <div className="auth-copy">
          <p className="eyebrow">Monitoring Lahan Secara Real-Time</p>
          <h1>Analisa Kondisi Lahan</h1>
          <p>Pantau kondisi Lahan dimanapun Anda berada.</p>
        </div>
        <div className="field-note">
          <span className="field-note-dot" />
          <span>Kemudahan Pengoperasian Aplikasi yang di rancang khusus untuk para petani</span>
        </div>
        <div className="auth-landscape" aria-hidden="true">
          <span className="sun" />
          <span className="ridge ridge-back" />
          <span className="ridge ridge-front" />
          <span className="field-row field-row-one" />
          <span className="field-row field-row-two" />
          <span className="field-row field-row-three" />
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <p className="eyebrow">{mode === "login" ? "SELAMAT DATANG KEMBALI" : "MULAI DARI SINI"}</p>
          <h2>{mode === "login" ? "Masuk ke lahan Anda" : "Buat akun petani"}</h2>
          <p className="muted-copy">
            {mode === "login"
              ? "Gunakan akun Anda untuk melanjutkan pemantauan."
              : "Data sensor Anda terlindungi dan hanya dapat diakses setelah masuk."}
          </p>
          <form onSubmit={submit} className="auth-form">
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@contoh.id"
                required
              />
            </label>
            <label>
              Kata sandi
              <input
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={mode === "register" ? 12 : 1}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === "register" ? "Minimal 12 karakter" : "Masukkan kata sandi"}
                required
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <Button wide disabled={busy}>
              {busy ? "Memproses..." : mode === "login" ? "Masuk" : "Buat akun"}
            </Button>
          </form>
          <p className="auth-switch">
            {mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
            <button
              className="text-button"
              onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
            >
              {mode === "login" ? "Daftar" : "Masuk"}
            </button>
          </p>
          <p className="security-note">Sesi terlindungi · Penyimpanan data terenkripsi</p>
        </div>
      </section>
    </main>
  );
}
