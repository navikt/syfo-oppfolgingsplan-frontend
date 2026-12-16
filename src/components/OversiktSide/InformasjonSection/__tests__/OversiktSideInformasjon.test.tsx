import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { render } from "@/test/test-utils";
import OversiktSideInformasjon from "../OversiktSideInformasjon";
import OversiktSideIntroduksjon from "../OversiktSideIntroduksjon";

describe("OversiktSideInformasjon", () => {
  afterEach(() => {
    cleanup();
  });

  test("viser veiledningsteksten fra Figma", () => {
    render(
      <>
        <OversiktSideIntroduksjon />
        <OversiktSideInformasjon />
      </>,
    );

    expect(
      screen.getByText(
        "En god oppfølgingsplan gir dere felles retning og gjør det lettere å finne tilpasninger som fungerer.",
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Samarbeid med den ansatte" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent ===
            "Det beste er at du og den ansatte lager en oppfølgingsplan sammen. Du har ansvaret samtidig som den ansatte også har et eget ansvar til å bidra. Bruk samtaleguiden (åpner i ny fane) for å få gode tips og veiledning til samtalen med den ansatte.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /samtaleguiden/i }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Bli enige om hvordan dere skal ha kontakt underveis",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Dere trenger ikke finne den perfekte løsningen med en gang. Ha dialog om hva som fungerer. Jevn kontakt har vist seg å bidra til at det blir lettere å komme tilbake i jobb.",
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Del planen med fastlegen og Nav" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Del planen med fastlegen innen 4 uker. Du kan dele den med Nav når som helst i forløpet. Hensikten er å gi et bilde av arbeidssituasjonen til den som er sykmeldt.",
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Oppdater planen underveis" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Situasjonen til den som er sykmeldt kan endre seg og det kan planen også. Husk å oppdatere planen når det skjer endringer i sykefraværet.",
      ),
    ).toBeInTheDocument();

    expect(
      screen.queryByText("Hjelp til å lage og bruke oppfølgingsplaner"),
    ).not.toBeInTheDocument();
  });
});
