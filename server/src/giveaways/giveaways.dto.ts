import { ApiProperty } from "@nestjs/swagger";

export class GiveawayResponse {
  @ApiProperty({ example: 609, description: "ID giveaway di GamerPower." })
  id!: number;

  @ApiProperty({ example: "Game Demo (Steam) Giveaway" })
  title!: string;

  @ApiProperty({ example: "Game" })
  type!: string;

  @ApiProperty({ example: "PC, Steam" })
  platforms!: string;

  @ApiProperty({ type: Number, nullable: true, example: 14.99 })
  worthUsd!: number | null;

  @ApiProperty()
  description!: string;

  @ApiProperty({ type: String, format: "uri", nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ type: String, format: "uri" })
  giveawayUrl!: string;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  endDate!: Date | null;
}
