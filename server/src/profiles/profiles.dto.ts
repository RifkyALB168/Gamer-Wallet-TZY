import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  ArrayMaxSize, ArrayUnique, IsArray, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min,
  MinLength, ValidateIf,
} from "class-validator";

/** Platform yang dikenal GamerPower. Dipakai untuk filter giveaway dan ringkasan Home. */
export const PROFILE_PLATFORMS = [
  "pc", "steam", "epic-games-store", "gog", "ubisoft", "origin", "battlenet", "itchio",
] as const;
export type ProfilePlatform = (typeof PROFILE_PLATFORMS)[number];

export const MIN_PRICE_IDR = 1_000;
export const MAX_PRICE_IDR = 50_000_000;

// Rapikan spasi; karakter kontrol ditolak oleh @Matches di bawah.
const tidyText = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ") : value;

const tidyPlatforms = ({ value }: { value: unknown }) =>
  Array.isArray(value) ? value.map((item) => (typeof item === "string" ? item.trim().toLowerCase() : item)) : value;

const NO_CONTROL_CHARS = /^[^\p{Cc}\p{Cf}<>]*$/u;

export class CreateProfileDto {
  @ApiProperty({ example: "Raken", minLength: 2, maxLength: 40 })
  @Transform(tidyText)
  @IsString()
  @MinLength(2, { message: "Nama tampilan minimal 2 karakter." })
  @MaxLength(40, { message: "Nama tampilan maksimal 40 karakter." })
  @Matches(NO_CONTROL_CHARS, { message: "Nama tampilan berisi karakter yang tidak diizinkan." })
  displayName!: string;

  @ApiPropertyOptional({ type: [String], enum: PROFILE_PLATFORMS, example: ["steam", "gog"] })
  @IsOptional()
  @Transform(tidyPlatforms)
  @IsArray()
  @ArrayMaxSize(PROFILE_PLATFORMS.length)
  @ArrayUnique({ message: "Platform tidak boleh duplikat." })
  @IsIn(PROFILE_PLATFORMS, { each: true, message: "Platform tidak dikenal." })
  preferredPlatforms?: ProfilePlatform[];

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: MIN_PRICE_IDR,
    maximum: MAX_PRICE_IDR,
    example: 250_000,
  })
  @IsOptional()
  @IsInt({ message: "Batas harga harus bilangan bulat rupiah." })
  @Min(MIN_PRICE_IDR)
  @Max(MAX_PRICE_IDR)
  maxPriceIdr?: number | null;
}

/** Semua field opsional. `maxPriceIdr: null` menghapus batas harga; field lain tidak boleh null. */
export class UpdateProfileDto {
  @ApiPropertyOptional({ example: "Raken Pro", minLength: 2, maxLength: 40 })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(tidyText)
  @IsString()
  @MinLength(2, { message: "Nama tampilan minimal 2 karakter." })
  @MaxLength(40, { message: "Nama tampilan maksimal 40 karakter." })
  @Matches(NO_CONTROL_CHARS, { message: "Nama tampilan berisi karakter yang tidak diizinkan." })
  displayName?: string;

  @ApiPropertyOptional({ type: [String], enum: PROFILE_PLATFORMS, example: ["steam"] })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(tidyPlatforms)
  @IsArray()
  @ArrayMaxSize(PROFILE_PLATFORMS.length)
  @ArrayUnique({ message: "Platform tidak boleh duplikat." })
  @IsIn(PROFILE_PLATFORMS, { each: true, message: "Platform tidak dikenal." })
  preferredPlatforms?: ProfilePlatform[];

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: MIN_PRICE_IDR,
    maximum: MAX_PRICE_IDR,
    example: null,
  })
  @IsOptional()
  @IsInt({ message: "Batas harga harus bilangan bulat rupiah." })
  @Min(MIN_PRICE_IDR)
  @Max(MAX_PRICE_IDR)
  maxPriceIdr?: number | null;
}

export class ProfileResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: "Raken" })
  displayName!: string;

  @ApiProperty({ type: [String], enum: PROFILE_PLATFORMS, example: ["steam", "gog"] })
  preferredPlatforms!: string[];

  @ApiPropertyOptional({ type: Number, nullable: true, example: 250_000 })
  maxPriceIdr!: number | null;

  @ApiProperty({ type: String, format: "date-time" })
  createdAt!: Date;

  @ApiProperty({ type: String, format: "date-time" })
  updatedAt!: Date;
}
