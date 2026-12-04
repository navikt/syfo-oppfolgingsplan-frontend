import type { OrganizationDetails } from "@/schema/organizationDetailsSchema";

export function hasVirksomhetsnavn({ orgName }: OrganizationDetails): boolean {
  return Boolean(orgName?.trim());
}

export function getVirksomhetsnavn({
  orgName,
  orgNumber,
}: OrganizationDetails) {
  return orgName?.trim() || `arbeidsgiveren med org.nr. ${orgNumber}`;
}

/**
 * Names that tell the virksomheter apart. Underenheter can share a name, so
 * org.nr. is added when two of them would otherwise look the same.
 */
export function createDistinctVirksomhetsnavn(
  organizations: readonly OrganizationDetails[],
): (organization: OrganizationDetails) => string {
  const countByName = new Map<string, number>();
  for (const organization of organizations) {
    const name = getVirksomhetsnavn(organization);
    countByName.set(name, (countByName.get(name) ?? 0) + 1);
  }

  return (organization) => {
    const name = getVirksomhetsnavn(organization);
    return (countByName.get(name) ?? 0) > 1
      ? `${name} (org.nr. ${organization.orgNumber})`
      : name;
  };
}
