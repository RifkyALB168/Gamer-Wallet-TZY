import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsOptional, IsString, IsUUID, MaxLength, Min, MinLength } from "class-validator";

// monthlyIdr dibatasi bilangan bulat minimal 1. Tanpa batas ini, nilai 0 atau
// desimal bisa lolos ke service dan bikin pembagian bulan jadi aneh.
export class CreateBudgetPlanDto {
  @ApiProperty({ minimum: 1, example: 50_000 })
  @IsInt()
  @Min(1)
  monthlyIdr!: number;

  @ApiPropertyOptional({ maxLength: 80, example: "Portal 2" })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;
}

export class UpdateBudgetPlanDto {
  @ApiPropertyOptional({ minimum: 1, example: 75_000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  monthlyIdr?: number;

  @ApiPropertyOptional({ maxLength: 80, example: "Rencana baru" })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;
}

// planId divalidasi UUID versi 4 supaya id yang jelas asal-asalan ditolak
// di controller, tidak sampai memicu query database.
export class ExplainBudgetPlanDto {
  @ApiProperty({ format: "uuid" })
  @IsUUID("4")
  planId!: string;
}

// Keluaran LLM untuk penjelasan rencana anggaran: satu paragraf teks.
export class BudgetPlanExplanationDto {
  @IsString()
  @MinLength(1)
  @MaxLength(600)
  explanation!: string;
}

class BudgetPlanSnapshotResponse {
  @ApiProperty({ example: 36_817 })
  totalIdr!: number;

  @ApiProperty({ example: 50_000 })
  monthlyIdr!: number;

  @ApiProperty({ example: 1 })
  months!: number;

  @ApiProperty({ example: 18_501 })
  rateUsdIdr!: number;

  @ApiProperty({ type: String, format: "date-time" })
  rateDate!: Date;
}

export class BudgetPlanResponse extends BudgetPlanSnapshotResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ format: "uuid" })
  userId!: string;

  @ApiProperty({ type: String, nullable: true, example: "Portal 2" })
  name!: string | null;

  @ApiProperty({ type: String, format: "date-time" })
  createdAt!: Date;

  @ApiProperty({ type: String, format: "date-time" })
  updatedAt!: Date;
}

export class BudgetPlanExplanationResponse extends BudgetPlanSnapshotResponse {
  @ApiProperty({ example: "Dengan tabungan ini, target tercapai dalam satu bulan." })
  explanation!: string;
}
