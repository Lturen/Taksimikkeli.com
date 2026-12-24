import type { BlogPostLimits } from "../../domain/blog/BlogPost.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { Language } from "../../domain/shared/Language.js";
import { fail, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";

/** Postauksen syötetyt tiedot julkaistaessa ja muokattaessa. */
export interface BlogPostInput {
  title: string;
  content: string;
  language: Language;
  showAuthorName: boolean;
  imageAlt?: string | null;
  /** Uusi kuvatiedosto sellaisena kuin se lähetettiin. */
  image?: Uint8Array | null;
}

/** Postauksen rajat asetuksista (asetukset.md). */
export function blogPostLimits(settings: Settings): BlogPostLimits {
  return {
    titleMaxLength: settings.blogTitleMaxLength,
    contentMaxLength: settings.blogContentMaxLength,
    imageAltMaxLength: settings.imageAltMaxLength,
  };
}

/** Hylkäys: postausta ei ole (006 H11, H17). */
export function blogPostNotFound(): Result<never> {
  return fail(ruleViolation("BLOG_POST_NOT_FOUND", "Postausta ei löydy."));
}
