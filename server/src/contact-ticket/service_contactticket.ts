import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LlmService } from '../llm/llm.service';
import { TicketStatus } from '../generated/prisma/client';
import {
  CreateContactTicketDto,
  DraftTicketDto,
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

  private extractText(raw: unknown): string {
    if (typeof raw === 'string') return raw;
    if (raw && typeof raw === 'object') {
      const record = raw as Record<string, unknown>;
      if (typeof record.text === 'string') return record.text;
      if (typeof record.content === 'string') return record.content;
    }
    return '';
  }

  async generateDraft(dto: DraftTicketDto): Promise<TicketDraftResult> {
    const category = dto.category.trim();
    const issue = dto.issue.trim();
    const fallback = this.buildFallbackDraft(category, issue);

    const prompt = [
      'Buat draf tiket bantuan singkat dalam bahasa Indonesia yang sopan (maksimal 3 kalimat).',
      'Kembalikan HANYA JSON valid dengan format {"subject":"...","message":"..."}.',
      `Kategori: ${category}`,
      `Ringkasan masalah: ${issue}`,
    ].join('\n');

    try {
      const llmClient = this.llm as unknown as {
        generate?: (input: unknown) => Promise<unknown>;
      };
      if (typeof llmClient.generate !== 'function') {
        return fallback;
      }

      const raw = await llmClient.generate(prompt);
      const text = this.extractText(raw).trim();
      if (!text) return fallback;

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as {
          subject?: unknown;
          message?: unknown;
        };
        const subject =
          typeof parsed.subject === 'string' ? parsed.subject.trim() : '';
        const message =
          typeof parsed.message === 'string' ? parsed.message.trim() : '';
        if (subject && message) {
          return {
            subject: subject.slice(0, 120),
            message: message.slice(0, 1000),
            source: 'llm',
          };
        }
      }

      return {
        subject: fallback.subject,
        message: text.slice(0, 1000),
        source: 'llm',
      };
    } catch {
      return fallback;
    }
  }
}