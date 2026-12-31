import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LlmService } from '../llm/llm.service';
import { TicketStatus } from '../generated/prisma/client';
import {
  CreateContactTicketDto,
  DraftTicketDto,
  TicketDraftOutputDto,
  UpdateContactTicketDto,
} from './contact-ticket.dto';

export interface TicketDraftResult {
  subject: string;
  message: string;
  source: 'llm' | 'fallback';
}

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

  private buildFallbackDraft(category: string, issue: string): TicketDraftResult {
    const subject = `[${category}] ${issue}`.slice(0, 120);
    const message =
      `Halo tim Gamer Wallet TZY, saya mengalami kendala pada kategori ${category} ` +
      `terkait ${issue}. Mohon bantuannya untuk pengecekan lebih lanjut. Terima kasih.`;

    return {
      subject,
      message: message.slice(0, 1000),
      source: 'fallback',
    };
  }

  async generateDraft(userId: string, dto: DraftTicketDto): Promise<TicketDraftResult> {
    const category = dto.category.trim();
    const issue = dto.issue.trim();

    try {
      const draft = await this.llm.generate({
        userId,
        name: 'contact_ticket_draft',
        instructions: 'Buat subjek dan draf tiket bantuan berbahasa Indonesia dari kategori dan ringkasan masalah. Gunakan maksimal 3 kalimat dan jangan menambahkan detail yang tidak diberikan.',
        data: { category, issue },
        schema: {
          type: 'object',
          properties: {
            subject: { type: 'string', minLength: 1, maxLength: 120 },
            message: { type: 'string', minLength: 1, maxLength: 1000 },
          },
          required: ['subject', 'message'],
          additionalProperties: false,
        },
        output: TicketDraftOutputDto,
      });
      return { ...draft, source: 'llm' };
    } catch {
      return this.buildFallbackDraft(category, issue);
    }
  }
}
