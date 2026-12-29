import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Prisma } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { accessTokenTtlSeconds } from "./jwt-config";
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from "./password";

const publicUser = { id: true, email: true, role: true, createdAt: true } as const;
type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUser }>;

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService, private readonly jwt: JwtService) {}

  async register(email: string, password: string) {
    const passwordHash = await hashPassword(password);
    try {
      const user = await this.db.user.create({ data: { email, passwordHash }, select: publicUser });
      return this.session(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("Email sudah terdaftar.");
      }
      throw error;
    }
  }

  async login(email: string, password: string) {
    const account = await this.db.user.findUnique({
      where: { email },
      select: { ...publicUser, passwordHash: true },
    });

    const valid = await verifyPassword(password, account?.passwordHash ?? await DUMMY_PASSWORD_HASH);
    if (!account || !valid) throw new UnauthorizedException("Email atau password salah.");

    const { passwordHash: _hash, ...user } = account;
    return this.session(user);
  }

  me(userId: string) {
    return this.db.user.findUniqueOrThrow({ where: { id: userId }, select: publicUser });
  }

  private async session(user: PublicUser) {
    const accessToken = await this.jwt.signAsync({ sub: user.id });
    return { accessToken, tokenType: "Bearer", expiresIn: accessTokenTtlSeconds(), user };
  }
}
