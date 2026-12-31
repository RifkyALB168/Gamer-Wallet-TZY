import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { startAuthSession, useAuth } from "../hooks/useAuth";
import { extractFieldErrors, registerAccount, safeRedirectPath } from "../services/auth";

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAuth();
  const redirectTo = safeRedirectPath(location.state?.from, "/profile");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  function validate() {
    const errors = {};
    const trimmed = email.trim();
    if (!trimmed) errors.email = "Email wajib diisi.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) errors.email = "Format email tidak valid.";

    if (password.length < 8) errors.password = "Password minimal 8 karakter.";
    else if (password.length > 72) errors.password = "Password maksimal 72 karakter.";

    if (confirmPassword !== password) errors.confirmPassword = "Konfirmasi password tidak cocok.";
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const session = await registerAccount({ email, password });
      startAuthSession(session);
      navigate(redirectTo, { replace: true, state: { justRegistered: true } });
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      setFormError(err?.message || "Pendaftaran akun gagal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#14151B] text-white flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-[#2D2E36] bg-[#1A1B22] p-6 sm:p-8 shadow-xl">
          <div className="mb-6">
            <span className="inline-block rounded-lg border border-[#00E292]/30 bg-[#003822] px-2.5 py-1 text-xs font-semibold text-[#00E292]">
              Akun Baru
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Daftar Akun</h1>
            <p className="mt-1.5 text-sm text-[#9CA3AF]">
              Buat akun gratis untuk menyimpan profil game, wishlist, dan rencana tabunganmu.
            </p>
          </div>

          {auth.status === "authenticated" && (
            <div role="status" className="mb-6 rounded-xl border border-[#00E292]/30 bg-[#003822]/40 p-4 text-sm">
              <p className="font-medium text-white">
                Kamu sedang masuk sebagai <span className="text-[#00E292]">{auth.user.email}</span>.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  to="/profile"
                  className="rounded-lg bg-[#00E292] px-3.5 py-2 text-xs font-bold text-[#14151B] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                >
                  Ke Halaman Profil
                </Link>
                <button
                  type="button"
                  onClick={auth.logout}
                  className="rounded-lg border border-[#343640] bg-[#23242C] px-3.5 py-2 text-xs font-semibold text-white transition hover:border-red-400/60 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                >
                  Keluar Akun
                </button>
              </div>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="register-email" className="block text-sm font-medium text-white">
                Email
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
                placeholder="nama@contoh.com"
                className="mt-1.5 w-full rounded-xl border border-[#2D2E36] bg-[#14151B] px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:border-[#00E292] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              />
              {fieldErrors.email && (
                <p id="register-email-error" role="alert" className="mt-1.5 text-xs text-red-300">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="register-password" className="block text-sm font-medium text-white">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-xs font-medium text-[#9CA3AF] hover:text-[#00E292] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] rounded"
                >
                  {showPassword ? "Sembunyikan" : "Tampilkan"}
                </button>
              </div>
              <input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "register-password-error" : "register-password-hint"}
                placeholder="Minimal 8 karakter"
                className="mt-1.5 w-full rounded-xl border border-[#2D2E36] bg-[#14151B] px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:border-[#00E292] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              />
              <p id="register-password-hint" className="mt-1 text-xs text-[#9CA3AF]">
                Gunakan 8–72 karakter.
              </p>
              {fieldErrors.password && (
                <p id="register-password-error" role="alert" className="mt-1 text-xs text-red-300">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="register-confirm" className="block text-sm font-medium text-white">
                Konfirmasi Password
              </label>
              <input
                id="register-confirm"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                }}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={fieldErrors.confirmPassword ? "register-confirm-error" : undefined}
                placeholder="Ulangi password"
                className="mt-1.5 w-full rounded-xl border border-[#2D2E36] bg-[#14151B] px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:border-[#00E292] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              />
              {fieldErrors.confirmPassword && (
                <p id="register-confirm-error" role="alert" className="mt-1.5 text-xs text-red-300">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-xl bg-[#00E292] px-4 py-2.5 text-sm font-bold text-[#14151B] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Mendaftarkan…" : "Buat Akun"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#9CA3AF]">
            Sudah punya akun?{" "}
            <Link
              to="/login"
              state={{ from: redirectTo }}
              className="font-semibold text-[#00E292] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] rounded"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
