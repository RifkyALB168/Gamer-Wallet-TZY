import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./auth/auth.module";
import { HealthModule } from "./health/health.module";
import { ProfilesModule } from "./profiles/profiles.module";
import { WishlistModule } from "./wishlist/wishlist.module";
import { BudgetPlansModule } from "./budget-plans/budget-plans.module";
import { SearchPresetsModule } from "./search-presets/search-presets.module";
import { ContactTicketModule } from "./contact-ticket/contact-ticket.module";
import { GiveawayBookmarksModule } from "./giveaway-bookmarks/giveaway-bookmarks.module";
import { GiveawayPicksModule } from "./giveaway-bookmarks/giveaway-picks.module";
import { GiveawaysModule } from "./giveaways/giveaways.module";

@Module({
  imports: [
    // Batas umum: 100 permintaan per menit per IP. Endpoint tertentu boleh memperketat lewat @Throttle.
    ThrottlerModule.forRoot([{ name: "default", ttl: 60_000, limit: 100 }]),
    AuthModule,
    HealthModule,
    ProfilesModule,
    WishlistModule,
    BudgetPlansModule,
    SearchPresetsModule,
    ContactTicketModule,
    GiveawaysModule,
    GiveawayBookmarksModule,
    GiveawayPicksModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
