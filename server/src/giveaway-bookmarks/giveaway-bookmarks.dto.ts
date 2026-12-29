import { ApiProperty } from "@nestjs/swagger";
import { IsIn, IsInt, Max, Min } from "class-validator";

export const BOOKMARK_STATUSES = ["SAVED", "CLAIMED", "SKIPPED"] as const;
export type BookmarkStatus = (typeof BOOKMARK_STATUSES)[number];

export class CreateGiveawayBookmarkDto {
  @ApiProperty({ example: 609, description: "ID giveaway aktif dari GET /giveaways." })
  @IsInt({ message: "giveawayId harus berupa bilangan bulat." })
  @Min(1)
  @Max(2147483647)
  giveawayId!: number;
}

export class UpdateGiveawayBookmarkDto {
  @ApiProperty({ enum: BOOKMARK_STATUSES })
  @IsIn(BOOKMARK_STATUSES, { message: "status harus SAVED, CLAIMED, atau SKIPPED." })
  status!: BookmarkStatus;
}

export class GiveawayBookmarkResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: 609 })
  giveawayId!: number;

  @ApiProperty({ example: "Game Demo (Steam) Giveaway" })
  title!: string;

  @ApiProperty({ example: "Game" })
  type!: string;

  @ApiProperty({ example: "PC, Steam" })
  platforms!: string;

  @ApiProperty({ type: Number, nullable: true, example: 14.99 })
  worthUsd!: number | null;

  @ApiProperty({ type: String, format: "uri", nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ type: String, format: "uri" })
  giveawayUrl!: string;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  endDate!: Date | null;

  @ApiProperty({ enum: BOOKMARK_STATUSES })
  status!: BookmarkStatus;

  @ApiProperty({ type: String, format: "date-time" })
  createdAt!: Date;

  @ApiProperty({ type: String, format: "date-time" })
  updatedAt!: Date;
}
