import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { ArrayMaxSize, IsArray, IsIn, IsString, MaxLength, MinLength } from "class-validator";

export const RENTANG = {
  semua: { minPrice: null, maxPrice: null },
  murah: { minPrice: null, maxPrice: 100_000 },
  sedang: { minPrice: 100_000, maxPrice: 300_000 },
  mahal: { minPrice: 300_000, maxPrice: 600_000 },
  premium: { minPrice: 600_000, maxPrice: null },
} as const;

/** ID toko CheapShark, sama dengan toko yang tampil di filter Cari Game. */
export const TOKO: Record<string, string> = {
  Steam: "1",
  GreenManGaming: "3",
  GOG: "7",
  "Humble Store": "11",
  Fanatical: "15",
  "Epic Games Store": "25",
};

export class SearchFiltersRequestDto {
  @ApiProperty({ example: "Hades di Steam di bawah 100 ribu", minLength: 3, maxLength: 200 })
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  query!: string;
}

/** Format keluaran Groq. */
export class SearchFiltersOutputDto {
  @IsString()
  @MaxLength(100)
  title!: string;

  @IsIn(Object.keys(RENTANG))
  priceRange!: keyof typeof RENTANG;

  @IsArray()
  @ArrayMaxSize(6)
  @IsIn(Object.keys(TOKO), { each: true })
  stores!: string[];
}
