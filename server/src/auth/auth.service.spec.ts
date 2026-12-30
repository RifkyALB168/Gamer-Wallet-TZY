import "reflect-metadata";
import { ConflictException, UnauthorizedException } from "@nestjs/common";
import type { JwtService } from "@nestjs/jwt";
import { Prisma } from "../generated/prisma/client";
import type { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";
import { hashPassword } from "./password";

const USER = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "raken@example.com",
  role: "USER" as const,
  createdAt: new Date("2026-12-12T00:00:00Z"),
};

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError("uji", { code, clientVersion: "test" });
}

describe("AuthService", () => {
  let db: { user: Record<"create" | "findUnique" | "findUniqueOrThrow", jest.Mock> };
  let jwt: { signAsync: jest.Mock };
  let service: AuthService;

  beforeEach(() => {
    db = {
      user: {
        create: jest.fn().mockResolvedValue(USER),
        findUnique: jest.fn(),
        findUniqueOrThrow: jest.fn().mockResolvedValue(USER),
      },
    };
    jwt = { signAsync: jest.fn().mockResolvedValue("jwt-token-demo") };
    service = new AuthService(db as unknown as PrismaService, jwt as unknown as JwtService);
  });

  it("mendaftarkan akun baru dengan password ter-hash dan mengembalikan sesi", async () => {
    const session = await service.register("raken@example.com", "rahasia123");

    const createCall = db.user.create.mock.calls[0][0];
    expect(createCall.data.email).toBe("raken@example.com");
    expect(createCall.data.passwordHash).toMatch(/^scrypt\$/);
    expect(createCall.data.passwordHash).not.toContain("rahasia123");
    expect(createCall.select).not.toHaveProperty("passwordHash");
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: USER.id });
    expect(session).toEqual({
      accessToken: "jwt-token-demo",
      tokenType: "Bearer",
      expiresIn: 900,
      user: USER,
    });
  });

  it("menolak pendaftaran email duplikat dengan 409", async () => {
    db.user.create.mockRejectedValue(prismaError("P2002"));
    await expect(service.register("raken@example.com", "rahasia123")).rejects.toBeInstanceOf(ConflictException);
  });

  it("berhasil login dengan kredensial valid tanpa mengembalikan passwordHash", async () => {
    const passwordHash = await hashPassword("rahasia123");
    db.user.findUnique.mockResolvedValue({ ...USER, passwordHash });

    const session = await service.login("raken@example.com", "rahasia123");
    expect(session.accessToken).toBe("jwt-token-demo");
    expect(session.user).toEqual(USER);
    expect(session.user).not.toHaveProperty("passwordHash");
  });

  it("menolak password salah dengan 401", async () => {
    const passwordHash = await hashPassword("rahasia123");
    db.user.findUnique.mockResolvedValue({ ...USER, passwordHash });

    await expect(service.login("raken@example.com", "salah1234")).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("menolak email yang tidak terdaftar dengan 401", async () => {
    db.user.findUnique.mockResolvedValue(null);
    await expect(service.login("kosong@example.com", "rahasia123")).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("mengambil data akun aktif tanpa passwordHash", async () => {
    await expect(service.me(USER.id)).resolves.toEqual(USER);
    const call = db.user.findUniqueOrThrow.mock.calls[0][0];
    expect(call.where).toEqual({ id: USER.id });
    expect(call.select).not.toHaveProperty("passwordHash");
  });
});
