# Feil i kall til server actions

Alle klientkall til server actions går gjennom `callServerAction`
(`src/ui-helpers/callServerAction.ts`). Når kallet kaster en feil, sender den
feilen til Faro. Feil som actionen returnerer på vanlig måte, for eksempel når
backend svarer med 500, sendes ikke til Faro. Dem logger serveren allerede.
Hva brukeren ser, avhenger av typen feil:

- **Feil i overføringen** (`network` og `unexpected_response`): kallet
  feiler før koden vår svarer, for eksempel ved 403 eller 502 fra
  lastbalanseren eller brudd i nettverket. Brukeren får en melding der hen er,
  i stedet for feilsiden. Utkast og annet som allerede er lagret, blir
  liggende. Meldingen er:

  > Vi fikk ikke kontakt med tjenesten, så handlingen ble kanskje ikke
  > fullført. Sjekk nettverket ditt og prøv igjen.

- **Feil på serveren** (`server_error`) og **ukjent action** (`unrecognized_action`,
  for eksempel etter en deploy): brukeren får feilsiden som før.
- **Redirect og notFound** fra en action slippes gjennom uendret og logges ikke.

Etter en feilet lagring av utkast lagrer vi på nytt ved neste forsøk, også
om brukeren har endret tilbake til verdiene som sist ble lagret. Den feilede
lagringen kan ha nådd backend.

## Feil i Faro

Hver feil sendes én gang til Faro som en exception med `type=server_action_failed`
og meldingen `Server action failed: <action> (<error_kind>)`. Konteksten inneholder
bare disse feltene:

| Felt            | Innhold                                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `action`        | Operasjonen, for eksempel `oppfolgingsplan_ferdigstilling` eller `oppfolgingsplan_utkast_save`                                              |
| `route_id`      | Normalisert side der kallet startet, for eksempel `/syk/oppfolgingsplan/{narmesteLederId}/ny-plan`                                          |
| `http_status`   | Status nettleseren fikk, eller `unknown` når nettleseren ikke gir den (Safari gir `0`) eller vi ikke kan avgjøre hvilket kall den hører til |
| `payload_bytes` | Omtrentlig størrelse på argumentene i byte                                                                                                  |
| `online`        | `navigator.onLine`                                                                                                                          |
| `error_kind`    | `network`, `unrecognized_action`, `server_error` eller `unexpected_response`                                                                |
| `error_name`    | Klassenavnet til feilen, for eksempel `Error` eller `TypeError`, ellers `other`                                                             |
| `error_message` | Kjent fast tekst fra Next, React eller nettleseren, ellers `other`                                                                          |
| `digest`        | Bare for `server_error`: kobler feilen til serverloggen                                                                                     |

Vi sender aldri argumentene til actionen, tekst fra planen, navn,
fødselsnummer, ID-er eller tokens. Feilmeldinger kan inneholde teksten i et
svar fra serveren, så bare kjente faste tekster sendes.

HTTP-statusen er et beste anslag. Et sekund etter feilen leser vi
`PerformanceResourceTiming.responseStatus` for `fetch` mot samme sti som siden
som startet etter at kallet startet og før det feilet. Statusen sendes bare
hvis det er nøyaktig én slik forespørsel, og ingen andre kall var i gang
samtidig. Ellers blir den `unknown`, for eksempel når planen deles med
fastlege og Nav samtidig. Resource Timing viser verken metode eller hvilket
kall en forespørsel hører til, så vi heller sender `unknown` enn en status som
kan høre til et annet kall.

Faro sender feilen med et begrenset antall nye forsøk. Hvis nettverket er
borte lenger enn det, kan feilen gå tapt. Tallene i Grafana er derfor et
minimum, særlig for `network`.

## Feilsiden

Når feilsiden (`error.tsx`) vises, sender den hendelsen `error_boundary`
(domene `oppfolgingsplan`) med `route_id`, `error_name` og `digest`. Selve feilen
rapporteres allerede av Faro gjennom `console.error`, så vi sender den ikke en
gang til.

## Serverloggen

`onRequestError` i `src/instrumentation.ts` logger feil fra rendering og server
actions med `event_type=server_request_failed`, `route_path`, `route_type`,
`render_source`, `method`, `digest` og `error_name`. Sti, headere og
feilmelding logges ikke. Det gjelder også action-ID-en i `next-action`, fordi
klienten setter den. Next logger selve feilen, og `digest` kobler linjene
sammen med Faro-feilen, som har navnet på actionen. Ukjent `method` blir
`other`, og en `digest` med feil form utelates.

## Spørringer i Grafana

Feil i kall til server actions, fordelt på action og HTTP-status:

```logql
sum by (context_action, context_http_status) (
  count_over_time(
    {app_name="syfo-oppfolgingsplan-frontend", kind="exception"}
      | logfmt
      | type="server_action_failed"
    [1h]
  )
)
```

Feilsiden vist:

```logql
{app_name="syfo-oppfolgingsplan-frontend", kind="event"}
  | logfmt
  | event_name="error_boundary"
```

Feil på serveren:

```logql
{service_name="syfo-oppfolgingsplan-frontend"}
  | json
  | event_type="server_request_failed"
```

Feltnavnene over følger Faro sitt logfmt-format, der kontekst har prefikset
`context_`. Kontroller at de stemmer i dev før varslingen settes opp.

## Varsling

Varslingen settes opp manuelt i Grafana, fordi den bygger på Faro-data i Loki
og ikke kan settes opp fra dette repoet.

- Spørring: den første spørringen over, med vindu på 1 time.
- Terskel: varsle når én kombinasjon av action og status har minst 5 feil i
  løpet av 1 time. Før endringen var det om lag 4 slike sesjoner i døgnet,
  så terskelen fanger opp en økning uten å varsle på enkeltfeil. Juster den
  når vi har sett et normalnivå.
- Etiketter: `action` og `http_status` fra `context_action` og
  `context_http_status`, slik at varselet viser hvilken action og status som
  feiler.
- Ta med i varselet at `http_status=unknown` betyr ett av to: Nettleseren ga
  ikke statusen, ofte i Safari eller ved nettverksfeil. Eller vi kunne ikke
  avgjøre hvilket kall statusen hørte til, for eksempel når to kall var i gang
  samtidig.
