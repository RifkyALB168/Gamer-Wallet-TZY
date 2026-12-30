import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @ApiProperty({ example: "demo@example.com", maxLength: 254 })
  @Transform(normalizeEmail)
  @IsString()
  @MaxLength(254)
  @IsEmail({}, { message: "Email tidak valid." })
  email!: string;

  @ApiProperty({ example: "rahasia123", minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8, { message: "Password minimal 8 karakter." })
  @MaxLength(72, { message: "Password maksimal 72 karakter." })
  password!: string;
}

export class LoginDto {
  @ApiProperty({ example: "demo@example.com", maxLength: 254 })
  @Transform(normalizeEmail)
  @IsString()
  @MaxLength(254)
  @IsEmail({}, { message: "Email tidak valid." })
  email!: string;

  @ApiProperty({ example: "rahasia123", maxLength: 72 })
  @IsString()
  @MinLength(1, { message: "Password wajib diisi." })
  @MaxLength(72)
  password!: string;
}

export class AuthUserResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: "demo@example.com" })
  email!: string;

  @ApiProperty({ enum: ["USER", "ADMIN"], example: "USER" })
  role!: string;

  @ApiProperty({ type: String, format: "date-time" })
  createdAt!: Date;
}

export class AuthSessionResponse {
  @ApiProperty({ description: "JWT access token untuk header Authorization: Bearer <token>" })
  accessToken!: string;

  @ApiProperty({ example: "Bearer" })
  tokenType!: string;

  @ApiProperty({ example: 900, description: "Masa berlaku token dalam detik" })
  expiresIn!: number;

  @ApiProperty({ type: AuthUserResponse })
  user!: AuthUserResponse;
}
