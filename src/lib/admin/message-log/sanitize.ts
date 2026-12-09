const ONE_TIME_LINK_PLACEHOLDER = "[one-time link hidden]";

export function redactMessageLinks(bodyText: string): string {
  return bodyText
    .replace(
      /\[[^\]]*\]\(https?:\/\/[^)]+\)/gi,
      ONE_TIME_LINK_PLACEHOLDER,
    )
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi, ONE_TIME_LINK_PLACEHOLDER);
}
