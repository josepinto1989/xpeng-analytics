// Fail closed for preview builds, forks and misplaced production bundles.
// The production names are also the v2.8 upgrade contract.
export function isProduction(channel, location) {
  if (channel !== "production") return false;
  const { origin, hostname, pathname } = location;
  if (origin === "https://josepinto1989.github.io") return pathname.startsWith("/xpeng-analytics/");
  return ["localhost", "127.0.0.1", "[::1]"].includes(hostname)
    && !/stag(e|ing)|beta/i.test(pathname);
}

// Node unit tests have no Vite environment or browser storage.
export const staging = typeof window !== "undefined" && !isProduction(import.meta.env?.VITE_RELEASE_CHANNEL, globalThis.location);
export const storageKey = (name) => staging ? 'staging.' + name : name;
