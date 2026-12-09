export function isProfileEmail(value: string) {
  return /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value);
}

export function isProfileLink(value: string) {
  return URL.canParse(value) && new URL(value).protocol === "https:";
}
