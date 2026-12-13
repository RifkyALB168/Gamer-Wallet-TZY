import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { LlmModule } from '../llm/llm.module';
import { ContactTicketController } from './contact-ticket.controller';
import { ContactTicketService } from './service_contactticket';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, LlmModule, AuthModule],
  controllers: [ContactTicketController],
  providers: [ContactTicketService],
})
export class ContactTicketModule {}