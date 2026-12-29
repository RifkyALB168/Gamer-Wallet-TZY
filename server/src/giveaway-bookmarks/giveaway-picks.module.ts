import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { GiveawaysModule } from "../giveaways/giveaways.module";
import { LlmModule } from "../llm/llm.module";
import { PrismaModule } from "../prisma/prisma.module";
import { GiveawayPicksController } from "./giveaway-picks.controller";
import { GiveawayPicksService } from "./giveaway-picks.service";

@Module({
  imports: [AuthModule, PrismaModule, GiveawaysModule, LlmModule],
  controllers: [GiveawayPicksController],
  providers: [GiveawayPicksService],
})
export class GiveawayPicksModule {}
