import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsString, MaxLength, Min, MinLength, ValidateIf } from "class-validator";

/** DTO validasi keluaran JSON strict dari Groq untuk ringkasan Home. */
export class HomeSummaryLlmDto {
  @IsString()
  @MinLength(5)
  @MaxLength(120)
  headline!: string;

  @IsString()
  @MinLength(15)
  @MaxLength(450)
  summary!: string;

  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MinLength(4)
  @MaxLength(120)
  highlightedDealId!: string | null;

  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  highlightedDealReason!: string | null;

  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  highlightedGiveawayId!: number | null;

  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  highlightedGiveawayReason!: string | null;
}

export class HomeSummaryDealResponse {
  @ApiProperty({ example: "H9x123abc" })
  dealId!: string;

  @ApiProperty({ example: "150036" })
  gameId!: string;

  @ApiProperty({ example: "Portal 2" })
  title!: string;

  @ApiProperty({ example: 1.99 })
  salePriceUsd!: number;

  @ApiProperty({ example: 9.99 })
  normalPriceUsd!: number;

  @ApiProperty({ example: 80 })
  savingsPercent!: number;

  @ApiProperty({ example: "https://www.cheapshark.com/redirect?dealID=H9x123abc" })
  dealUrl!: string;

  @ApiProperty({ example: "Diskon 80% dengan harga di bawah 2 USD." })
  reason!: string;
}

export class HomeSummaryGiveawayResponse {
  @ApiProperty({ example: 609 })
  id!: number;

  @ApiProperty({ example: "Game Gratis Demo" })
  title!: string;

  @ApiProperty({ example: "Game" })
  type!: string;

  @ApiProperty({ example: "PC, Steam" })
  platforms!: string;

  @ApiPropertyOptional({ type: Number, nullable: true, example: 19.99 })
  worthUsd!: number | null;

  @ApiProperty({ example: "https://www.gamerpower.com/open/demo" })
  giveawayUrl!: string;

  @ApiPropertyOptional({ type: String, format: "date-time", nullable: true })
  endDate!: Date | null;

  @ApiProperty({ example: "Gratis permanen di Steam dengan nilai 19.99 USD." })
  reason!: string;
}

export class HomeSummarySourcesResponse {
  @ApiProperty({ example: 6 })
  dealsCount!: number;

  @ApiProperty({ example: 6 })
  giveawaysCount!: number;

  @ApiProperty({ example: true })
  dealsAvailable!: boolean;

  @ApiProperty({ example: true })
  giveawaysAvailable!: boolean;
}

export class HomeSummaryResponse {
  @ApiProperty({ example: "Sorotan Diskon & Game Gratis Hari Ini" })
  headline!: string;

  @ApiProperty({
    example: "Hari ini ada beberapa diskon besar hingga 80% di CheapShark dan giveaway aktif di Steam.",
  })
  summary!: string;

  @ApiPropertyOptional({ type: HomeSummaryDealResponse, nullable: true })
  highlightedDeal!: HomeSummaryDealResponse | null;

  @ApiPropertyOptional({ type: HomeSummaryGiveawayResponse, nullable: true })
  highlightedGiveaway!: HomeSummaryGiveawayResponse | null;

  @ApiProperty({ type: HomeSummarySourcesResponse })
  sources!: HomeSummarySourcesResponse;
}
