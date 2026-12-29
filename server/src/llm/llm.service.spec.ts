import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { IsString, MaxLength } from "class-validator";
import { LlmService } from "./llm.service";

class SummaryDto {
  @IsString()
  @MaxLength(20)
  summary!: string;
}

const request = {
  userId: "user-a",
  name: "ringkasan",
  instructions: "Ringkas data.",
  data: { title: "Game Demo" },
  schema: {
    type: "object",
    properties: { summary: { type: "string" } },
    required: ["summary"],
    additionalProperties: false,
  },
  output: SummaryDto,
};

function reply(content: unknown, finish_reason = "stop") {
  return Response.json({ choices: [{ finish_reason, message: { content } }] });
}

describe("LlmService", () => {
  const originalEnv = process.env;
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let llm: LlmService;

  beforeEach(() => {
    process.env = { ...originalEnv, GROQ_API_KEY: "kunci-uji" };
    delete process.env.GROQ_MODEL;
    delete process.env.LLM_REQUESTS_PER_HOUR;
    fetchMock = jest.spyOn(globalThis, "fetch")
      .mockImplementation(async () => reply('{"summary":"Siap"}'));
    jest.spyOn(Logger.prototype, "warn").mockImplementation();
    llm = new LlmService();
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("mengembalikan keluaran valid dan tidak mengirim ID akun", async () => {
    process.env.GROQ_MODEL = "model-uji";
    const result = await llm.generate(request);

    expect(result).toBeInstanceOf(SummaryDto);
    expect(result.summary).toBe("Siap");

    const init = fetchMock.mock.calls[0][1]!;
    const body = JSON.parse(init.body as string);
    expect(init.headers).toMatchObject({ Authorization: "Bearer kunci-uji" });
    expect(body.model).toBe("model-uji");
    expect(body.messages[1].content).toBe('{"title":"Game Demo"}');
    expect(body.response_format.json_schema).toEqual({
      name: "ringkasan", strict: true, schema: request.schema,
    });
    expect(init.body).not.toContain("user-a");
  });

  it("menghasilkan 503 tanpa API key dan tidak memanggil provider", async () => {
    delete process.env.GROQ_API_KEY;
    await expect(llm.generate(request)).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("menolak data yang terlalu besar sebelum memanggil provider", async () => {
    await expect(llm.generate({ ...request, data: "x".repeat(12001) })).rejects.toThrow("12000");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["bukan JSON", "halo"],
    ["bukan object", "[]"],
    ["field hilang", "{}"],
    ["tipe salah", '{"summary":1}'],
    ["terlalu panjang", JSON.stringify({ summary: "x".repeat(21) })],
    ["field asing", '{"summary":"Siap","url":"https://contoh.test"}'],
    ["kosong", null],
  ])("menghasilkan 502 saat keluaran %s", async (_, content) => {
    fetchMock.mockResolvedValue(reply(content));
    await expect(llm.generate(request)).rejects.toMatchObject({ status: 502 });
  });

  it("menghasilkan 502 saat keluaran terpotong", async () => {
    fetchMock.mockResolvedValue(reply('{"summary":"Siap"}', "length"));
    await expect(llm.generate(request)).rejects.toMatchObject({ status: 502 });
  });

  it.each([[400, 502], [401, 502], [500, 502], [429, 503]])(
    "mengubah HTTP %i dari provider menjadi %i",
    async (upstream, expected) => {
      fetchMock.mockResolvedValue(new Response("detail provider", { status: upstream }));
      const error = await llm.generate(request).catch((reason) => reason);
      expect(error.getStatus()).toBe(expected);
      expect(error.message).not.toContain("detail provider");
    },
  );

  it.each([
    ["timeout", new DOMException("habis", "TimeoutError"), 504],
    ["gangguan jaringan", new TypeError("fetch failed"), 502],
  ])("menangani %s", async (_, error, status) => {
    fetchMock.mockRejectedValue(error);
    await expect(llm.generate(request)).rejects.toMatchObject({ status });
  });

  it("membatasi permintaan per akun dan membukanya lagi setelah satu jam", async () => {
    process.env.LLM_REQUESTS_PER_HOUR = "2";
    jest.useFakeTimers({ now: 0 });

    await llm.generate(request);
    await llm.generate(request);
    await expect(llm.generate(request)).rejects.toMatchObject({ status: 429 });
    await expect(llm.generate({ ...request, userId: "user-b" })).resolves.toBeDefined();
    expect(fetchMock).toHaveBeenCalledTimes(3);

    jest.setSystemTime(60 * 60 * 1000);
    await expect(llm.generate(request)).resolves.toBeDefined();
  });
});
