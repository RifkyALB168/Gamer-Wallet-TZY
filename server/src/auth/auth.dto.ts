import { Transform } from "class-transformer";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @Transform(normalizeEmail)
  @IsString()
  @MaxLength(254)
  @IsEmail({}, { message: "Email tidak valid." })
  email!: string;

  @IsString()
  @MinLength(8, { message: "Password minimal 8 karakter." })
  @MaxLength(72, { message: "Password maksimal 72 karakter." })
  password!: string;
}

export class LoginDto {
  @Transform(normalizeEmail)
  @IsString()
  @MaxLength(254)
  @IsEmail({}, { message: "Email tidak valid." })
  email!: string;

  @IsString()
  @MinLength(1, { message: "Password wajib diisi." })
  @MaxLength(72)
  password!: string;
}
