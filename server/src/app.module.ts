import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./auth/auth.module";
import { HealthModule } from "./health/health.module";
import { WishlistModule } from "./wishlist/wishlist.module";
import { BudgetPlansModule } from "./budget-plans/budget-plans.module";
import { SearchPresetsModule } from "./search-presets/search-presets.module";
import { ContactTicketModule } from "./contact-ticket/contact-ticket.module";

@Module({
  imports: [
    // Batas umum: 100 permintaan per menit per IP. Endpoint tertentu boleh memperketat lewat @Throttle.
    ThrottlerModule.forRoot([{ name: "default", ttl: 60_000, limit: 100 }]),
    AuthModule,
    HealthModule,
    WishlistModule,
    BudgetPlansModule,
    SearchPresetsModule,
    ContactTicketModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
