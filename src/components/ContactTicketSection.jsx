import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";
import { getAccessToken, subscribeSession } from "../services/authSession.js";

const CATEGORIES = ["Bug Aplikasi", "Harga & Kurs", "Wishlist", "Akun", "Lainnya"];

const STATUS_STYLE = {
  OPEN: "bg-[#3b2a1a] text-[#f97316]",
  IN_PROGRESS: "bg-[#1a2f3b] text-[#38bdf8]",
  RESOLVED: "bg-[#1a3b2b] text-[#34e0a1]",
};

export default function ContactTicketSection() {
  const [token, setToken] = useState(() => getAccessToken());
  const [user, setUser] = useState(null);
  const [tickets, setTickets] = useState([]);

  const [category, setCategory] = useState(CATEGORIES[0]);
  const [issue, setIssue] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => subscribeSession(() => setToken(getAccessToken())), []);

  const refreshData = useCallback(async (authToken) => {
    if (!authToken) {
      setUser(null);
      setTickets([]);
      return;
    }
    try {
      const [me, list] = await Promise.all([
        apiRequest("/auth/me", { token: authToken }),
        apiRequest("/contact-tickets", { token: authToken }),
      ]);
      setUser(me);
      setTickets(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || "Gagal memuat data tiket.");
    }
  }, []);

  useEffect(() => {
    let active = true;

    const run = async () => {
      if (!token) {
        if (active) {
          setUser(null);
          setTickets([]);
        }
        return;
      }

      try {
        const [me, list] = await Promise.all([
          apiRequest("/auth/me", { token }),
          apiRequest("/contact-tickets", { token }),
        ]);
        if (!active) return;
        setUser(me);
        setTickets(Array.isArray(list) ? list : []);
      } catch (err) {
        if (!active) return;
        setError(err.message || "Gagal memuat data tiket.");
      }
    };

    void run();
    return () => {
      active = false;
    };
  }, [token]);

  const handleGenerateDraft = async () => {
    if (!issue.trim()) {
      setError("Isi ringkasan masalah dulu untuk membuat draf AI.");
      return;
    }
    setError("");
    setNotice("");
    setDrafting(true);
    try {
      const draft = await apiRequest("/contact-tickets/ai/draft", {
        method: "POST",
        token,
        body: { category, issue: issue.trim() },
      });
      setSubject(draft.subject || "");
      setMessage(draft.message || "");
      setNotice("Draf AI berhasil dibuat. Silakan sunting sebelum mengirim.");
    } catch (err) {
      setError(err.message || "Gagal membuat draf AI.");
    } finally {
      setDrafting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      if (editingId) {
        await apiRequest(`/contact-tickets/${editingId}`, {
          method: "PATCH",
          token,
          body: { category, subject, message },
        });
        setNotice("Tiket berhasil diperbarui.");
      } else {
        await apiRequest("/contact-tickets", {
          method: "POST",
          token,
          body: { category, subject, message },
        });
        setNotice("Tiket bantuan berhasil dikirim.");
      }
      setEditingId(null);
      setCategory(CATEGORIES[0]);
      setIssue("");
      setSubject("");
      setMessage("");
      await refreshData(token);
    } catch (err) {
      setError(err.message || "Gagal menyimpan tiket.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (ticket) => {
    setEditingId(ticket.id);
    setCategory(ticket.category);
    setSubject(ticket.subject);
    setMessage(ticket.message);
    setError("");
    setNotice("");
  };

  const handleDelete = async (id) => {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/contact-tickets/${id}`, { method: "DELETE", token });
      setNotice("Tiket berhasil dihapus.");
      await refreshData(token);
    } catch (err) {
      setError(err.message || "Gagal menghapus tiket.");
    }
  };

  const handleStatusChange = async (id, status) => {
    setError("");
    try {
      await apiRequest(`/contact-tickets/${id}/status`, {
        method: "PATCH",
        token,
        body: { status },
      });
      await refreshData(token);
    } catch (err) {
      setError(err.message || "Gagal mengubah status tiket.");
    }
  };

  if (!token) {
    return (
      <section className="bg-[#14181f] border border-[#202732] rounded-xl p-6" aria-labelledby="kontak-title">
        <span className="text-[#34e0a1] font-mono text-xs font-bold tracking-wider block mb-1">KOMUNIKASI TERBUKA</span>
        <h3 id="kontak-title" className="text-white text-lg font-bold mb-2">Tiket Bantuan Pengguna</h3>
        <p className="text-[#8a99ad] text-sm leading-relaxed m-0">
          Silakan login terlebih dahulu untuk mengirim tiket bantuan, menggunakan asisten draf AI, dan memantau status tiket Anda.
        </p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="bg-[#14181f] border border-[#202732] rounded-xl p-6" aria-labelledby="kontak-title">
        <span className="text-[#34e0a1] font-mono text-xs font-bold tracking-wider block mb-1">KOMUNIKASI TERBUKA</span>
        <h3 id="kontak-title" className="text-white text-lg font-bold mb-4">
          {editingId ? "Edit Tiket Bantuan" : "Kirim Tiket ke Tim"}
        </h3>

        {error && (
          <p className="bg-[#3b1a20] text-[#ff8a8a] p-3 rounded-lg text-xs mb-4 font-semibold" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="bg-[#1a3b2b] text-[#34e0a1] p-3 rounded-lg text-xs mb-4 font-semibold" role="status">
            {notice}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="ticket-category" className="block text-white text-xs font-semibold mb-1.5">
              Kategori
            </label>
            <select
              id="ticket-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#0d1015] border border-[#202732] focus:border-[#34e0a1] rounded-lg p-3 text-white text-sm outline-none"
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ticket-issue" className="block text-white text-xs font-semibold mb-1.5">
              Asisten Draf AI (Opsional)
            </label>
            <div className="flex gap-2">
              <input
                id="ticket-issue"
                type="text"
                placeholder="Ringkas masalahmu, misal: harga game tidak muncul..."
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                className="flex-1 bg-[#0d1015] border border-[#202732] focus:border-[#34e0a1] rounded-lg p-3 text-white text-sm outline-none"
              />
              <button
                type="button"
                onClick={handleGenerateDraft}
                disabled={drafting}
                className="bg-[#231934] border border-[#a78bfa]/40 text-[#c084fc] font-bold text-xs px-3.5 rounded-lg cursor-pointer hover:opacity-90 disabled:opacity-60 shrink-0"
              >
                {drafting ? "Menyusun..." : "Buat Draf AI"}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="ticket-subject" className="block text-white text-xs font-semibold mb-1.5">
              Subjek
            </label>
            <input
              id="ticket-subject"
              type="text"
              required
              maxLength={120}
              placeholder="Judul singkat kendala"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-[#0d1015] border border-[#202732] focus:border-[#34e0a1] rounded-lg p-3 text-white text-sm outline-none"
            />
          </div>

          <div>
            <label htmlFor="ticket-message" className="block text-white text-xs font-semibold mb-1.5">
              Pesan
            </label>
            <textarea
              id="ticket-message"
              rows={4}
              required
              maxLength={1000}
              placeholder="Tuliskan detail pertanyaan atau kendala..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full bg-[#0d1015] border border-[#202732] focus:border-[#34e0a1] rounded-lg p-3 text-white text-sm outline-none resize-none"
            />
          </div>

          <div className="flex gap-2 mt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-[#34e0a1] text-[#05261a] font-extrabold text-sm border-none rounded-lg p-3 cursor-pointer hover:opacity-90 disabled:opacity-60"
            >
              {loading ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "► Kirim Tiket"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setCategory(CATEGORIES[0]);
                  setSubject("");
                  setMessage("");
                }}
                className="bg-[#202732] text-white font-semibold text-xs px-4 rounded-lg border-none cursor-pointer"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="bg-[#14181f] border border-[#202732] rounded-xl p-6" aria-labelledby="daftar-tiket-title">
        <div className="flex justify-between items-center mb-4">
          <h3 id="daftar-tiket-title" className="text-white text-base font-bold m-0">
            {user?.role === "ADMIN" ? "Semua Tiket Masuk (Admin)" : "Tiket Saya"}
          </h3>
          <span className="bg-[#202732] text-[#8a99ad] text-xs px-2 py-0.5 rounded">
            {tickets.length} tiket
          </span>
        </div>

        {tickets.length === 0 ? (
          <p className="text-[#6b7c93] text-xs m-0">Belum ada tiket tersimpan.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {tickets.map((t) => (
              <div key={t.id} className="bg-[#0d1015] border border-[#202732] rounded-lg p-3.5">
                <div className="flex justify-between items-start gap-2 mb-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="bg-[#1d2530] text-[#d1d9e2] text-[10px] font-bold px-2 py-0.5 rounded">
                      {t.category}
                    </span>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${STATUS_STYLE[t.status] || "bg-[#202732] text-[#8a99ad]"}`}>
                      {t.status}
                    </span>
                  </div>

                  {user?.role === "ADMIN" && (
                    <select
                      aria-label={`Ubah status tiket ${t.subject}`}
                      value={t.status}
                      onChange={(e) => handleStatusChange(t.id, e.target.value)}
                      className="bg-[#14181f] border border-[#202732] text-white text-[11px] rounded px-2 py-1"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                    </select>
                  )}
                </div>

                <div className="text-white text-sm font-bold">{t.subject}</div>
                {user?.role === "ADMIN" && t.user?.email && (
                  <div className="text-[#6b7c93] text-[11px] mt-0.5">Oleh: {t.user.email}</div>
                )}
                <p className="text-[#8a99ad] text-xs leading-relaxed mt-1.5 mb-0">{t.message}</p>

                {t.status === "OPEN" && t.userId === user?.id && (
                  <div className="flex gap-3 mt-3 pt-2 border-t border-[#202732]">
                    <button
                      type="button"
                      onClick={() => handleEdit(t)}
                      className="bg-transparent border-none p-0 text-[#38bdf8] text-xs font-semibold cursor-pointer hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t.id)}
                      className="bg-transparent border-none p-0 text-[#f43f5e] text-xs font-semibold cursor-pointer hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}