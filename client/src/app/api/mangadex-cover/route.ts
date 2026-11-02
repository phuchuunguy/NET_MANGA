import { NextRequest } from "next/server";

const COVER_HOST = "https://uploads.mangadex.org/covers";
const VALID_PATH = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/i;
const CACHE_LIMIT = 120;

type CoverCacheEntry = {
  body: Uint8Array;
  contentType: string;
};

const coverCache = globalThis as typeof globalThis & {
  __netmangaCoverCache?: Map<string, CoverCacheEntry>;
};
coverCache.__netmangaCoverCache ??= new Map<string, CoverCacheEntry>();

export async function GET(request: NextRequest) {
  const coverPath = request.nextUrl.searchParams.get("path");
  if (!coverPath || !VALID_PATH.test(coverPath)) {
    return new Response("Invalid cover path", { status: 400 });
  }
  const size = request.nextUrl.searchParams.get("size") === "256" ? ".256.jpg" : "";
  const cacheKey = `${coverPath}${size}`;
  const cached = coverCache.__netmangaCoverCache?.get(cacheKey);
  if (cached) {
    return new Response(cached.body, {
      status: 200,
      headers: {
        "Content-Type": cached.contentType,
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        "X-Cover-Cache": "memory",
      },
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const upstream = await fetch(`${COVER_HOST}/${coverPath}${size}`, {
      headers: {
        Accept: "image/*",
        "User-Agent": "NetManga/1.0",
      },
      signal: controller.signal,
    });

    const contentType = upstream.headers.get("content-type");
    if (!upstream.ok || !contentType?.startsWith("image/")) {
      return new Response("Cover unavailable", { status: 502 });
    }

    const body = new Uint8Array(await upstream.arrayBuffer());
    const cache = coverCache.__netmangaCoverCache!;
    cache.set(cacheKey, { body, contentType });
    if (cache.size > CACHE_LIMIT) {
      cache.delete(cache.keys().next().value!);
    }

    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        "X-Cover-Cache": "miss",
      },
    });
  } catch {
    return new Response("Cover unavailable", { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
