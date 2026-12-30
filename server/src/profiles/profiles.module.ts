import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { GiveawaysModule } from "../giveaways/giveaways.module";
import { LlmModule } from "../llm/llm.module";
import { PrismaModule } from "../prisma/prisma.module";
import { HomeDealsService } from "./home-deals.service";
import { HomeSummaryService } from "./home-summary.service";
import { ProfilesController } from "./profiles.controller";
import { ProfilesService } from "./profiles.service";

@Module({
  imports: [AuthModule, GiveawaysModule, LlmModule, PrismaModule],
  controllers: [ProfilesController],
  providers: [ProfilesService, HomeDealsService, HomeSummaryService],
  exports: [ProfilesService],
})
export class ProfilesModule {}
