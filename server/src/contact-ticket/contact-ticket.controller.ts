import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { ContactTicketService } from './service_contactticket';
import {
  ContactTicketResponse,
  CreateContactTicketDto,
  DraftTicketDto,
  TicketDraftResponse,
  UpdateContactTicketDto,
  UpdateTicketStatusDto,
} from './contact-ticket.dto';

@ApiTags('Contact Tickets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('contact-tickets')
export class ContactTicketController {
  constructor(private readonly service: ContactTicketService) {}

  private getUser(req: any) {
    return { id: req.user?.id ?? req.user?.sub, role: req.user?.role };
  }

  @Post()
  @ApiOperation({ summary: 'Buat tiket bantuan baru untuk akun yang login' })
  @ApiResponse({ status: 201, type: ContactTicketResponse, description: 'Tiket berhasil dibuat' })
  @ApiResponse({ status: 400, description: 'Input tidak valid' })
  @ApiResponse({ status: 401, description: 'Sesi tidak valid' })
  create(@Req() req: any, @Body() dto: CreateContactTicketDto) {
    return this.service.create(this.getUser(req).id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Ambil daftar tiket milik sendiri (atau semua tiket untuk ADMIN)' })
  @ApiResponse({ status: 200, type: ContactTicketResponse, isArray: true })
  @ApiResponse({ status: 401, description: 'Sesi tidak valid' })
  findAll(@Req() req: any) {
    return this.service.findAll(this.getUser(req));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Ubah tiket milik sendiri yang masih berstatus OPEN' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: ContactTicketResponse, description: 'Tiket berhasil diperbarui' })
  @ApiResponse({ status: 400, description: 'Input tidak valid' })
  @ApiResponse({ status: 401, description: 'Sesi tidak valid' })
  @ApiResponse({ status: 403, description: 'Tiket sudah diproses dan tidak bisa diubah' })
  @ApiResponse({ status: 404, description: 'Tiket tidak ditemukan atau bukan milik pengguna' })
  updateOwn(
    @Req() req: any,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateContactTicketDto,
  ) {
    return this.service.updateOwn(this.getUser(req).id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Hapus tiket milik sendiri yang masih berstatus OPEN' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Tiket berhasil dihapus' })
  @ApiResponse({ status: 400, description: 'ID tiket tidak valid' })
  @ApiResponse({ status: 401, description: 'Sesi tidak valid' })
  @ApiResponse({ status: 403, description: 'Tiket sudah diproses dan tidak bisa dihapus' })
  @ApiResponse({ status: 404, description: 'Tiket tidak ditemukan atau bukan milik pengguna' })
  removeOwn(@Req() req: any, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.service.removeOwn(this.getUser(req).id, id);
  }

  @UseGuards(AdminGuard)
  @Patch(':id/status')
  @ApiOperation({ summary: 'Ubah status tiket (khusus ADMIN)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: ContactTicketResponse, description: 'Status tiket berhasil diperbarui' })
  @ApiResponse({ status: 400, description: 'ID atau status tidak valid' })
  @ApiResponse({ status: 401, description: 'Sesi tidak valid' })
  @ApiResponse({ status: 403, description: 'Akses admin ditolak' })
  @ApiResponse({ status: 404, description: 'Tiket tidak ditemukan' })
  updateStatus(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.service.updateStatus(id, dto.status);
  }

  @Post('ai/draft')
  @ApiOperation({ summary: 'Buat draf subjek & pesan tiket lewat LLM (fallback template)' })
  @ApiResponse({ status: 201, type: TicketDraftResponse, description: 'Draf tiket berhasil dibuat' })
  @ApiResponse({ status: 400, description: 'Input tidak valid' })
  @ApiResponse({ status: 401, description: 'Sesi tidak valid' })
  generateDraft(@Req() req: any, @Body() dto: DraftTicketDto) {
    return this.service.generateDraft(this.getUser(req).id, dto);
  }
}
