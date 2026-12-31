import "reflect-metadata";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client";
import type { PrismaService } from "../prisma/prisma.service";
import { ProfilesService } from "./profiles.service";

const USER_A = "11111111-1111-4111-8111-111111111111";

const profile = {
  id: "22222222-2222-4222-8222-222222222222",
  displayName: "Raken",
  preferredPlatforms: ["steam"],
  maxPriceIdr: 150_000,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError("uji", { code, clientVersion: "test" });
}

describe("ProfilesService", () => {
  let db: { playerProfile: Record<"create" | "findUnique" | "update" | "deleteMany", jest.Mock> };
  let service: ProfilesService;

  beforeEach(() => {
    db = {
      playerProfile: {
        create: jest.fn().mockResolvedValue(profile),
        findUnique: jest.fn().mockResolvedValue(profile),
        update: jest.fn().mockResolvedValue(profile),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };
    service = new ProfilesService(db as unknown as PrismaService);
  });

  it("membuat profil dengan userId dari token dan nilai default", async () => {
    await expect(service.create(USER_A, { displayName: "Raken" })).resolves.toBe(profile);
    expect(db.playerProfile.create).toHaveBeenCalledWith(expect.objectContaining({
      data: { userId: USER_A, displayName: "Raken", preferredPlatforms: [], maxPriceIdr: null },
    }));
  });

  it("tidak pernah mengembalikan userId atau data akun", async () => {
    await service.create(USER_A, { displayName: "Raken" });
    const { select } = db.playerProfile.create.mock.calls[0][0];
    expect(select).not.toHaveProperty("userId");
    expect(select).not.toHaveProperty("user");
  });

  it("mengubah duplikasi profil menjadi 409", async () => {
    db.playerProfile.create.mockRejectedValue(prismaError("P2002"));
    await expect(service.create(USER_A, { displayName: "Raken" })).rejects.toBeInstanceOf(ConflictException);
  });

  it("meneruskan error database lain tanpa diubah", async () => {
    const error = new Error("koneksi putus");
    db.playerProfile.create.mockRejectedValue(error);
    await expect(service.create(USER_A, { displayName: "Raken" })).rejects.toBe(error);
  });

  it("membaca profil hanya berdasarkan userId pemilik", async () => {
    await expect(service.findMine(USER_A)).resolves.toBe(profile);
    expect(db.playerProfile.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: USER_A } }));
  });

  it("mengembalikan 404 jika profil belum dibuat", async () => {
    db.playerProfile.findUnique.mockResolvedValue(null);
    await expect(service.findMine(USER_A)).rejects.toBeInstanceOf(NotFoundException);
  });

  it("hanya mengubah field yang dikirim dan mengizinkan null untuk batas harga", async () => {
    await service.updateMine(USER_A, { displayName: "Raken Baru", maxPriceIdr: null });
    expect(db.playerProfile.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: USER_A },
      data: { displayName: "Raken Baru", maxPriceIdr: null },
    }));
  });

  it("mengembalikan 404 saat mengubah profil yang tidak ada", async () => {
    db.playerProfile.update.mockRejectedValue(prismaError("P2025"));
    await expect(service.updateMine(USER_A, { displayName: "X Y" })).rejects.toBeInstanceOf(NotFoundException);
  });

  it("menghapus profil milik sendiri", async () => {
    await expect(service.removeMine(USER_A)).resolves.toBeUndefined();
    expect(db.playerProfile.deleteMany).toHaveBeenCalledWith({ where: { userId: USER_A } });
  });

  it("mengembalikan 404 saat menghapus profil yang tidak ada", async () => {
    db.playerProfile.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.removeMine(USER_A)).rejects.toBeInstanceOf(NotFoundException);
  });
});
