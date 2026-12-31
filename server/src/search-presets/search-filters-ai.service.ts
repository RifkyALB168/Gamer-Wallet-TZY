import { Injectable } from "@nestjs/common";
import { LlmService } from "../llm/llm.service";
import { RENTANG, SearchFiltersOutputDto, TOKO } from "./search-filters-ai.dto";

@Injectable()
export class SearchFiltersAiService {
  constructor(private readonly llm: LlmService) {}

  async suggest(userId: string, query: string) {
    const { title, priceRange, stores } = await this.llm.generate({
      userId,
      name: "search_filters",
      instructions:
        "Ubah kalimat pencarian game menjadi filter. title hanya berisi judul game yang disebut, kosongkan jika tidak ada (genre bukan judul). priceRange dalam rupiah: semua, murah (di bawah 100 ribu), sedang (100-300 ribu), mahal (300-600 ribu), premium (di atas 600 ribu). stores hanya toko yang disebut, kosongkan jika tidak ada.",
      data: { query },
      schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          priceRange: { type: "string", enum: Object.keys(RENTANG) },
          stores: { type: "array", items: { type: "string", enum: Object.keys(TOKO) } },
        },
        required: ["title", "priceRange", "stores"],
        additionalProperties: false,
      },
      output: SearchFiltersOutputDto,
    });

    // Bentuknya sama dengan preset, supaya frontend bisa memakai fungsi terapkan yang sama.
    return {
      title: title.trim() || null,
      ...RENTANG[priceRange],
      storeIds: [...new Set(stores.map((nama) => TOKO[nama]))],
    };
  }
}
