import { BadRequestException, ValidationError } from "@nestjs/common";

type FieldError = { field: string; messages: string[] };

function flatten(errors: ValidationError[], parent = ""): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = error.constraints ? [{ field, messages: Object.values(error.constraints) }] : [];
    return [...own, ...flatten(error.children ?? [], field)];
  });
}

/** Dipakai ValidationPipe agar error DTO mengikuti format { code, message, details }. */
export function validationExceptionFactory(errors: ValidationError[]) {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: "Input tidak valid.",
    details: flatten(errors),
  });
}
