import { NextRequest } from "next/server";

const API_BASE = "https://api.mangadex.org";
const API_CACHE_LIMIT = 200;
const apiCache = globalThis as typeof globalThis & {
  __netmangaApiCache?: Map<string, { body: string; contentType: string; status: number; expiresAt: number }>;
};
apiCache.__netmangaApiCache ??= new Map();

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const endpoint = searchParams.get("endpoint");

  const allowedEndpoint = /^(manga(?:\/[0-9a-f-]{36}(?:\/feed)?)?|manga\/tag|chapter\/[0-9a-f-]{36}|at-home\/server\/[0-9a-f-]{36})$/i;
  if (!endpoint || !allowedEndpoint.test(endpoint)) {
    return Response.json({ error: "Invalid MangaDex endpoint" }, { status: 400 });
  }

  const upstreamUrl = new URL(`${API_BASE}/${endpoint}`);
  const params = new URLSearchParams(searchParams);
  params.delete("endpoint");
  upstreamUrl.search = params.toString();
  const cacheKey = upstreamUrl.toString();
  const cached = apiCache.__netmangaApiCache?.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return new Response(cached.body, {
      status: cached.status,
      headers: {
        "Content-Type": cached.contentType,
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        "X-MangaDex-Cache": "memory",
      },
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        Accept: "application/json",
        "User-Agent": "NetManga/1.0",
      },
      signal: controller.signal,
      next: { revalidate: 300 },
    });
    const text = await upstream.text();
    const cache = apiCache.__netmangaApiCache!;
    if (upstream.ok && text.length < 2_000_000) {
      cache.set(cacheKey, {
        body: text,
        contentType: upstream.headers.get("content-type") ?? "application/json",
        status: upstream.status,
        expiresAt: Date.now() + 300_000,
      });
      if (cache.size > API_CACHE_LIMIT) {
        cache.delete(cache.keys().next().value!);
      }
    }

    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("MangaDex request failed:", error);
    return Response.json(
      {
        error: "MangaDex is temporarily unavailable",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
