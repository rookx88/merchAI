import { Command } from "commander";
import { z } from "zod";
import { runPrioritizeFloor } from "../commands/prioritizeFloor";
import { runValidate } from "../commands/validate";
import { runSimulate } from "../commands/simulate";

const program = new Command();

program
  .name("retail-intel")
  .description("AI-native retail intelligence decision engine")
  .allowExcessArguments(false);

program
  .command("prioritize-floor")
  .description("Generate ranked recommendations and a feasible selected plan")
  .requiredOption("--input <path>", "Input store JSON")
  .option("--labor <minutes>", "Labor budget", (v) => Number(v))
  .option("--capacity <units>", "Units capacity budget", (v) => Number(v))
  .option("--mode <mode>", "balanced|margin|availability|labor", (value) => {
    const parsed = z.enum(["balanced", "margin", "availability", "labor"]).safeParse(value);
    if (!parsed.success) {
      throw new Error("--mode must be one of balanced|margin|availability|labor");
    }
    return parsed.data;
  }, "balanced")
  .option("--limit <number>", "Top-N recommendations", (value) => Number(value))
  .option("--pretty", "Pretty-print JSON", () => true)
  .action((opts) => runPrioritizeFloor({
    input: opts.input,
    labor: opts.labor,
    capacity: opts.capacity,
    mode: opts.mode,
    limit: opts.limit,
    pretty: !!opts.pretty,
  }));

program
  .command("validate")
  .description("Validate a store.json file")
  .requiredOption("--input <path>")
  .option("--pretty", "Pretty-print JSON", () => true)
  .action((opts) => runValidate(opts.input, !!opts.pretty));

program
  .command("simulate")
  .description("Generate deterministic store scenarios")
  .requiredOption("--scenario <name>", "small-store|big-box|seasonal")
  .option("--out <path>", "Optional output path for generated store.json")
  .option("--pretty", "Pretty-print JSON", () => true)
  .action((opts) => runSimulate(opts.scenario, opts.out, !!opts.pretty));

program.parseAsync(process.argv);
