import { BadGatewayException, Injectable, NotFoundException } from "@nestjs/common";
import { LlmService } from "../llm/llm.service";
import { PrismaService } from "../prisma/prisma.service";
import { BudgetPlanExplanationDto } from "./budget-plans.dto";
import { hitungEstimasi, hitungTotalIdr } from "./estimasi";

const ALAMAT_KURS = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR";
const BATAS_TUNGGU_KURS_MS = 5000;
const UMUR_CACHE_KURS_MS = 60 * 60 * 1000;
const BATAS_PENJELASAN = 600;

type Kurs = {
  rateUsdIdr: number;
  rateDate: string;
};

// Cache kurs disimpan di level modul, bukan di properti service. Kalau nanti
// Nest membuat instance service lebih dari satu, kurs yang sudah diambil tetap
// bisa dipakai bersama dan kita tidak boros request ke Frankfurter.
let cacheKurs: { kurs: Kurs; diambilPada: number } | null = null;

@Injectable()
export class BudgetPlansService {
  constructor(
    private readonly prisma: PrismaService,
    // Kontrak LlmService yang dipakai: generate() dengan skema keluaran, sama seperti modul wishlist.
    private readonly llm: LlmService,
  ) {}

  async simpan(userId: string, monthlyIdr: number, name?: string) {
    const snapshot = await this.buatSnapshot(userId);

    return this.prisma.budgetPlan.create({
      data: {
        userId,
        name: name?.trim() || null,
        monthlyIdr,
        totalIdr: snapshot.totalIdr,
        months: hitungEstimasi(snapshot.totalIdr, monthlyIdr),
        rateUsdIdr: snapshot.rateUsdIdr,
        rateDate: new Date(snapshot.rateDate),
      },
    });
  }

  daftar(userId: string) {
    // Urut dari yang paling baru dibuat, karena biasanya user ingin melihat
    // rencana yang sedang dipakainya lebih dulu.
    return this.prisma.budgetPlan.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  async detail(userId: string, id: string) {
    return this.cariMilik(userId, id);
  }

  async ubah(userId: string, id: string, monthlyIdr?: number, name?: string) {
    const lama = await this.cariMilik(userId, id);
    const snapshot = await this.buatSnapshot(userId);
    const bulananBaru = monthlyIdr ?? lama.monthlyIdr;

    // Snapshot dihitung ulang setiap update supaya total dan kurs yang
    // tersimpan ikut kondisi wishlist saat ini, bukan angka lama yang mungkin
    // sudah tidak relevan.
    return this.prisma.budgetPlan.update({
      where: { id },
      data: {
        name: name === undefined ? lama.name : name.trim() || null,
        monthlyIdr: bulananBaru,
        totalIdr: snapshot.totalIdr,
        months: hitungEstimasi(snapshot.totalIdr, bulananBaru),
        rateUsdIdr: snapshot.rateUsdIdr,
        rateDate: new Date(snapshot.rateDate),
      },
    });
  }

  async hapus(userId: string, id: string) {
    // deleteMany dipakai supaya userId ikut jadi syarat di query. Kalau
    // pakai delete biasa yang hanya menerima id, plan milik user lain bisa
    // ikut terhapus.
    const hasil = await this.prisma.budgetPlan.deleteMany({
      where: { id, userId },
    });

    if (hasil.count === 0) {
      throw new NotFoundException("Rencana anggaran tidak ditemukan.");
    }
  }

  async jelaskan(userId: string, planId: string) {
    const plan = await this.cariMilik(userId, planId);
    const hasil = await this.llm.generate({
      userId,
      name: "budget_plan_explanation",
      instructions: INSTRUKSI_PENJELASAN,
      data: {
        totalIdr: plan.totalIdr,
        rateUsdIdr: Number(plan.rateUsdIdr),
        monthlyIdr: plan.monthlyIdr,
        months: plan.months,
        rateDate: plan.rateDate,
      },
      schema: {
        type: "object",
        properties: {
          explanation: { type: "string", maxLength: BATAS_PENJELASAN },
        },
        required: ["explanation"],
        additionalProperties: false,
      },
      output: BudgetPlanExplanationDto,
    });
    const explanation = bersihkanPenjelasan(hasil.explanation);

    if (!explanation) {
      throw new BadGatewayException("Layanan AI tidak mengirim penjelasan, coba lagi.");
    }

    // Angka yang dikirim balik diambil dari database, bukan hasil parsing teks
    // LLM, supaya tidak ada angka karangan yang tampil di aplikasi.
    return {
      explanation,
      totalIdr: plan.totalIdr,
      monthlyIdr: plan.monthlyIdr,
      months: plan.months,
      rateUsdIdr: plan.rateUsdIdr,
      rateDate: plan.rateDate,
    };
  }

  private async cariMilik(userId: string, id: string) {
    const plan = await this.prisma.budgetPlan.findFirst({
      where: { id, userId },
    });

    if (!plan) {
      throw new NotFoundException("Rencana anggaran tidak ditemukan.");
    }

    return plan;
  }

  private async buatSnapshot(userId: string) {
    // Kurs diambil sekali saja per request, lalu dipakai untuk menghitung
    // total. Dengan begitu tidak ada risiko dua item memakai kurs berbeda.
    const kurs = await this.kursSekarang();
    const item = await this.prisma.wishlistItem.findMany({
      where: { userId },
      select: { priceUsd: true },
    });

    const hargaUsd = item.map((baris) => Number(baris.priceUsd));
    const totalIdr = hitungTotalIdr(hargaUsd, kurs.rateUsdIdr);

    return { totalIdr, rateUsdIdr: kurs.rateUsdIdr, rateDate: kurs.rateDate };
  }

  private async kursSekarang(): Promise<Kurs> {
    const sekarang = Date.now();

    if (cacheKurs && sekarang - cacheKurs.diambilPada < UMUR_CACHE_KURS_MS) {
      return cacheKurs.kurs;
    }

    try {
      const respons = await fetch(ALAMAT_KURS, {
        signal: AbortSignal.timeout(BATAS_TUNGGU_KURS_MS),
      });

      if (!respons.ok) {
        throw new Error(`Frankfurter membalas ${respons.status}`);
      }

      const data = (await respons.json()) as { date?: string; rates?: Record<string, number> };
      const rate = Number(data.rates?.IDR);

      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error("Respons kurs tidak memuat nilai IDR.");
      }

      const kurs: Kurs = {
        rateUsdIdr: rate,
        rateDate: data.date ?? new Date().toISOString().slice(0, 10),
      };

      cacheKurs = { kurs, diambilPada: sekarang };

      return kurs;
    } catch {
      // Provider sedang gagal. Kurs lama yang sudah lewat satu jam masih lebih
      // masuk akal daripada error, jadi cache lama tetap dipakai.
      if (cacheKurs) {
        return cacheKurs.kurs;
      }

      throw new BadGatewayException("Kurs USD ke IDR sedang tidak bisa diambil.");
    }
  }
}

// Instruksi sengaja hanya memuat aturan tetap. Angka yang sudah dihitung
// server dikirim lewat `data`, bukan dirangkai ke teks prompt.
const INSTRUKSI_PENJELASAN = [
  "Kamu membantu mahasiswa menyusun rencana membeli game dari wishlist.",
  "Semua angka pada data sudah dihitung server, jangan mengubah atau mengarang angka lain.",
  "Tulis satu paragraf saran singkat dalam bahasa Indonesia, maksimal 600 karakter.",
].join(" ");

// Teks dari LLM masih bisa membawa karakter kontrol atau spasi berlebih.
// Dibersihkan dulu sebelum disimpan/dikirim supaya tidak merusak tampilan.
function bersihkanPenjelasan(teks: string | null | undefined): string {
  return (teks ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, BATAS_PENJELASAN);
}
