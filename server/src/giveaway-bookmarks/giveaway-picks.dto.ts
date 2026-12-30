import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsString, MaxLength, MinLength,
  ValidateIf, ValidateNested,
} from "class-validator";
import { GIVEAWAY_PLATFORMS, GIVEAWAY_TYPES } from "../giveaways/giveaway-filter";
import { GiveawayResponse } from "../giveaways/giveaways.dto";

export class GiveawayPicksRequestDto {
  @ApiPropertyOptional({ enum: GIVEAWAY_PLATFORMS, description: "Kosongkan untuk semua platform." })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(GIVEAWAY_PLATFORMS, { message: "Platform tidak dikenal." })
  platform?: string;

  @ApiPropertyOptional({ enum: GIVEAWAY_TYPES, description: "Kosongkan untuk semua tipe." })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(GIVEAWAY_TYPES, { message: "Tipe giveaway tidak dikenal." })
  type?: string;
}

export class GiveawayPickResponse extends GiveawayResponse {
  @ApiProperty({ maxLength: 280 })
  reason!: string;
}

class GiveawayPickDto {
  @IsInt()
  id!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(280)
  reason!: string;
}

/** Format keluaran Groq. */
export class GiveawayPicksDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => GiveawayPickDto)
  picks!: GiveawayPickDto[];
}
