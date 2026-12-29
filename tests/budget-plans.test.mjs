import assert from "node:assert/strict";
import test from "node:test";
import {
  createBudgetPlan,
  deleteBudgetPlan,
  explainBudgetPlan,
  getBudgetPlan,
  listBudgetPlans,
  updateBudgetPlan,
  PESAN_BELUM_MASUK,
  PESAN_WISHLIST_KOSONG,
} from "../src/services/budgetPlans.js";
import { SESSION_TOKEN_KEY, getSessionToken, hasSession } from "../src/services/authSession.js";
import { hitungEstimasi, hitungTotalIdr, totalHargaGameTerpilih } from "../src/utils/tabungan.js";

const PLAN_ID = "3ec9a4f0-1234-4abc-8def-0123456789ab";
const PLAN_BARU_ID = "11111111-2222-4333-8444-555555555555";
const TOKEN = "header.payload.signature";

function storageDari(isi) {
  return {
    getItem(kunci) {
      return Object.prototype.hasOwnProperty.call(isi, kunci) ? isi[kunci] : null;
    },
    setItem(kunci, nilai) {
      isi[kunci] = String(nilai);
    },
  };
}

function storageTokenMentah() {
  return storageDari({ [SESSION_TOKEN_KEY]: TOKEN });
}

function responsJson(body, { status = 200 } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return body === null ? "" : JSON.stringify(body);
    },
    async json() {
      return body;
    },
  };
}

function fetchRekam(handler) {
  const panggilan = [];
  const fetchImpl = async (url, opsi = {}) => {
    const rekaman = { url: String(url), opsi };
    panggilan.push(rekaman);
    return handler(rekaman, panggilan.length);
  };
  fetchImpl.panggilan = panggilan;
  return fetchImpl;
}

test("estimasi: ceil 100000/30000 = 4, total 0 memberi 0", () => {
  assert.equal(hitungEstimasi(100000, 30000), 4);
  assert.equal(hitungEstimasi(0, 30000), 0);
  assert.equal(hitungTotalIdr([10, 5], 16000), 240000);
  assert.equal(
    totalHargaGameTerpilih(
      [
        { dipilih: true, hargaUsd: 1.005 },
        { dipilih: true, hargaUsd: 1.005 },
        { dipilih: false, hargaUsd: 99 },
      ],
      1000,
    ),
    2010,
  );
});

test("nominal invalid 0, -5, 10.5, NaN ditolak sebelum fetch", async () => {
  for (const monthlyIdr of [0, -5, 10.5, Number.NaN]) {
    const fetchImpl = fetchRekam(() => {
      throw new Error("fetch tidak boleh dipanggil");
    });

    await assert.rejects(
      () =>
        createBudgetPlan(
          { monthlyIdr, wishlistCount: 1 },
          { fetchImpl, storage: storageTokenMentah() },
        ),
      /bilangan bulat positif/,
    );
    assert.equal(fetchImpl.panggilan.length, 0, `monthlyIdr=${monthlyIdr}`);
  }
});

test("nama lebih dari 80 karakter ditolak sebelum fetch", async () => {
  const fetchImpl = fetchRekam(() => responsJson({}));

  await assert.rejects(
    () =>
      createBudgetPlan(
        { monthlyIdr: 100000, name: "x".repeat(81), wishlistCount: 1 },
        { fetchImpl, storage: storageTokenMentah() },
      ),
    /80 karakter/,
  );
  assert.equal(fetchImpl.panggilan.length, 0);
});

test("wishlist kosong memblokir simpan tanpa fetch", async () => {
  const fetchImpl = fetchRekam(() => responsJson({}));

  await assert.rejects(
    () =>
      createBudgetPlan(
        { monthlyIdr: 100000, wishlistCount: 0 },
        { fetchImpl, storage: storageTokenMentah() },
      ),
    (error) => error.message === PESAN_WISHLIST_KOSONG,
  );
  assert.equal(fetchImpl.panggilan.length, 0);
});

test("tanpa token sesi: simpan ditolak dengan pesan masuk, nol fetch", async () => {
  const fetchImpl = fetchRekam(() => responsJson({}));

  for (const storage of [storageDari({}), storageDari({ [SESSION_TOKEN_KEY]: "  " }), null]) {
    await assert.rejects(
      () =>
        createBudgetPlan(
          { monthlyIdr: 100000, wishlistCount: 1 },
          { fetchImpl, storage },
        ),
      (error) => error.message === PESAN_BELUM_MASUK && error.status === 401,
    );
  }
  assert.equal(fetchImpl.panggilan.length, 0);
});

test("authSession membaca JWT mentah dan JSON {token}/{accessToken}", () => {
  assert.equal(getSessionToken(storageTokenMentah()), TOKEN);
  assert.equal(
    getSessionToken(storageDari({ [SESSION_TOKEN_KEY]: JSON.stringify({ token: "tok-a" }) })),
    "tok-a",
  );
  assert.equal(
    getSessionToken(
      storageDari({ [SESSION_TOKEN_KEY]: JSON.stringify({ accessToken: "tok-b" }) }),
    ),
    "tok-b",
  );
  assert.equal(getSessionToken(storageDari({ [SESSION_TOKEN_KEY]: "{rusak" })), null);
  assert.equal(getSessionToken(storageDari({ [SESSION_TOKEN_KEY]: "{\"token\":123}" })), null);
  assert.equal(getSessionToken(null), null);
  assert.equal(hasSession(storageTokenMentah()), true);
  assert.equal(hasSession(storageDari({})), false);
  assert.equal(SESSION_TOKEN_KEY, "gw:session:token");
});

test("create mengirim Bearer dan body bersih, mengembalikan angka server apa adanya", async () => {
  const planServer = {
    id: PLAN_BARU_ID,
    name: "Rencana liburan",
    monthlyIdr: 100000,
    totalIdr: 300000,
    months: 3,
    rateUsdIdr: 17500,
    rateDate: "2026-12-29",
  };
  const fetchImpl = fetchRekam(() => responsJson(planServer, { status: 201 }));

  const hasil = await createBudgetPlan(
    { monthlyIdr: 100000, name: "  Rencana liburan  ", wishlistCount: 2 },
    { fetchImpl, storage: storageTokenMentah() },
  );

  assert.deepEqual(hasil, planServer);
  assert.equal(hasil.months, 3);
  assert.equal(fetchImpl.panggilan.length, 1);

  const [panggilan] = fetchImpl.panggilan;
  assert.equal(panggilan.url, "/api/budget-plans");
  assert.equal(panggilan.opsi.method, "POST");
  assert.equal(panggilan.opsi.headers.Authorization, `Bearer ${TOKEN}`);
  assert.deepEqual(JSON.parse(panggilan.opsi.body), {
    monthlyIdr: 100000,
    name: "Rencana liburan",
  });
});

test("list, get, update, delete memakai path dan method yang benar", async () => {
  const daftarServer = [
    { id: PLAN_ID, name: "Baru", monthlyIdr: 150000, totalIdr: 300000, months: 2 },
    { id: PLAN_BARU_ID, name: "Lama", monthlyIdr: 100000, totalIdr: 300000, months: 3 },
  ];
  const fetchImpl = fetchRekam((panggilan, urutan) => {
    if (urutan === 1) return responsJson(daftarServer);
    if (urutan === 2) return responsJson(daftarServer[1]);
    if (urutan === 3) {
      return responsJson({ ...daftarServer[1], monthlyIdr: 150000, months: 2 });
    }
    return responsJson(null, { status: 204 });
  });
  const opsi = { fetchImpl, storage: storageTokenMentah() };

  assert.deepEqual(await listBudgetPlans(opsi), daftarServer);
  assert.deepEqual(await getBudgetPlan(PLAN_BARU_ID, opsi), daftarServer[1]);
  assert.deepEqual(await updateBudgetPlan(PLAN_BARU_ID, { monthlyIdr: 150000 }, opsi), {
    ...daftarServer[1],
    monthlyIdr: 150000,
    months: 2,
  });
  assert.equal(await deleteBudgetPlan(PLAN_BARU_ID, opsi), true);

  assert.deepEqual(
    fetchImpl.panggilan.map((p) => `${p.opsi.method} ${p.url}`),
    [
      "GET /api/budget-plans",
      `GET /api/budget-plans/${PLAN_BARU_ID}`,
      `PATCH /api/budget-plans/${PLAN_BARU_ID}`,
      `DELETE /api/budget-plans/${PLAN_BARU_ID}`,
    ],
  );
  assert.deepEqual(JSON.parse(fetchImpl.panggilan[2].opsi.body), { monthlyIdr: 150000 });
});

test("update dengan nominal invalid ditolak sebelum fetch", async () => {
  const fetchImpl = fetchRekam(() => responsJson({}));

  await assert.rejects(
    () =>
      updateBudgetPlan(PLAN_ID, { monthlyIdr: 0 }, { fetchImpl, storage: storageTokenMentah() }),
    /bilangan bulat positif/,
  );
  assert.equal(fetchImpl.panggilan.length, 0);
});

test("404 lintas akun diteruskan apa adanya dengan status", async () => {
  const fetchImpl = fetchRekam(() =>
    responsJson({ message: "Rencana anggaran tidak ditemukan." }, { status: 404 }),
  );

  await assert.rejects(
    () => getBudgetPlan(PLAN_ID, { fetchImpl, storage: storageTokenMentah() }),
    (error) => error.message === "Rencana anggaran tidak ditemukan." && error.status === 404,
  );
  assert.equal(fetchImpl.panggilan.length, 1);
});

test("explain memetakan respons dan meneruskan 502 tanpa teks", async () => {
  const penjelasanServer = {
    explanation: "Sisihkan Rp 100.000 tiap bulan, target tercapai dalam 3 bulan.",
    totalIdr: 300000,
    monthlyIdr: 100000,
    months: 3,
    rateUsdIdr: 16000,
    rateDate: "2026-12-29",
  };
  const fetchOk = fetchRekam(() => responsJson(penjelasanServer));

  const hasil = await explainBudgetPlan(PLAN_ID, {
    fetchImpl: fetchOk,
    storage: storageTokenMentah(),
  });

  assert.deepEqual(hasil, penjelasanServer);
  assert.equal(fetchOk.panggilan[0].url, "/api/budget-plans/ai/explain");
  assert.equal(fetchOk.panggilan[0].opsi.method, "POST");
  assert.deepEqual(JSON.parse(fetchOk.panggilan[0].opsi.body), { planId: PLAN_ID });

  const fetch502 = fetchRekam(() =>
    responsJson({ message: "Layanan AI tidak mengirim penjelasan, coba lagi." }, { status: 502 }),
  );

  await assert.rejects(
    () => explainBudgetPlan(PLAN_ID, { fetchImpl: fetch502, storage: storageTokenMentah() }),
    (error) =>
      error.message === "Layanan AI tidak mengirim penjelasan, coba lagi." &&
      error.status === 502 &&
      !("explanation" in error),
  );
});

test("alir create lalu list lalu explain memakai token yang sama dan mapping server", async () => {
  const dibuat = {
    id: PLAN_ID,
    name: "Alir",
    monthlyIdr: 100000,
    totalIdr: 300000,
    months: 3,
    rateUsdIdr: 16000,
    rateDate: "2026-12-29",
  };
  const penjelasan = {
    explanation: "Paragraf penjelasan dari server.",
    totalIdr: 300000,
    monthlyIdr: 100000,
    months: 3,
    rateUsdIdr: 16000,
    rateDate: "2026-12-29",
  };
  const fetchImpl = fetchRekam((panggilan, urutan) => {
    if (urutan === 1) return responsJson(dibuat, { status: 201 });
    if (urutan === 2) return responsJson([dibuat]);
    return responsJson(penjelasan);
  });
  const opsi = { fetchImpl, storage: storageTokenMentah() };

  const hasilBuat = await createBudgetPlan({ monthlyIdr: 100000, wishlistCount: 2 }, opsi);
  assert.equal(hasilBuat.id, PLAN_ID);

  const daftar = await listBudgetPlans(opsi);
  assert.equal(daftar[0].id, hasilBuat.id);
  assert.equal(daftar[0].months, hasilBuat.months);

  const hasilJelas = await explainBudgetPlan(daftar[0].id, opsi);
  assert.equal(hasilJelas.explanation, penjelasan.explanation);
  assert.equal(hasilJelas.totalIdr, hasilBuat.totalIdr);
  assert.equal(hasilJelas.months, hasilBuat.months);
  assert.equal(hasilJelas.rateDate, hasilBuat.rateDate);

  assert.deepEqual(
    fetchImpl.panggilan.map((p) => `${p.opsi.method} ${p.url}`),
    [
      "POST /api/budget-plans",
      "GET /api/budget-plans",
      "POST /api/budget-plans/ai/explain",
    ],
  );
  assert.ok(fetchImpl.panggilan.every((p) => p.opsi.headers.Authorization === `Bearer ${TOKEN}`));
});
