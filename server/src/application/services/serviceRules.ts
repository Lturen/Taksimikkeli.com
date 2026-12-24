import type { Settings } from "../../domain/ports/Settings.js";
import type { ServiceOfferingLimits } from "../../domain/services/ServiceOffering.js";
import type { LocalizedTextInput } from "../../domain/shared/LocalizedText.js";
import { fail, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";

/** Palvelun syötetyt tiedot lisättäessä ja muokattaessa. */
export interface ServiceInput {
  title: LocalizedTextInput;
  description: LocalizedTextInput;
  visible: boolean;
  imageAlt?: LocalizedTextInput | null;
  /** Uusi kuvatiedosto sellaisena kuin se lähetettiin. */
  image?: Uint8Array | null;
}

/** Palvelun rajat asetuksista (asetukset.md). */
export function serviceLimits(settings: Settings): ServiceOfferingLimits {
  return {
    titleMaxLength: settings.serviceTitleMaxLength,
    descriptionMaxLength: settings.serviceDescriptionMaxLength,
    imageAltMaxLength: settings.imageAltMaxLength,
  };
}

/** Hylkäys: palvelua ei ole tai se ei ole näkyvissä kävijälle (007 H9, H10). */
export function serviceNotFound(): Result<never> {
  return fail(ruleViolation("SERVICE_NOT_FOUND", "Palvelua ei löydy."));
}
