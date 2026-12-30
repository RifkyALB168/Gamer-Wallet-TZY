import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { CreateProfileDto, UpdateProfileDto } from "./profiles.dto";

const profileFields = {
  id: true,
  displayName: true,
  preferredPlatforms: true,
  maxPriceIdr: true,
  createdAt: true,
  updatedAt: true,
} as const;

const NOT_FOUND = "Profil belum dibuat.";

function isPrismaError(error: unknown, code: string) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** Semua query memakai userId dari token, sehingga akun lain tidak pernah bisa disentuh. */
@Injectable()
export class ProfilesService {
  constructor(private readonly db: PrismaService) {}

  async create(userId: string, input: CreateProfileDto) {
    try {
      return await this.db.playerProfile.create({
        data: {
          userId,
          displayName: input.displayName,
          preferredPlatforms: input.preferredPlatforms ?? [],
          maxPriceIdr: input.maxPriceIdr ?? null,
        },
        select: profileFields,
      });
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw new ConflictException("Profil untuk akun ini sudah ada.");
      throw error;
    }
  }

  async findMine(userId: string) {
    const profile = await this.db.playerProfile.findUnique({ where: { userId }, select: profileFields });
    if (!profile) throw new NotFoundException(NOT_FOUND);
    return profile;
  }

  async updateMine(userId: string, input: UpdateProfileDto) {
    const data: Prisma.PlayerProfileUpdateInput = {};
    if (input.displayName !== undefined) data.displayName = input.displayName;
    if (input.preferredPlatforms !== undefined) data.preferredPlatforms = input.preferredPlatforms;
    if (input.maxPriceIdr !== undefined) data.maxPriceIdr = input.maxPriceIdr;

    try {
      return await this.db.playerProfile.update({ where: { userId }, data, select: profileFields });
    } catch (error) {
      if (isPrismaError(error, "P2025")) throw new NotFoundException(NOT_FOUND);
      throw error;
    }
  }

  async removeMine(userId: string) {
    const { count } = await this.db.playerProfile.deleteMany({ where: { userId } });
    if (count === 0) throw new NotFoundException(NOT_FOUND);
  }
}
