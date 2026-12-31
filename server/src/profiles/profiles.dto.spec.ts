import "reflect-metadata";
import { BadRequestException, ValidationPipe, type ArgumentMetadata } from "@nestjs/common";
import { validationExceptionFactory } from "../common/validation-exception.factory";
import { CreateProfileDto, UpdateProfileDto } from "./profiles.dto";

// Konfigurasi sama dengan configureApp().
const pipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
  exceptionFactory: validationExceptionFactory,
});

const asBody = (metatype: ArgumentMetadata["metatype"]): ArgumentMetadata => ({ type: "body", metatype });

async function rejectedFields(body: unknown, dto: ArgumentMetadata["metatype"]) {
  try {
    await pipe.transform(body, asBody(dto));
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    const response = (error as BadRequestException).getResponse() as { code: string; details: { field: string }[] };
    expect(response.code).toBe("VALIDATION_ERROR");
    return response.details.map((detail) => detail.field);
  }
  throw new Error("Input seharusnya ditolak.");
}

describe("CreateProfileDto", () => {
  it("merapikan nama dan platform", async () => {
    const result = await pipe.transform(
      { displayName: "  Raken   Gamer ", preferredPlatforms: [" Steam ", "gog"], maxPriceIdr: 200_000 },
      asBody(CreateProfileDto),
    );
    expect(result).toEqual({ displayName: "Raken Gamer", preferredPlatforms: ["steam", "gog"], maxPriceIdr: 200_000 });
  });

  it.each([
    [{}, "displayName"],
    [{ displayName: "R" }, "displayName"],
    [{ displayName: "x".repeat(41) }, "displayName"],
    [{ displayName: "<script>" }, "displayName"],
    [{ displayName: "Raken\u0000" }, "displayName"],
    [{ displayName: 123 }, "displayName"],
    [{ displayName: "Raken", preferredPlatforms: ["playstation"] }, "preferredPlatforms"],
    [{ displayName: "Raken", preferredPlatforms: ["steam", "steam"] }, "preferredPlatforms"],
    [{ displayName: "Raken", preferredPlatforms: "steam" }, "preferredPlatforms"],
    [{ displayName: "Raken", maxPriceIdr: 1500.5 }, "maxPriceIdr"],
    [{ displayName: "Raken", maxPriceIdr: 10 }, "maxPriceIdr"],
    [{ displayName: "Raken", maxPriceIdr: 100_000_000 }, "maxPriceIdr"],
  ])("menolak input tidak valid %j", async (body, field) => {
    await expect(rejectedFields(body, CreateProfileDto)).resolves.toContain(field);
  });

  it("menolak properti asing seperti userId", async () => {
    await expect(rejectedFields({ displayName: "Raken", userId: "lain" }, CreateProfileDto)).resolves.toContain("userId");
  });
});

describe("UpdateProfileDto", () => {
  it("mengizinkan perubahan sebagian dan null untuk batas harga", async () => {
    await expect(pipe.transform({ maxPriceIdr: null }, asBody(UpdateProfileDto))).resolves.toEqual({ maxPriceIdr: null });
    await expect(pipe.transform({ preferredPlatforms: [] }, asBody(UpdateProfileDto))).resolves.toEqual({ preferredPlatforms: [] });
  });

  it("menolak null untuk nama tampilan dan platform", async () => {
    await expect(rejectedFields({ displayName: null }, UpdateProfileDto)).resolves.toContain("displayName");
    await expect(rejectedFields({ preferredPlatforms: null }, UpdateProfileDto)).resolves.toContain("preferredPlatforms");
  });
});
