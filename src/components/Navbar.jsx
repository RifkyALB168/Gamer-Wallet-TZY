import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useExchangeRate } from "../hooks/useExchangeRate";
import { formatRupiah } from "../utils/formatRupiah";

const NAV_LINKS = [
  { name: "Home", path: "/" },
  { name: "Cari Game", path: "/search" },
  { name: "Game Gratis", path: "/free-games" },
  { name: "Wishlist", path: "/wishlist" },
  { name: "Budget Planner", path: "/budget" },
  { name: "Kontak", path: "/about" },
];

function userInitials(email) {
  if (!email) return "AK";
  const prefix = email.split("@")[0].replace(/[^a-z0-9]/gi, "");
  return (prefix.slice(0, 2) || "AK").toUpperCase();
}

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const { rate } = useExchangeRate();
  const [menuOpenPath, setMenuOpenPath] = useState(null);
  const mobileOpen = menuOpenPath === location.pathname;

  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";
  const fromState = isAuthPage ? undefined : { from: location.pathname };

  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        const tag = document.activeElement?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        event.preventDefault();
        navigate("/search");
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  function handleLogout() {
    auth.logout();
    setMenuOpenPath(null);
    if (location.pathname === "/profile") navigate("/", { replace: true });
  }

  return (
    <header className="sticky top-0 z-50 bg-[#14151B]/90 backdrop-blur-md border-b border-[#2D2E36] px-4 sm:px-6 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
          >
            <span className="font-bold text-white text-base">Gamer Wallet</span>
            <span className="bg-[#003822] text-[#00E292] text-xs px-2 py-0.5 rounded font-mono border border-[#00E292]/30">
              TZY
            </span>
          </Link>
          <span className="hidden xl:inline-block text-[11px] text-[#9CA3AF] border-l border-[#2D2E36] pl-3">
            Diskon Game & Finansial Mahasiswa
          </span>
        </div>

        {/* Menu Navigasi Tengah (Desktop) */}
        <nav
          aria-label="Navigasi utama"
          className="hidden lg:flex items-center gap-1 bg-[#1A1B22] px-2 py-1 rounded-xl border border-[#2D2E36] text-xs font-medium"
        >
          {NAV_LINKS.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.name}
                to={link.path}
                aria-current={isActive ? "page" : undefined}
                className={`px-3 py-1.5 rounded-lg transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] ${
                  isActive
                    ? "bg-[#00E292] text-[#14151B] font-bold"
                    : "text-[#9CA3AF] hover:text-white"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Info Kurs, Cari Cepat, dan Sesi Akun */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-[#1A1B22] border border-[#2D2E36] rounded-xl text-xs"
            title="Perkiraan kurs USD ke IDR"
          >
            <span className="w-2 h-2 rounded-full bg-[#00E292]" aria-hidden="true"></span>
            <span className="text-white font-medium font-mono">
              1 USD ≈ {rate ? formatRupiah(rate) : "…"}
            </span>
          </div>

          <Link
            to="/search"
            aria-label="Cari diskon game (Ctrl + K)"
            className="hidden md:flex items-center bg-[#1A1B22] border border-[#2D2E36] px-3 py-1.5 rounded-xl text-xs text-[#9CA3AF] hover:border-[#00E292]/60 hover:text-white transition gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
          >
            <span>Cari diskon…</span>
            <kbd className="bg-[#23242C] px-1.5 py-0.5 rounded text-[10px] text-white font-mono">
              Ctrl+K
            </kbd>
          </Link>

          {auth.status === "guest" ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                state={fromState}
                className="rounded-xl border border-[#343640] bg-[#1A1B22] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#00E292]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                state={fromState}
                className="rounded-xl bg-[#00E292] px-3.5 py-1.5 text-xs font-bold text-[#14151B] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              >
                Daftar
              </Link>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/profile"
                aria-current={location.pathname === "/profile" ? "page" : undefined}
                title={auth.user?.email || "Profil Akun"}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] ${
                  location.pathname === "/profile"
                    ? "border-[#00E292] bg-[#003822] text-[#00E292]"
                    : "border-[#2D2E36] bg-[#1A1B22] text-white hover:border-[#00E292]/60"
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#23242C] text-[11px] font-bold text-[#00E292]">
                  {userInitials(auth.user?.email)}
                </span>
                <span className="max-w-28 truncate">Profil</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border border-[#343640] bg-[#1A1B22] px-3 py-1.5 text-xs font-semibold text-[#9CA3AF] transition hover:border-red-400/60 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              >
                Keluar
              </button>
            </div>
          )}

          {/* Tombol Menu Mobile */}
          <button
            type="button"
            onClick={() => setMenuOpenPath(mobileOpen ? null : location.pathname)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-[#2D2E36] bg-[#1A1B22] text-white hover:border-[#00E292]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
          >
            {mobileOpen ? (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Menu Mobile */}
      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Navigasi mobile"
          className="lg:hidden mt-3 border-t border-[#2D2E36] pt-3 space-y-1.5"
        >
          {NAV_LINKS.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setMenuOpenPath(null)}
                aria-current={isActive ? "page" : undefined}
                className={`block rounded-xl px-3.5 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] ${
                  isActive
                    ? "bg-[#00E292] text-[#14151B] font-bold"
                    : "text-[#D1D5DB] hover:bg-[#1A1B22] hover:text-white"
                }`}
              >
                {link.name}
              </Link>
            );
          })}

          <div className="border-t border-[#2D2E36] pt-3 mt-3 flex flex-wrap gap-2">
            {auth.status === "guest" ? (
              <>
                <Link
                  to="/login"
                  state={fromState}
                  onClick={() => setMenuOpenPath(null)}
                  className="flex-1 text-center rounded-xl border border-[#343640] bg-[#1A1B22] px-4 py-2 text-sm font-semibold text-white"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  state={fromState}
                  onClick={() => setMenuOpenPath(null)}
                  className="flex-1 text-center rounded-xl bg-[#00E292] px-4 py-2 text-sm font-bold text-[#14151B]"
                >
                  Daftar
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMenuOpenPath(null)}
                  className="flex-1 text-center rounded-xl border border-[#00E292]/40 bg-[#003822]/50 px-4 py-2 text-sm font-semibold text-[#00E292]"
                >
                  Profil{auth.user?.email ? ` (${auth.user.email})` : ""}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300"
                >
                  Keluar
                </button>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
