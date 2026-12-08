import type { OrganizationDetails } from "@/schema/organizationDetailsSchema";

function getVirksomhetsnavn({ orgName, orgNumber }: OrganizationDetails) {
  return orgName?.trim() || `arbeidsgiveren med org.nr. ${orgNumber}`;
}

/** Underenheter can share a name, so org.nr. tells them apart. */
export function getDistinctVirksomhetsnavn(
  organization: OrganizationDetails,
  organizations: readonly OrganizationDetails[],
): string {
  const name = getVirksomhetsnavn(organization);
  const sameName = organizations.filter(
    (other) => getVirksomhetsnavn(other) === name,
  );
  return sameName.length > 1
    ? `${name} (org.nr. ${organization.orgNumber})`
    : name;
}
