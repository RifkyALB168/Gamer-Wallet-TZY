import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { LlmModule } from "../llm/llm.module";
import { PrismaModule } from "../prisma/prisma.module";
import { SearchFiltersAiService } from "./search-filters-ai.service";
import { SearchPresetsController } from "./search-presets.controller";
import { SearchPresetsService } from "./search-presets.service";

@Module({
  imports: [AuthModule, PrismaModule, LlmModule],
  controllers: [SearchPresetsController],
  providers: [SearchPresetsService, SearchFiltersAiService],
})
export class SearchPresetsModule {}