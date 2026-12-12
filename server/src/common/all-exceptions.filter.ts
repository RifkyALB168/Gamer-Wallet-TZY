import {
  ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger,
} from "@nestjs/common";

type HttpResponse = {
  headersSent: boolean;
  status(code: number): { json(body: unknown): void };
};

export type ApiErrorBody = { code: string; message: string; details?: unknown };

const CODE_BY_STATUS: Record<number, string> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  405: "METHOD_NOT_ALLOWED",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA_TYPE",
  422: "UNPROCESSABLE_ENTITY",
  429: "TOO_MANY_REQUESTS",
  502: "BAD_GATEWAY",
  503: "SERVICE_UNAVAILABLE",
  504: "GATEWAY_TIMEOUT",
};

const DEFAULT_MESSAGE: Record<number, string> = {
  429: "Terlalu banyak permintaan. Coba lagi sebentar lagi.",
  500: "Terjadi kesalahan pada server.",
};

/**
 * Menyeragamkan semua error menjadi { code, message, details? }.
 * Error tak terduga dikembalikan sebagai 500 tanpa detail internal.
 * Isi request (password, token, pesan kontak) tidak pernah dicatat.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger("Exceptions");

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<HttpResponse>();
    const { status, body } = this.toBody(exception);

    if (status >= 500) {
      const error = exception instanceof Error ? exception : new Error(String(exception));
      this.logger.error(`${status} ${error.name}: ${error.message}`, error.stack);
    }

    if (!response.headersSent) response.status(status).json(body);
  }

  private toBody(exception: unknown): { status: number; body: ApiErrorBody } {
    if (!(exception instanceof HttpException)) {
      const status = HttpStatus.INTERNAL_SERVER_ERROR;
      return { status, body: { code: "INTERNAL_ERROR", message: DEFAULT_MESSAGE[status] } };
    }

    const status = exception.getStatus();
    const raw = exception.getResponse();
    const fallbackCode = CODE_BY_STATUS[status] ?? (status >= 500 ? "INTERNAL_ERROR" : "ERROR");
    const fallbackMessage = DEFAULT_MESSAGE[status] ?? exception.message;

    if (typeof raw === "string") {
      return { status, body: { code: fallbackCode, message: status >= 500 ? DEFAULT_MESSAGE[500] : raw } };
    }

    const data = raw as { code?: unknown; message?: unknown; details?: unknown };
    let message = fallbackMessage;
    let details = data.details;
    if (typeof data.message === "string") message = data.message;
    else if (Array.isArray(data.message)) {
      message = "Input tidak valid.";
      details ??= data.message;
    }
    if (status === 429) message = DEFAULT_MESSAGE[429];

    const body: ApiErrorBody = {
      code: typeof data.code === "string" ? data.code : fallbackCode,
      message,
    };
    if (details !== undefined) body.details = details;
    return { status, body };
  }
}
