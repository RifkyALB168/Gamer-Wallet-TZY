import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize, IsArray, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength,
} from "class-validator";

const trim = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value);

export class CreateSearchPresetDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  name!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  title?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  minPrice?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxPrice?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @Matches(/^\d{1,3}$/, { each: true, message: "storeIds harus berupa ID toko CheapShark." })
  storeIds?: string[];
}

export class UpdateSearchPresetDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  name?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  title?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  minPrice?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxPrice?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @Matches(/^\d{1,3}$/, { each: true, message: "storeIds harus berupa ID toko CheapShark" })
  storeIds?: string[];
}

export class ListSearchPresetsQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 10;
}