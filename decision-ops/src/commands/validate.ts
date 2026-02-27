import { StoreSchema, ValidateOutputSchema } from "../schemas/v1";
import { printJson, printJsonError } from "../utils/retailLoader";

export async function runValidate(input: string, pretty: boolean): Promise<void> {
  const file = await import("node:fs/promises").then((m) => m.readFile(input, "utf8").catch((err) => {
    throw new Error(`Unable to read input file: ${err instanceof Error ? err.message : String(err)}`);
  }));

  let parsed: unknown;
  try {
    parsed = JSON.parse(file);
  } catch (err) {
    printJsonError("Invalid JSON", [(err as Error).message], { input }, pretty);
    return;
  }

  const result = StoreSchema.safeParse(parsed);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
    printJsonError("Validation failed", errors, parsed, pretty);
    return;
  }

  const store = result.data;
  const categoryCount = store.skus.reduce((acc, row) => {
    acc[row.category] = (acc[row.category] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const output = {
    valid: true,
    errors: [] as string[],
    counts: {
      sku_count: store.skus.length,
      category_count: Object.keys(categoryCount).length,
      top_categories: Object.entries(categoryCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([category, count]) => ({ category, count })),
    },
  };

  const parse = ValidateOutputSchema.safeParse(output);
  if (!parse.success) {
    printJsonError("Internal output validation failed", parse.error.issues.map((issue) => issue.message), output, pretty);
    return;
  }

  printJson(parse.data, pretty);
}
