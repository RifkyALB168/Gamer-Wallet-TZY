import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LlmService } from '../llm/llm.service';
import { TicketStatus } from '../generated/prisma/client';
import {
  CreateContactTicketDto,
  DraftTicketDto,
  UpdateContactTicketDto,
} from './contact-ticket.dto';

@Injectable()
export class ContactTicketService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: LlmService,
  ) {}

  create(userId: string, dto: CreateContactTicketDto) {
    return this.prisma.contactTicket.create({
      data: { userId, ...dto },
    });
  }

  findAll(user: { id: string; role?: string }) {
    const where = user.role === 'ADMIN' ? {} : { userId: user.id };
    return this.prisma.contactTicket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateOwn(userId: string, id: string, dto: UpdateContactTicketDto) {
    const ticket = await this.prisma.contactTicket.findFirst({
      where: { id, userId },
    });
    if (!ticket) throw new NotFoundException('Tiket tidak ditemukan');
    if (ticket.status !== 'OPEN') {
      throw new ForbiddenException('Tiket yang sudah diproses tidak bisa diubah');
    }

    return this.prisma.contactTicket.update({
      where: { id },
      data: dto,
    });
  }

  async removeOwn(userId: string, id: string) {
    const ticket = await this.prisma.contactTicket.findFirst({
      where: { id, userId },
    });
    if (!ticket) throw new NotFoundException('Tiket tidak ditemukan');
    if (ticket.status !== 'OPEN') {
      throw new ForbiddenException('Tiket yang sudah diproses tidak bisa dihapus');
    }

    await this.prisma.contactTicket.delete({ where: { id } });
  }

  async updateStatus(id: string, status: string) {
    const ticket = await this.prisma.contactTicket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Tiket tidak ditemukan');

    return this.prisma.contactTicket.update({
      where: { id },
      data: { status: status as TicketStatus },
    });
  }

  async generateDraft(dto: DraftTicketDto) {
    const prompt = `Buat draf pesan bantuan singkat (bahasa Indonesia, sopan, maks 3 kalimat) untuk aplikasi Gamer Wallet TZY. Kategori: ${dto.category}. Masalah: ${dto.issue}.`;

    try {
      const text = await (this.llm as any).generateText?.(prompt);
      if (text) {
        return {
          subject: `[${dto.category}] ${dto.issue}`,
          message: text.trim(),
        };
      }
    } catch {
      // Fallback jika LLM gagal/timeout agar UI tetap berjalan
    }

    return {
      subject: `[${dto.category}] ${dto.issue}`,
      message: `Halo tim Gamer Wallet TZY, saya mengalami kendala pada kategori ${dto.category} terkait ${dto.issue}. Mohon bantuannya untuk pengecekan lebih lanjut. Terima kasih.`,
    };
  }
}