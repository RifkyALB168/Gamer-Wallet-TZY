import { BadGatewayException } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { SearchFiltersRequestDto } from "./search-filters-ai.dto";
import { SearchFiltersAiService } from "./search-filters-ai.service";

function buat(generate: jest.Mock) {
  return new SearchFiltersAiService({ generate } as never);
}

describe("SearchFiltersAiService", () => {
  it("mengubah keluaran AI menjadi filter preset", async () => {
    const generate = jest.fn().mockResolvedValue({
      title: " Hades ", priceRange: "murah", stores: ["Steam", "Steam"],
    });

    await expect(buat(generate).suggest("user-1", "Hades di Steam murah")).resolves.toEqual({
      title: "Hades", minPrice: null, maxPrice: 100_000, storeIds: ["1"],
    });
    expect(generate.mock.calls[0][0].data).toEqual({ query: "Hades di Steam murah" });
  });

  it("meneruskan error saat provider gagal", async () => {
    const generate = jest.fn().mockRejectedValue(new BadGatewayException());

    await expect(buat(generate).suggest("user-1", "game murah")).rejects.toThrow(BadGatewayException);
  });

  it.each([undefined, 123, "  a ", "a".repeat(201)])("menolak query tidak valid: %p", async (query) => {
    const errors = await validate(plainToInstance(SearchFiltersRequestDto, { query }));

    expect(errors).not.toHaveLength(0);
  });
});
