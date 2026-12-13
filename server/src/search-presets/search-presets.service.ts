import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Prisma, type SearchPreset } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateSearchPresetDto, UpdateSearchPresetDto } from "./search-presets.dto";

function serialize({ userId: _userId, ...preset }: SearchPreset) {
  return preset;
}

function checkRange(min?: number | null, max?: number | null) {
  if (min != null && max != null && min > max) {
    throw new BadRequestException("minPrice tidak boleh lebih besar dari maxPrice.");
  }
}

@Injectable()
export class SearchPresetsService {
  constructor(private readonly db: PrismaService) {}

  async create(userId: string, dto: CreateSearchPresetDto) {
    checkRange(dto.minPrice, dto.maxPrice);
    try {
      const preset = await this.db.searchPreset.create({
        data: {
          userId,
          name: dto.name,
          title: dto.title ?? null,
          minPrice: dto.minPrice ?? null,
          maxPrice: dto.maxPrice ?? null,
          storeIds: dto.storeIds ?? [],
        },
      });
      return serialize(preset);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        throw new UnauthorizedException("Akun tidak ditemukan.");
      }
      throw error;
    }
  }

  async list(userId: string, page = 1, limit = 10) {
    const [items, total] = await Promise.all([
      this.db.searchPreset.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.db.searchPreset.count({ where: { userId } }),
    ]);
    return { items: items.map(serialize), total, page, limit };
  }

  async find(userId: string, id: string) {
    const preset = await this.db.searchPreset.findUnique({ where: { id, userId } });
    if (!preset) throw new NotFoundException("Preset tidak ditemukan.");
    return serialize(preset);
  }

  async update(userId: string, id: string, dto: UpdateSearchPresetDto) {
    const current = await this.db.searchPreset.findUnique({ where: { id, userId } });
    if (!current) throw new NotFoundException("Preset tidak ditemukan.");

    const minPrice = dto.minPrice !== undefined ? dto.minPrice : current.minPrice;
    const maxPrice = dto.maxPrice !== undefined ? dto.maxPrice : current.maxPrice;
    checkRange(minPrice, maxPrice);

    const preset = await this.db.searchPreset
      .update({
        where: { id, userId },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.minPrice !== undefined && { minPrice: dto.minPrice }),
          ...(dto.maxPrice !== undefined && { maxPrice: dto.maxPrice }),
          ...(dto.storeIds !== undefined && { storeIds: dto.storeIds }),
        },
      })
      .catch(this.handleMissing);
    return serialize(preset);
  }

  async remove(userId: string, id: string) {
    await this.db.searchPreset.delete({ where: { id, userId } }).catch(this.handleMissing);
  }

  private handleMissing(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new NotFoundException("Preset tidak ditemukan.");
    }
    throw error;
  }
}