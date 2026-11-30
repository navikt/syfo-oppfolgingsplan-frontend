export const DEMO_SCENARIO_COOKIE = "demo-scenario";
export const DEMO_TILTAKSPAKKE_VARIANT_COOKIE = "demo-tiltakspakke-variant";
export const DEMO_FORESPORSEL_OM_PLAN_COOKIE = "demo-foresporsel-om-plan";

const VALID_SCENARIOS = [
  "tom",
  "aktiv-og-tidligere",
  "aktiv-utkast-og-tidligere",
  "unntak-meldt",
] as const;

export type DemoScenario = (typeof VALID_SCENARIOS)[number];

export const DEFAULT_DEMO_SCENARIO: DemoScenario = "aktiv-og-tidligere";

export function parseDemoScenario(
  value: string | string[] | undefined,
): DemoScenario {
  if (
    typeof value === "string" &&
    (VALID_SCENARIOS as readonly string[]).includes(value)
  ) {
    return value as DemoScenario;
  }
  return DEFAULT_DEMO_SCENARIO;
}

const VALID_TILTAKSPAKKE_VARIANTS = ["standard", "tiltakspakke-2"] as const;

export type DemoTiltakspakkeVariant =
  (typeof VALID_TILTAKSPAKKE_VARIANTS)[number];

export const DEFAULT_DEMO_TILTAKSPAKKE_VARIANT: DemoTiltakspakkeVariant =
  "standard";

export function parseDemoTiltakspakkeVariant(
  value: string | string[] | undefined,
): DemoTiltakspakkeVariant {
  if (
    typeof value === "string" &&
    (VALID_TILTAKSPAKKE_VARIANTS as readonly string[]).includes(value)
  ) {
    return value as DemoTiltakspakkeVariant;
  }
  return DEFAULT_DEMO_TILTAKSPAKKE_VARIANT;
}

export type DemoScenarioOption = {
  value: DemoScenario;
  label: string;
};

export function resolveDemoScenario(
  scenarios: readonly DemoScenarioOption[],
  scenario: DemoScenario,
): DemoScenario {
  if (scenarios.some((option) => option.value === scenario)) {
    return scenario;
  }

  return (
    scenarios.find((option) => option.value === DEFAULT_DEMO_SCENARIO)?.value ??
    scenarios[0]?.value ??
    DEFAULT_DEMO_SCENARIO
  );
}

export const DEMO_TILTAKSPAKKE_VARIANT_OPTIONS = [
  { value: "standard", label: "Standard" },
  { value: "tiltakspakke-2", label: "Tiltakspakke 2" },
] as const satisfies readonly {
  value: DemoTiltakspakkeVariant;
  label: string;
}[];

export const AG_SCENARIO_OPTIONS: DemoScenarioOption[] = [
  { value: "tom", label: "Tom" },
  { value: "aktiv-og-tidligere", label: "Aktiv plan + tidligere planer" },
  {
    value: "aktiv-utkast-og-tidligere",
    label: "Aktiv plan, utkast + tidligere planer",
  },
  { value: "unntak-meldt", label: "Unntak meldt (plan ikke aktuell nå)" },
];

export const SM_SCENARIO_OPTIONS: DemoScenarioOption[] = [
  { value: "tom", label: "Tom" },
  { value: "aktiv-og-tidligere", label: "Aktiv plan + tidligere planer" },
  { value: "unntak-meldt", label: "Unntak meldt (plan ikke aktuell nå)" },
];
