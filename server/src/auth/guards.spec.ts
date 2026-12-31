import "reflect-metadata";
import { ForbiddenException, UnauthorizedException, type ExecutionContext } from "@nestjs/common";
import type { JwtService } from "@nestjs/jwt";
import type { PrismaService } from "../prisma/prisma.service";
import { AdminGuard } from "./admin.guard";
import { JwtAuthGuard } from "./jwt-auth.guard";

const USER_ID = "11111111-1111-4111-8111-111111111111";

function contextFor(request: Record<string, unknown>) {
  return { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
}

describe("JwtAuthGuard", () => {
  let jwt: { verifyAsync: jest.Mock };
  let db: { user: { findUnique: jest.Mock } };
  let guard: JwtAuthGuard;

  beforeEach(() => {
    jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: USER_ID, exp: 9_999_999_999 }) };
    db = { user: { findUnique: jest.fn().mockResolvedValue({ id: USER_ID, role: "USER" }) } };
    guard = new JwtAuthGuard(jwt as unknown as JwtService, db as unknown as PrismaService);
  });

  it("mengisi request.user dari database untuk token valid", async () => {
    const request: Record<string, unknown> = { headers: { authorization: "Bearer token-valid" } };
    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: USER_ID, role: "USER" });
  });

  it.each([
    ["tanpa header", {}],
    ["skema bukan Bearer", { authorization: "Basic abc" }],
  ])("menolak request %s dengan 401", async (_, headers) => {
    await expect(guard.canActivate(contextFor({ headers }))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("menolak token yang gagal diverifikasi", async () => {
    jwt.verifyAsync.mockRejectedValue(new Error("invalid signature"));
    await expect(guard.canActivate(contextFor({ headers: { authorization: "Bearer x" } })))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("menolak sub yang bukan UUID", async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: "admin", exp: 9_999_999_999 });
    await expect(guard.canActivate(contextFor({ headers: { authorization: "Bearer x" } })))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("menolak token milik akun yang sudah dihapus", async () => {
    db.user.findUnique.mockResolvedValue(null);
    await expect(guard.canActivate(contextFor({ headers: { authorization: "Bearer x" } })))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });
});

describe("AdminGuard", () => {
  const guard = new AdminGuard();

  it("mengizinkan admin", () => {
    expect(guard.canActivate(contextFor({ user: { id: USER_ID, role: "ADMIN" } }))).toBe(true);
  });

  it("menolak pengguna biasa dengan 403", () => {
    expect(() => guard.canActivate(contextFor({ user: { id: USER_ID, role: "USER" } }))).toThrow(ForbiddenException);
  });

  it("menolak request tanpa sesi dengan 401", () => {
    expect(() => guard.canActivate(contextFor({}))).toThrow(UnauthorizedException);
  });
});
