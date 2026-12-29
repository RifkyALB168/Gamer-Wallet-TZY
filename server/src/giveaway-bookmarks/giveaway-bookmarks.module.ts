import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { GiveawaysModule } from "../giveaways/giveaways.module";
import { PrismaModule } from "../prisma/prisma.module";
import { GiveawayBookmarksController } from "./giveaway-bookmarks.controller";
import { GiveawayBookmarksService } from "./giveaway-bookmarks.service";

@Module({
  imports: [AuthModule, PrismaModule, GiveawaysModule],
  controllers: [GiveawayBookmarksController],
  providers: [GiveawayBookmarksService],
})
export class GiveawayBookmarksModule {}
