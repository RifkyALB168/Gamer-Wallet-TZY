import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./auth/auth.module";
import { HealthModule } from "./health/health.module";
import { ProfilesModule } from "./profiles/profiles.module";
import { WishlistModule } from "./wishlist/wishlist.module";

@Module({
  imports: [
    // Batas umum: 100 permintaan per menit per IP. Endpoint tertentu boleh memperketat lewat @Throttle.
    ThrottlerModule.forRoot([{ name: "default", ttl: 60_000, limit: 100 }]),
    AuthModule,
    HealthModule,
    ProfilesModule,
    WishlistModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
