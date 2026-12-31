import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const trimText = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class CreateContactTicketDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  category!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  subject!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message!: string;
}

export class UpdateContactTicketDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  subject?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;
}

export class UpdateTicketStatusDto {
  @IsIn(['OPEN', 'IN_PROGRESS', 'RESOLVED'])
  status!: string;
}

export class DraftTicketDto {
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  category!: string;

  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  issue!: string;
}

export class TicketDraftOutputDto {
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  subject!: string;

  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message!: string;
}