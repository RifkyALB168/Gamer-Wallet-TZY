import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsString, Matches, MaxLength, MinLength, ValidateIf } from "class-validator";

export class CreateWishlistItemDto {
  @ApiProperty({ pattern: "^[1-9]\\d{0,15}$", example: "150036" })
  @IsString()
  @Matches(/^[1-9]\d{0,15}$/, { message: "gameId harus berupa ID game CheapShark." })
  gameId!: string;

  @ApiPropertyOptional({ maxLength: 500, example: "Tunggu diskon" })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => typeof value === "string" ? value.trim() : value)
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class UpdateWishlistItemDto {
  @ApiProperty({ maxLength: 500, description: "Gunakan string kosong untuk menghapus catatan." })
  @Transform(({ value }) => typeof value === "string" ? value.trim() : value)
  @IsString()
  @MaxLength(500)
  note!: string;
}

class WishlistGameResponse {
  @ApiProperty({ example: "150036" })
  gameId!: string;

  @ApiProperty({ example: "Game Demo" })
  title!: string;

  @ApiProperty({ example: 14.99 })
  priceUsd!: number;
}

export class WishlistItemResponse extends WishlistGameResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ type: String, format: "uri", nullable: true })
  coverUrl!: string | null;

  @ApiProperty({ maxLength: 500 })
  note!: string;

  @ApiProperty({ type: String, format: "date-time" })
  createdAt!: Date;

  @ApiProperty({ type: String, format: "date-time" })
  updatedAt!: Date;
}

export class WishlistPriorityResponse extends WishlistGameResponse {
  @ApiProperty({ maxLength: 280 })
  reason!: string;
}

export class WishlistPriorityDto {
  @Matches(/^[1-9]\d{0,15}$/)
  gameId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(280)
  reason!: string;
}
