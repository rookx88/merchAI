import { Scenario, ScenarioEnum } from "../schemas/v1";
import { generateScenario } from "../scenarios/generator";
import { printJson, printJsonError } from "../utils/retailLoader";

export async function runSimulate(scenario: Scenario, outPath: string | undefined, pretty: boolean): Promise<void> {
  const scenarioResult = ScenarioEnum.safeParse(scenario);
  if (!scenarioResult.success) {
    printJsonError("Invalid scenario", [scenarioResult.error.issues[0].message], { scenario }, pretty);
    return;
  }

  const store = await generateScenario(scenarioResult.data, outPath);
  printJson({ scenario: scenarioResult.data, out: outPath ?? null, generated: store }, pretty);
}
