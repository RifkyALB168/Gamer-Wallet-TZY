import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { ContactTicketService } from './service_contactticket';
import {
  CreateContactTicketDto,
  DraftTicketDto,
  UpdateContactTicketDto,
  UpdateTicketStatusDto,
} from './contact-ticket.dto';


@UseGuards(JwtAuthGuard)
@Controller('contact-tickets')
export class ContactTicketController {
  constructor(private readonly service: ContactTicketService) {}

  private getUser(req: any) {
    return { id: req.user?.id ?? req.user?.sub, role: req.user?.role };
  }

  @Post()
  create(@Req() req: any, @Body() dto: CreateContactTicketDto) {
    return this.service.create(this.getUser(req).id, dto);
  }

  @Get()
  findAll(@Req() req: any) {
    return this.service.findAll(this.getUser(req));
  }

  @Patch(':id')
  updateOwn(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateContactTicketDto,
  ) {
    return this.service.updateOwn(this.getUser(req).id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  removeOwn(@Req() req: any, @Param('id') id: string) {
    return this.service.removeOwn(this.getUser(req).id, id);
  }

  @UseGuards(AdminGuard)
  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.service.updateStatus(id, dto.status);
  }

  @Post('ai/draft')
  generateDraft(@Body() dto: DraftTicketDto) {
    return this.service.generateDraft(dto);
  }
}