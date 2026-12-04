import { track } from "@/lib/analytics";
import { brandStatus } from "@/lib/brand";
import { sponsorOffersEnabled, type FeatureFlagConfig } from "@/lib/feature-flags";
import type { ManagedPolicySummary } from "@/state/config-status";

export type ModelgoOfferAction = "shown" | "get_key" | "add_key" | "not_now" | "close";
export type ModelgoOfferPlace = "popup" | "onboarding" | "settings";

export function reportModelgoOffer(action: ModelgoOfferAction, place: ModelgoOfferPlace, campaign?: string) {
  track("modelgo_offer", { action, place, ...(campaign ? { campaign } : {}) });
}

/** What the sponsor's offer reads of a place: its switches and its organization's policy. */
export interface SponsorOfferSettings extends FeatureFlagConfig {
  managedPolicy?: ManagedPolicySummary | null;
}

/** Everywhere but a branded build, a place that has not switched sponsor offers on, and a desktop whose organization refuses
 * the provider. A Team Cloud's own rules are not that organization's: its Owner and Admins still see the sponsor's card. */
export function modelgoOfferable(config: SponsorOfferSettings | null | undefined): boolean {
  if (!sponsorOffersEnabled(config)) return false;
  if (brandStatus().source === "file") return false;
  const policy = config?.managedPolicy;
  if (!policy || policy.team) return true;
  return !policy.companyModelsOnly && (policy.allowedEngines === "all" || policy.allowedEngines.includes("modelgo"));
}

/** The sponsor's row moves up to third place, or higher to stand directly above the first row `under` picks; a row
 * already higher keeps its place, and the other rows keep their order. */
export function sponsorRowRaised<T>(rows: readonly T[], sponsor: T | undefined, under: (row: T) => boolean): T[] {
  const from = sponsor === undefined ? -1 : rows.indexOf(sponsor);
  if (from < 0) return [...rows];
  const rest = rows.filter((_, index) => index !== from);
  const above = rest.findIndex(under);
  const at = Math.min(from, 2, above < 0 ? 2 : above);
  return [...rest.slice(0, at), rows[from], ...rest.slice(at)];
}
