import { INestApplication, ValidationPipe } from "@nestjs/common";
import { AllExceptionsFilter } from "./common/all-exceptions.filter";
import { parseCorsOrigins } from "./common/cors";
import { validationExceptionFactory } from "./common/validation-exception.factory";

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
}
