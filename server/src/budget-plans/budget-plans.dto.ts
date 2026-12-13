import { IsInt, IsOptional, IsString, IsUUID, MaxLength, Min, MinLength } from "class-validator";

// monthlyIdr dibatasi bilangan bulat minimal 1. Tanpa batas ini, nilai 0 atau
// desimal bisa lolos ke service dan bikin pembagian bulan jadi aneh.
export class CreateBudgetPlanDto {
  @IsInt()
  @Min(1)
  monthlyIdr!: number;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;
}

export class UpdateBudgetPlanDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  monthlyIdr?: number;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;
}

// planId divalidasi UUID versi 4 supaya id yang jelas asal-asalan ditolak
// di controller, tidak sampai memicu query database.
export class ExplainBudgetPlanDto {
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
