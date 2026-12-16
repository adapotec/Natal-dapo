import fs from "node:fs";
import path from "node:path";

const PORTAL_DIR = path.join(process.cwd(), "public", "portal");
const EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"] as const;

export interface PortalPhotosMap {
  hero: string | null;
  momento1: string | null;
  momento2: string | null;
  momento3: string | null;
  momento4: string | null;
  edicao2024: string | null;
  edicao2025: string | null;
  loginBg: string | null;
}

/**
 * Resolves real photographs placed inside `public/portal/` at request time
 * without triggering missing-asset 404 responses while slots remain empty.
 */
export function resolvePortalPhoto(baseName: string): string | null {
  try {
    for (const ext of EXTENSIONS) {
      const candidate = path.join(PORTAL_DIR, `${baseName}${ext}`);
      if (fs.existsSync(candidate)) {
        return `/portal/${baseName}${ext}`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getPortalPhotos(): PortalPhotosMap {
  const momento1 = resolvePortalPhoto("momento-1");
  const momento3 = resolvePortalPhoto("momento-3");
  return {
    hero: resolvePortalPhoto("hero"),
    momento1,
    momento2: resolvePortalPhoto("momento-2"),
    momento3,
    momento4: resolvePortalPhoto("momento-4"),
    edicao2024: resolvePortalPhoto("edicao-2024"),
    edicao2025: resolvePortalPhoto("edicao-2025"),
    loginBg: resolvePortalPhoto("login-bg") ?? momento3 ?? momento1,
  };
}
