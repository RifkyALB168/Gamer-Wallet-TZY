import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { SearchPresetsController } from "./search-presets.controller";
import { SearchPresetsService } from "./search-presets.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [SearchPresetsController],
  providers: [SearchPresetsService],
})
export class SearchPresetsModule {}