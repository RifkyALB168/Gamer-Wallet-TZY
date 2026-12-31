import {
  Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe,
  Patch, Post, Query, Req, UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard, type AuthenticatedRequest } from "../auth/jwt-auth.guard";
import { SearchFiltersRequestDto } from "./search-filters-ai.dto";
import { SearchFiltersAiService } from "./search-filters-ai.service";
import { CreateSearchPresetDto, ListSearchPresetsQuery, UpdateSearchPresetDto } from "./search-presets.dto";
import { SearchPresetsService } from "./search-presets.service";

@ApiTags("Cari Game")
@ApiBearerAuth()
@Controller("search-presets")
@UseGuards(JwtAuthGuard)
export class SearchPresetsController {
  constructor(
    private readonly presets: SearchPresetsService,
    private readonly filtersAi: SearchFiltersAiService,
  ) {}

  @Post("ai/filters")
  @ApiOperation({ summary: "Ubah kalimat pencarian menjadi filter dengan AI" })
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "private, no-store")
  suggestFilters(@Req() request: AuthenticatedRequest, @Body() body: SearchFiltersRequestDto) {
    return this.filtersAi.suggest(request.user.id, body.query);
  }

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateSearchPresetDto) {
    return this.presets.create(request.user.id, body);
  }

  @Get()
  @Header("Cache-Control", "private, no-store")
  list(@Req() request: AuthenticatedRequest, @Query() query: ListSearchPresetsQuery) {
    return this.presets.list(request.user.id, query.page, query.limit);
  }

  @Get(":id")
  @Header("Cache-Control", "private, no-store")
  find(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.presets.find(request.user.id, id);
  }

  @Patch(":id")
  update(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() body: UpdateSearchPresetDto,
  ) {
    return this.presets.update(request.user.id, id, body);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() request: AuthenticatedRequest, @Param("id", new ParseUUIDPipe({ version: "4" })) id: string) {
    return this.presets.remove(request.user.id, id);
  }
}