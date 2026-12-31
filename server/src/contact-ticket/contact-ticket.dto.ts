import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const trimText = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class CreateContactTicketDto {
  @ApiProperty({ maxLength: 50, example: 'Harga & Kurs' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  category!: string;

  @ApiProperty({ maxLength: 120, example: 'Konversi harga' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  subject!: string;

  @ApiProperty({ maxLength: 1000, example: 'Mohon cek konversi harga game.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message!: string;
}

export class UpdateContactTicketDto {
  @ApiPropertyOptional({ maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  category?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  subject?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;
}

export class UpdateTicketStatusDto {
  @ApiProperty({ enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED'] })
  @IsIn(['OPEN', 'IN_PROGRESS', 'RESOLVED'])
  status!: string;
}

export class DraftTicketDto {
  @ApiProperty({ maxLength: 50, example: 'Harga & Kurs' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  category!: string;

  @ApiProperty({ maxLength: 150, example: 'Harga rupiah belum muncul' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  issue!: string;
}

export class TicketDraftOutputDto {
  @ApiProperty({ maxLength: 120 })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  subject!: string;

  @ApiProperty({ maxLength: 1000 })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message!: string;
}
export class TicketDraftResponse extends TicketDraftOutputDto {
  @ApiProperty({ enum: ['llm', 'fallback'] })
  source!: 'llm' | 'fallback';
}

export class ContactTicketResponse extends CreateContactTicketDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  userId!: string;

  @ApiProperty({ enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED'] })
  status!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}
