import { useState } from "react";

export function PresetPanel({
  presets, status, error, actionError, busy,
  onRetry, onSave, onApply, onRename, onRemove,
}) {
  const [nama, setNama] = useState("");
  const [editId, setEditId] = useState(null);
  const [editNama, setEditNama] = useState("");

  const simpan = async (e) => {
    e.preventDefault();
    if (!nama.trim()) return;
    if (await onSave(nama.trim())) setNama("");
  };

  const simpanNama = async (id) => {
    if (!editNama.trim()) return;
    if (await onRename(id, editNama.trim())) setEditId(null);
  };

  const hapus = (preset) => {
    if (window.confirm(`Hapus preset "${preset.name}"?`)) onRemove(preset.id);
  };

  return (
    <section aria-label="Preset pencarian" className="border-t border-stone-800 pt-5">
      <h2 className="mb-3 font-mono text-xs uppercase tracking-wide text-stone-400">
        Preset pencarian saya
      </h2>

      <form onSubmit={simpan} className="flex flex-wrap gap-2">
        <label htmlFor="nama-preset" className="sr-only">Nama preset</label>
        <input
          id="nama-preset"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          maxLength={50}
          placeholder="Nama preset, misal: Murah di Steam"
          className="min-w-0 flex-1 rounded-xl border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-gray-100 placeholder:text-stone-500 focus:border-emerald-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !nama.trim()}
          className="rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-stone-950 hover:bg-emerald-300 disabled:opacity-50"
        >
          Simpan filter saat ini
        </button>
      </form>

      {actionError && (
        <p role="alert" className="mt-2 text-sm text-red-300">{actionError}</p>
      )}

      <div aria-live="polite" className="mt-3">
        {status === "loading" && <p className="text-sm text-stone-400">Memuat preset...</p>}

        {status === "error" && (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-300">
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg bg-stone-800 px-3 py-1 text-gray-100 hover:bg-stone-700"
            >
              Coba lagi
            </button>
          </div>
        )}

        {status === "ready" && presets.length === 0 && (
          <p className="text-sm text-stone-500">Belum ada preset. Atur filter lalu simpan.</p>
        )}

        {status === "ready" && presets.length > 0 && (
          <ul className="space-y-2">
            {presets.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center gap-2 rounded-xl bg-stone-950 px-3 py-2"
              >
                {editId === p.id ? (
                  <>
                    <label htmlFor={`edit-${p.id}`} className="sr-only">Nama baru</label>
                    <input
                      id={`edit-${p.id}`}
                      value={editNama}
                      onChange={(e) => setEditNama(e.target.value)}
                      maxLength={50}
                      className="min-w-0 flex-1 rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-sm text-gray-100 focus:border-emerald-400 focus:outline-none"
                    />
                    <button type="button" disabled={busy} onClick={() => simpanNama(p.id)}
                      className="rounded-lg bg-emerald-400 px-3 py-1 text-xs font-semibold text-stone-950">
                      Simpan
                    </button>
                    <button type="button" onClick={() => setEditId(null)}
                      className="rounded-lg bg-stone-800 px-3 py-1 text-xs text-gray-100">
                      Batal
                    </button>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                    <button type="button" onClick={() => onApply(p)}
                      className="rounded-lg bg-indigo-500 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-400">
                      Terapkan
                    </button>
                    <button type="button" onClick={() => { setEditId(p.id); setEditNama(p.name); }}
                      className="rounded-lg bg-stone-800 px-3 py-1 text-xs text-gray-100 hover:bg-stone-700">
                      Ubah nama
                    </button>
                    <button type="button" disabled={busy} onClick={() => hapus(p)}
                      className="rounded-lg bg-red-500/20 px-3 py-1 text-xs text-red-200 hover:bg-red-500/30">
                      Hapus
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default PresetPanel;