import prisma from "@/lib/prisma";

let cachedTheme: any = null;
let cachedThemeTimestamp = 0;

let cachedCategories: any[] | null = null;
let cachedCategoriesTimestamp = 0;

let cachedFooterPages: any[] | null = null;
let cachedFooterPagesTimestamp = 0;

let cachedSettingsByKey: Record<string, { value: string | null; ts: number }> = {};

const THEME_CACHE_TTL_MS = 15000; // 15 seconds cache

export function invalidateStorefrontCaches() {
  cachedTheme = null;
  cachedThemeTimestamp = 0;
  cachedCategories = null;
  cachedCategoriesTimestamp = 0;
  cachedFooterPages = null;
  cachedFooterPagesTimestamp = 0;
  cachedSettingsByKey = {};
}

export function invalidateStoreThemeCache() {
  invalidateStorefrontCaches();
}

export async function getCachedStoreTheme(): Promise<any> {
  const now = Date.now();
  if (cachedTheme !== null && now - cachedThemeTimestamp < THEME_CACHE_TTL_MS) {
    return cachedTheme;
  }

  try {
    const theme = await prisma.storeThemeSetting.findFirst();
    cachedTheme = theme;
    cachedThemeTimestamp = now;
    return theme;
  } catch (err) {
    return cachedTheme || null;
  }
}

export async function getCachedCategories(): Promise<any[]> {
  const now = Date.now();
  if (cachedCategories !== null && now - cachedCategoriesTimestamp < THEME_CACHE_TTL_MS) {
    return cachedCategories;
  }

  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        image: true,
        parentId: true,
        sortOrder: true,
        _count: { select: { products: true } },
      },
    });
    cachedCategories = categories;
    cachedCategoriesTimestamp = now;
    return categories;
  } catch (err) {
    return cachedCategories || [];
  }
}

export async function getCachedFooterPages(): Promise<any[]> {
  const now = Date.now();
  if (cachedFooterPages !== null && now - cachedFooterPagesTimestamp < THEME_CACHE_TTL_MS) {
    return cachedFooterPages;
  }

  try {
    const pages = await prisma.customPage.findMany({
      where: { status: "PUBLISHED", showInFooter: true },
      select: { id: true, title: true, slug: true },
      orderBy: { createdAt: "asc" },
    });
    cachedFooterPages = pages;
    cachedFooterPagesTimestamp = now;
    return pages;
  } catch (err) {
    return cachedFooterPages || [];
  }
}

export async function getCachedStoreSettingsMap(keys: string[]): Promise<Record<string, string | null>> {
  const now = Date.now();
  const result: Record<string, string | null> = {};
  const missingKeys: string[] = [];

  for (const key of keys) {
    const hit = cachedSettingsByKey[key];
    if (hit && now - hit.ts < THEME_CACHE_TTL_MS) {
      result[key] = hit.value;
    } else {
      missingKeys.push(key);
    }
  }

  if (missingKeys.length > 0) {
    try {
      const rows = await prisma.storeSetting.findMany({
        where: { key: { in: missingKeys } },
        select: { key: true, value: true },
      });
      const foundMap = new Map(rows.map((r) => [r.key, r.value]));
      for (const k of missingKeys) {
        const val = foundMap.has(k) ? (foundMap.get(k) ?? null) : null;
        cachedSettingsByKey[k] = { value: val, ts: now };
        result[k] = val;
      }
    } catch {
      for (const k of missingKeys) {
        result[k] = cachedSettingsByKey[k]?.value ?? null;
      }
    }
  }

  return result;
}
