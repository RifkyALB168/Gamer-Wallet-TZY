import { INestApplication, ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AuthModule } from "./auth/auth.module";
import { BudgetPlansModule } from "./budget-plans/budget-plans.module";
import { AllExceptionsFilter } from "./common/all-exceptions.filter";
import { parseCorsOrigins } from "./common/cors";
import { validationExceptionFactory } from "./common/validation-exception.factory";
import { ContactTicketModule } from "./contact-ticket/contact-ticket.module";
import { GiveawayBookmarksModule } from "./giveaway-bookmarks/giveaway-bookmarks.module";
import { GiveawayPicksModule } from "./giveaway-bookmarks/giveaway-picks.module";
import { GiveawaysModule } from "./giveaways/giveaways.module";
import { HealthModule } from "./health/health.module";
import { ProfilesModule } from "./profiles/profiles.module";
import { SearchPresetsModule } from "./search-presets/search-presets.module";
import { WishlistModule } from "./wishlist/wishlist.module";

// Vercel tidak menyertakan berkas statis swagger-ui-dist ke dalam function, sehingga /docs kosong.
// Aset yang sama dimuat dari CDN. Versi dikunci agar tampilan tidak berubah sendiri.
const SWAGGER_UI_CDN = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.34.1";

export function configureApp(app: INestApplication) {
  app.setGlobalPrefix("api/v1");
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    exceptionFactory: validationExceptionFactory,
  }));
  app.useGlobalFilters(new AllExceptionsFilter());

  const allowedOrigins = new Set(parseCorsOrigins());
  app.enableCors({
    origin: (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => callback(null, !origin || allowedOrigins.has(origin)),
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Authorization", "Content-Type", "Accept"],
    credentials: false,
    maxAge: 600,
  });

  const swagger = new DocumentBuilder()
    .setTitle("Gamer Wallet TZY API")
    .setVersion("1")
    .addBearerAuth()
    .build();
  SwaggerModule.setup("docs", app, () =>
    SwaggerModule.createDocument(app, swagger, {
      include: [
        AuthModule,
        HealthModule,
        ProfilesModule,
        WishlistModule,
        GiveawaysModule,
        GiveawayBookmarksModule,
        GiveawayPicksModule,
        SearchPresetsModule,
        BudgetPlansModule,
        ContactTicketModule,
      ],
    }),
    {
      customCssUrl: `${SWAGGER_UI_CDN}/swagger-ui.css`,
      customJs: [
        `${SWAGGER_UI_CDN}/swagger-ui-bundle.js`,
        `${SWAGGER_UI_CDN}/swagger-ui-standalone-preset.js`,
      ],
    },
  );
}
