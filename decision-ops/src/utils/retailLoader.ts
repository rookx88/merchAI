import fs from "node:fs/promises";
import path from "node:path";
import { Store, StoreSchema } from "../schemas/v1";

export async function loadStoreJson(filePath: string): Promise<Store> {
  const absolute = path.resolve(process.cwd(), filePath);
  const raw = await fs.readFile(absolute, "utf8");
  const parsed = JSON.parse(raw);
  const parsedStore = StoreSchema.parse(parsed);
  return parsedStore;
}

export function envelope(data: unknown, pretty = false): string {
  const envelope = {
    schema_version: "v1" as const,
    generated_at: new Date().toISOString(),
    data,
  };

  return JSON.stringify(envelope, null, pretty ? 2 : undefined);
}

export function printJson(value: unknown, pretty = false): void {
  process.stdout.write(envelope(value, pretty));
}

export function printJsonError(message: string, errors: string[], data: unknown, pretty = false): never {
  const err = {
    schema_version: "v1" as const,
    generated_at: new Date().toISOString(),
    data: {
      error: true,
      message,
      errors,
      details: data,
    },
  };
  process.stderr.write(JSON.stringify(err, null, pretty ? 2 : undefined));
  process.exit(1);
}
