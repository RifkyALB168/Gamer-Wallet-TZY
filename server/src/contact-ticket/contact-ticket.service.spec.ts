import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ContactTicketService } from './service_contactticket';

type AsyncMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;

describe('ContactTicketService', () => {
  const prismaMock = {
    contactTicket: {
      create: jest.fn() as AsyncMock,
      findMany: jest.fn() as AsyncMock,
      findFirst: jest.fn() as AsyncMock,
      findUnique: jest.fn() as AsyncMock,
      update: jest.fn() as AsyncMock,
      delete: jest.fn() as AsyncMock,
    },
  };

  const llmMock = {
    generate: jest.fn() as AsyncMock,
  };

  let service: ContactTicketService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ContactTicketService(prismaMock as never, llmMock as never);
  });

  it('membuat tiket untuk user yang login', async () => {
    const dto = { category: 'Akun', subject: 'Login gagal', message: 'Token expired' };
    prismaMock.contactTicket.create.mockResolvedValueOnce({
      id: 't1',
      userId: 'u1',
      ...dto,
    });

    const res = await service.create('u1', dto);
    expect(prismaMock.contactTicket.create).toHaveBeenCalledWith({
      data: { userId: 'u1', ...dto },
    });
    expect(res.id).toBe('t1');
  });

  it('membatasi findAll ke userId untuk non-admin dan membuka semua untuk ADMIN', async () => {
    prismaMock.contactTicket.findMany.mockResolvedValueOnce([]);

    await service.findAll({ id: 'u1', role: 'USER' });
    expect(prismaMock.contactTicket.findMany).toHaveBeenLastCalledWith({
      where: { userId: 'u1' },
      orderBy: { createdAt: 'desc' },
    });

    prismaMock.contactTicket.findMany.mockResolvedValueOnce([]);
    await service.findAll({ id: 'admin1', role: 'ADMIN' });
    expect(prismaMock.contactTicket.findMany).toHaveBeenLastCalledWith({
      where: {},
      orderBy: { createdAt: 'desc' },
    });
  });

  it('menolak update/delete tiket milik orang lain (404) atau bukan OPEN (403)', async () => {
    prismaMock.contactTicket.findFirst.mockResolvedValueOnce(null);
    await expect(service.updateOwn('u1', 't2', { subject: 'Baru' })).rejects.toThrow(
      NotFoundException,
    );

    prismaMock.contactTicket.findFirst.mockResolvedValueOnce({
      id: 't1',
      userId: 'u1',
      status: 'IN_PROGRESS',
    });
    await expect(service.removeOwn('u1', 't1')).rejects.toThrow(ForbiddenException);
  });

  it('mengirim kategori dan ringkasan ke LlmService dengan format terstruktur', async () => {
    const structured = {
      subject: '[Harga & Kurs] Selisih IDR',
      message: 'Mohon cek konversi kurs.',
    };
    llmMock.generate.mockResolvedValueOnce(structured);

    const res = await service.generateDraft('u1', {
      category: ' Harga & Kurs ',
      issue: ' Selisih IDR ',
    });

    expect(llmMock.generate).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'u1',
      name: 'contact_ticket_draft',
      data: { category: 'Harga & Kurs', issue: 'Selisih IDR' },
      schema: expect.objectContaining({
        required: ['subject', 'message'],
        additionalProperties: false,
      }),
    }));

    expect(res).toEqual({
      subject: '[Harga & Kurs] Selisih IDR',
      message: 'Mohon cek konversi kurs.',
      source: 'llm',
    });
  });

  it('jatuh ke fallback template jika LLM gagal atau error', async () => {
    llmMock.generate.mockRejectedValueOnce(new Error('Groq timeout'));

    const res = await service.generateDraft('u1', {
      category: 'Bug Aplikasi',
      issue: 'Halaman blank',
    });

    expect(res.source).toBe('fallback');
    expect(res.subject).toContain('[Bug Aplikasi]');
  });
});