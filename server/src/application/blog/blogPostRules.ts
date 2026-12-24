import { imageFileName } from "../../domain/blog/Image.js";
import type { BlogPostLimits } from "../../domain/blog/BlogPost.js";
import type { BlogPostRepository } from "../../domain/ports/BlogPostRepository.js";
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

/** Ensimmäinen vapaa kuvan nimi annetusta numerosta alkaen (B11, A112). */
export async function freeImageFileName(
  posts: BlogPostRepository,
  slug: string,
  firstNumber: number,
): Promise<string> {
  let number = firstNumber;
  while (await posts.isImageFileNameTaken(imageFileName("blogi", slug, number))) number += 1;
  return imageFileName("blogi", slug, number);
}

/** Hylkäys: postausta ei ole (006 H11, H17). */
export function blogPostNotFound(): Result<never> {
  return fail(ruleViolation("BLOG_POST_NOT_FOUND", "Postausta ei löydy."));
}
