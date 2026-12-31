import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { useAuth } from "../hooks/useAuth";
import { useProfile } from "../hooks/useProfile";
import { extractFieldErrors } from "../services/auth";
import { MAX_PRICE_IDR, MIN_PRICE_IDR, PROFILE_PLATFORMS } from "../services/profile";
import { formatRupiah } from "../utils/formatRupiah";
import { formatTanggal } from "../utils/formatTanggal";

const NO_CONTROL_OR_ANGLE = /^[^\p{Cc}\p{Cf}<>]*$/u;

function platformLabel(slug) {
  return PROFILE_PLATFORMS.find((p) => p.slug === slug)?.label ?? slug;
}

function validateProfileInput({ displayName, maxPriceText }) {
  const errors = {};
  const cleanedName = displayName.trim().replace(/\s+/g, " ");
  if (cleanedName.length < 2) errors.displayName = "Nama tampilan minimal 2 karakter.";
  else if (cleanedName.length > 40) errors.displayName = "Nama tampilan maksimal 40 karakter.";
  else if (!NO_CONTROL_OR_ANGLE.test(cleanedName)) {
    errors.displayName = "Nama tampilan berisi karakter yang tidak diizinkan (< atau >).";
  }

  let maxPriceIdr = null;
  const trimmedPrice = maxPriceText.trim();
  if (trimmedPrice !== "") {
    if (!/^\d+$/.test(trimmedPrice)) {
      errors.maxPriceIdr = "Batas harga harus berupa bilangan bulat rupiah.";
    } else {
      const parsed = Number(trimmedPrice);
      if (!Number.isSafeInteger(parsed) || parsed < MIN_PRICE_IDR || parsed > MAX_PRICE_IDR) {
        errors.maxPriceIdr = `Batas harga harus antara ${formatRupiah(MIN_PRICE_IDR)} dan ${formatRupiah(MAX_PRICE_IDR)}.`;
      } else {
        maxPriceIdr = parsed;
      }
    }
  }

  return { errors, cleanedName, maxPriceIdr };
}

function ProfileForm({ mode, initialProfile, busy, onSubmit, onRequestDelete }) {
  const [displayName, setDisplayName] = useState(initialProfile?.displayName ?? "");
  const [preferredPlatforms, setPreferredPlatforms] = useState(initialProfile?.preferredPlatforms ?? []);
  const [maxPriceText, setMaxPriceText] = useState(
    initialProfile?.maxPriceIdr != null ? String(initialProfile.maxPriceIdr) : "",
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const previewPrice = /^\d+$/.test(maxPriceText.trim()) ? Number(maxPriceText.trim()) : null;

  function togglePlatform(slug) {
    setPreferredPlatforms((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
    if (fieldErrors.preferredPlatforms) {
      setFieldErrors((prev) => ({ ...prev, preferredPlatforms: "" }));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const { errors, cleanedName, maxPriceIdr } = validateProfileInput({ displayName, maxPriceText });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      await onSubmit({
        displayName: cleanedName,
        preferredPlatforms,
        maxPriceIdr,
      });
      setSuccessMessage(
        mode === "create" ? "Profil pemain berhasil dibuat." : "Perubahan profil berhasil disimpan.",
      );
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      setFormError(err?.message || "Gagal menyimpan profil pemain.");
    }
  }

  async function handleDeleteConfirmed() {
    setFormError("");
    setSuccessMessage("");
    try {
      await onRequestDelete();
    } catch (err) {
      setFormError(err?.message || "Gagal menghapus profil pemain.");
      setConfirmDelete(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {formError && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {formError}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-[#00E292]/40 bg-[#003822]/50 px-4 py-3 text-sm text-[#00E292]"
        >
          {successMessage}
        </div>
      )}

      <div>
        <label htmlFor="profile-display-name" className="block text-sm font-medium text-white">
          Nama Tampilan
        </label>
        <input
          id="profile-display-name"
          name="displayName"
          type="text"
          required
          minLength={2}
          maxLength={40}
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value);
            if (fieldErrors.displayName) setFieldErrors((prev) => ({ ...prev, displayName: "" }));
          }}
          aria-invalid={Boolean(fieldErrors.displayName)}
          aria-describedby={fieldErrors.displayName ? "profile-name-error" : "profile-name-hint"}
          placeholder="Contoh: Raken Gamer"
          className="mt-1.5 w-full rounded-xl border border-[#2D2E36] bg-[#14151B] px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:border-[#00E292] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
        />
        <p id="profile-name-hint" className="mt-1 text-xs text-[#9CA3AF]">
          2–40 karakter, tanpa tanda &lt; atau &gt;.
        </p>
        {fieldErrors.displayName && (
          <p id="profile-name-error" role="alert" className="mt-1 text-xs text-red-300">
            {fieldErrors.displayName}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-white">Platform Favorit (Opsional)</legend>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Pilih toko atau platform PC yang paling sering kamu pakai untuk mencari diskon dan giveaway.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {PROFILE_PLATFORMS.map((platform) => {
            const checked = preferredPlatforms.includes(platform.slug);
            return (
              <label
                key={platform.slug}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#00E292] ${
                  checked
                    ? "border-[#00E292] bg-[#003822]/60 text-[#00E292]"
                    : "border-[#2D2E36] bg-[#14151B] text-[#9CA3AF] hover:border-[#3E404C] hover:text-white"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => togglePlatform(platform.slug)}
                  className="accent-[#00E292]"
                />
                <span>{platform.label}</span>
              </label>
            );
          })}
        </div>
        {fieldErrors.preferredPlatforms && (
          <p role="alert" className="mt-1.5 text-xs text-red-300">
            {fieldErrors.preferredPlatforms}
          </p>
        )}
      </fieldset>

      <div>
        <label htmlFor="profile-max-price" className="block text-sm font-medium text-white">
          Batas Harga Game Incaran (Rupiah, Opsional)
        </label>
        <input
          id="profile-max-price"
          name="maxPriceIdr"
          type="text"
          inputMode="numeric"
          value={maxPriceText}
          onChange={(e) => {
            setMaxPriceText(e.target.value);
            if (fieldErrors.maxPriceIdr) setFieldErrors((prev) => ({ ...prev, maxPriceIdr: "" }));
          }}
          aria-invalid={Boolean(fieldErrors.maxPriceIdr)}
          aria-describedby={fieldErrors.maxPriceIdr ? "profile-price-error" : "profile-price-hint"}
          placeholder="Contoh: 250000 (kosongkan jika tanpa batas)"
          className="mt-1.5 w-full rounded-xl border border-[#2D2E36] bg-[#14151B] px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:border-[#00E292] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
        />
        <p id="profile-price-hint" className="mt-1 text-xs text-[#9CA3AF]">
          Bilangan bulat antara {formatRupiah(MIN_PRICE_IDR)} hingga {formatRupiah(MAX_PRICE_IDR)}.
          {previewPrice !== null && previewPrice >= MIN_PRICE_IDR && previewPrice <= MAX_PRICE_IDR && (
            <span className="ml-1.5 font-mono text-[#00E292]">({formatRupiah(previewPrice)})</span>
          )}
        </p>
        {fieldErrors.maxPriceIdr && (
          <p id="profile-price-error" role="alert" className="mt-1 text-xs text-red-300">
            {fieldErrors.maxPriceIdr}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2D2E36] pt-5">
        <button
          type="submit"
          disabled={Boolean(busy)}
          className="rounded-xl bg-[#00E292] px-5 py-2.5 text-sm font-bold text-[#14151B] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy === "create"
            ? "Membuat Profil…"
            : busy === "update"
              ? "Menyimpan…"
              : mode === "create"
                ? "Buat Profil"
                : "Simpan Perubahan"}
        </button>

        {mode === "edit" && !confirmDelete && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={Boolean(busy)}
            className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:opacity-60"
          >
            Hapus Profil
          </button>
        )}
      </div>

      {mode === "edit" && confirmDelete && (
        <div
          role="alertdialog"
          aria-labelledby="delete-profile-title"
          className="rounded-xl border border-red-500/40 bg-red-500/10 p-4"
        >
          <p id="delete-profile-title" className="text-sm font-semibold text-red-200">
            Yakin ingin menghapus profil pemain?
          </p>
          <p className="mt-1 text-xs text-red-200/80">
            Akun dan wishlist tidak ikut terhapus. Kamu bisa membuat profil lagi kapan saja.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDeleteConfirmed}
              disabled={busy === "delete"}
              className="rounded-lg bg-red-500 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300 disabled:opacity-60"
            >
              {busy === "delete" ? "Menghapus…" : "Ya, Hapus Profil"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              disabled={busy === "delete"}
              className="rounded-lg border border-[#343640] bg-[#1A1B22] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#23242C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

export default function Profile() {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAuth();
  const profileState = useProfile();
  const justRegistered = Boolean(location.state?.justRegistered);

  function handleLogout() {
    auth.logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#14151B] text-white flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#00E292]">Pengaturan Akun & Preferensi</p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight sm:text-4xl">Profil Pemain</h1>
            <p className="mt-2 max-w-xl text-sm text-[#9CA3AF]">
              Atur nama tampilan, platform favorit, dan batas harga game incaran untuk akunmu.
            </p>
          </div>

          {auth.status !== "guest" && (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-[#343640] bg-[#1A1B22] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-red-400/60 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
            >
              Keluar
            </button>
          )}
        </div>

        {justRegistered && auth.status === "authenticated" && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-[#00E292]/40 bg-[#003822]/40 px-4 py-3 text-sm text-[#00E292]"
          >
            Akun berhasil dibuat! Lengkapi profil pemainmu di bawah ini agar preferensimu tersimpan.
          </div>
        )}

        {auth.status === "guest" && (
          <section className="mt-8 rounded-2xl border border-[#2D2E36] bg-[#1A1B22] p-6 sm:p-8 text-center">
            <h2 className="text-xl font-bold">Masuk untuk mengelola profil</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#9CA3AF]">
              Pengaturan profil, wishlist akun, preset pencarian, dan bantuan AI hanya tersedia untuk pengguna yang
              sudah login.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/login"
                state={{ from: "/profile" }}
                className="rounded-xl bg-[#00E292] px-5 py-2.5 text-sm font-bold text-[#14151B] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                state={{ from: "/profile" }}
                className="rounded-xl border border-[#343640] bg-[#23242C] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#00E292]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
              >
                Daftar Akun Baru
              </Link>
            </div>
          </section>
        )}

        {auth.status !== "guest" && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[300px_1fr]">
            {/* Kartu Info Akun */}
            <aside className="rounded-2xl border border-[#2D2E36] bg-[#1A1B22] p-5 sm:p-6 h-fit">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#9CA3AF]">Informasi Akun</h2>

              {auth.status === "loading" && (
                <p role="status" className="mt-4 text-sm text-[#9CA3AF]">
                  Memuat data akun…
                </p>
              )}

              {auth.status === "error" && (
                <div className="mt-4 space-y-3 text-sm text-red-300">
                  <p role="alert">{auth.error}</p>
                  <button
                    type="button"
                    onClick={auth.refresh}
                    className="rounded-lg border border-[#343640] bg-[#23242C] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#00E292]"
                  >
                    Coba lagi
                  </button>
                </div>
              )}

              {auth.status === "authenticated" && (
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#9CA3AF]">Email</dt>
                    <dd className="mt-0.5 break-all font-medium text-white">{auth.user.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#9CA3AF]">Peran</dt>
                    <dd className="mt-1">
                      <span className="inline-block rounded-md border border-[#00E292]/30 bg-[#003822] px-2 py-0.5 font-mono text-xs text-[#00E292]">
                        {auth.user.role}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#9CA3AF]">Bergabung sejak</dt>
                    <dd className="mt-0.5 text-white">{formatTanggal(auth.user.createdAt)}</dd>
                  </div>
                </dl>
              )}

              {profileState.status === "ready" && profileState.profile && (
                <div className="mt-6 border-t border-[#2D2E36] pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">Ringkasan Profil</h3>
                  <p className="mt-2 text-base font-bold text-white">{profileState.profile.displayName}</p>
                  <p className="mt-1 text-xs text-[#9CA3AF]">
                    Batas harga:{" "}
                    <span className="font-mono text-white">
                      {profileState.profile.maxPriceIdr != null
                        ? formatRupiah(profileState.profile.maxPriceIdr)
                        : "Tanpa batas"}
                    </span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {profileState.profile.preferredPlatforms.length > 0 ? (
                      profileState.profile.preferredPlatforms.map((slug) => (
                        <span
                          key={slug}
                          className="rounded-md border border-[#2D2E36] bg-[#23242C] px-2 py-0.5 text-[11px] text-[#D1D5DB]"
                        >
                          {platformLabel(slug)}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[#9CA3AF]">Belum memilih platform favorit</span>
                    )}
                  </div>
                </div>
              )}
            </aside>

            {/* Form CRUD Profil */}
            <section className="rounded-2xl border border-[#2D2E36] bg-[#1A1B22] p-5 sm:p-7">
              {profileState.status === "loading" && (
                <div role="status" className="py-10 text-center text-sm text-[#9CA3AF]">
                  Memuat profil pemain…
                </div>
              )}

              {profileState.status === "error" && (
                <div className="py-6 text-center">
                  <p role="alert" className="text-sm text-red-300">
                    {profileState.error}
                  </p>
                  <button
                    type="button"
                    onClick={profileState.refresh}
                    className="mt-4 rounded-xl border border-[#343640] bg-[#23242C] px-4 py-2 text-sm font-semibold text-white transition hover:border-[#00E292] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E292]"
                  >
                    Muat ulang profil
                  </button>
                </div>
              )}

              {profileState.status === "empty" && (
                <div>
                  <div className="mb-6">
                    <h2 className="text-xl font-bold">Buat Profil Pemain</h2>
                    <p className="mt-1 text-sm text-[#9CA3AF]">
                      Kamu belum memiliki profil pemain. Isi formulir di bawah untuk mulai menyimpan preferensimu.
                    </p>
                  </div>
                  <ProfileForm
                    key="create-profile"
                    mode="create"
                    initialProfile={null}
                    busy={profileState.busy}
                    onSubmit={profileState.create}
                  />
                </div>
              )}

              {profileState.status === "ready" && profileState.profile && (
                <div>
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold">Ubah Profil Pemain</h2>
                      <p className="mt-1 text-xs text-[#9CA3AF]">
                        Terakhir diperbarui: {formatTanggal(profileState.profile.updatedAt)}
                      </p>
                    </div>
                  </div>
                  <ProfileForm
                    key={profileState.profile.id}
                    mode="edit"
                    initialProfile={profileState.profile}
                    busy={profileState.busy}
                    onSubmit={profileState.update}
                    onRequestDelete={profileState.remove}
                  />
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
