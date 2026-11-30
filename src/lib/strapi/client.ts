import type {
  StrapiArticle,
  StrapiArticleSummary,
  StrapiProject,
  ProjectStatus,
  StrapiLandingPage,
  StrapiSocialLink,
  StrapiListResponse,
  StrapiSingleResponse,
  LocalizedSlugRecord,
  Locale,
} from "./types"

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337"
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN || ""

interface FetchOptions {
  next?: { revalidate?: number; tags?: string[] }
  cache?: RequestCache
}

export class StrapiHttpError extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
    statusText: string,
  ) {
    super(`Strapi fetch failed: ${status} ${statusText} — ${url}`)
    this.name = "StrapiHttpError"
  }
}

async function strapiFetch<T>(
  path: string,
  options: FetchOptions = {},
): Promise<T> {
  const url = `${STRAPI_URL}/api${path}`

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  }
  if (STRAPI_TOKEN) headers.Authorization = `Bearer ${STRAPI_TOKEN}`

  const res = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(8_000),
    next: options.next ?? { revalidate: 60 }, // ISR: 60s default
    cache: options.cache,
  })

  if (!res.ok) {
    throw new StrapiHttpError(res.status, url, res.statusText)
  }

  return res.json()
}

/**
 * Absolute URL for Strapi media (handles relative URLs from Strapi).
 */
export function strapiMediaUrl(url: string | undefined | null): string | null {
  if (!url) return null
  if (url.startsWith("http")) return url
  if (url.startsWith("/mock/") || !process.env.NEXT_PUBLIC_STRAPI_URL)
    return url
  return `${STRAPI_URL}${url}`
}

// --- Article queries ---

export async function getArticles(
  locale: Locale = "en",
  options?: { limit?: number; featured?: boolean },
): Promise<StrapiArticleSummary[]> {
  const params = new URLSearchParams({
    locale,
    "sort[0]": "publishedAt:desc",
    "fields[0]": "documentId",
    "fields[1]": "slug",
    "fields[2]": "title",
    "fields[3]": "excerpt",
    "fields[4]": "publishedAt",
    "fields[5]": "updatedAt",
    "fields[6]": "locale",
    "fields[7]": "featured",
    "fields[8]": "entryNumber",
    "populate[cover]": "true",
    "populate[tags]": "true",
    "populate[author][populate]": "avatar",
  })
  if (options?.limit) params.set("pagination[limit]", String(options.limit))
  if (options?.featured) params.set("filters[featured][$eq]", "true")

  const res = await strapiFetch<StrapiListResponse<StrapiArticleSummary>>(
    `/articles?${params.toString()}`,
    { next: { revalidate: 60, tags: ["articles"] } },
  )
  return res.data
}

export async function getArticleBySlug(
  slug: string,
  locale: Locale = "en",
): Promise<StrapiArticle | null> {
  const params = new URLSearchParams({
    locale,
    "filters[slug][$eq]": slug,
    "populate[cover]": "true",
    "populate[tags]": "true",
    "populate[author][populate]": "avatar",
    "populate[localizations]": "true",
  })

  const res = await strapiFetch<StrapiListResponse<StrapiArticle>>(
    `/articles?${params.toString()}`,
    { next: { revalidate: 60, tags: [`article:${slug}`] } },
  )
  return res.data[0] ?? null
}

export async function getRelatedArticles(
  currentSlug: string,
  tagIds: number[],
  locale: Locale = "en",
  limit = 3,
): Promise<StrapiArticleSummary[]> {
  if (!tagIds.length) return []

  const params = new URLSearchParams({
    locale,
    "sort[0]": "publishedAt:desc",
    "populate[cover]": "true",
    "populate[tags]": "true",
    "fields[0]": "documentId",
    "fields[1]": "slug",
    "fields[2]": "title",
    "fields[3]": "excerpt",
    "fields[4]": "publishedAt",
    "fields[5]": "updatedAt",
    "fields[6]": "locale",
    "fields[7]": "featured",
    "fields[8]": "entryNumber",
    "filters[slug][$ne]": currentSlug,
    "pagination[limit]": String(limit),
  })
  tagIds.forEach((id, i) => {
    params.set(`filters[tags][id][$in][${i}]`, String(id))
  })

  const res = await strapiFetch<StrapiListResponse<StrapiArticleSummary>>(
    `/articles?${params.toString()}`,
    { next: { revalidate: 300 } },
  )
  return res.data
}

// --- Project queries ---

type StrapiProjectRecord = Omit<StrapiProject, "status"> & {
  projectStatus: ProjectStatus
}

function normalizeProject(record: StrapiProjectRecord): StrapiProject {
  const { projectStatus, ...project } = record
  return { ...project, status: projectStatus }
}

async function optionalProjectRead<T>(
  read: () => Promise<T>,
  emptyValue: T,
): Promise<T> {
  try {
    return await read()
  } catch (error) {
    if (!(error instanceof StrapiHttpError) || error.status !== 404) throw error
    console.warn(
      "[strapi] projects collection unavailable (404); returning an empty result",
    )
    return emptyValue
  }
}

export async function getProjects(
  locale: Locale = "en",
  options?: { limit?: number; featured?: boolean },
): Promise<StrapiProject[]> {
  const params = new URLSearchParams({
    locale,
    "sort[0]": "order:asc",
    "populate[cover]": "true",
  })
  if (options?.limit != null)
    params.set("pagination[limit]", String(options.limit))
  if (options?.featured) params.set("filters[featured][$eq]", "true")

  return optionalProjectRead(async () => {
    const res = await strapiFetch<StrapiListResponse<StrapiProjectRecord>>(
      `/projects?${params.toString()}`,
      { next: { revalidate: 60, tags: ["projects"] } },
    )
    return res.data.map(normalizeProject)
  }, [])
}

export async function getProjectBySlug(
  slug: string,
  locale: Locale = "en",
): Promise<StrapiProject | null> {
  const params = new URLSearchParams({
    locale,
    "filters[slug][$eq]": slug,
    "populate[cover]": "true",
    "populate[gallery]": "true",
    "populate[localizations]": "true",
  })

  return optionalProjectRead(async () => {
    const res = await strapiFetch<StrapiListResponse<StrapiProjectRecord>>(
      `/projects?${params.toString()}`,
      { next: { revalidate: 60, tags: [`project:${slug}`] } },
    )
    const project = res.data[0]
    return project ? normalizeProject(project) : null
  }, null)
}

// --- Landing page queries ---

export async function getLandingPage(
  locale: Locale = "en",
): Promise<StrapiLandingPage> {
  const params = new URLSearchParams({
    locale,
    "populate[sections]": "true",
    "populate[journalEmpty]": "true",
    "populate[avatar]": "true",
    "populate[seo][populate]": "ogImage",
  })

  const res = await strapiFetch<StrapiSingleResponse<StrapiLandingPage>>(
    `/landing-page?${params.toString()}`,
    { next: { revalidate: 60, tags: ["landing-page"] } },
  )
  return res.data
}

export async function getSocialLinks(): Promise<StrapiSocialLink[]> {
  const params = new URLSearchParams({
    "filters[enabled][$eq]": "true",
    "sort[0]": "order:asc",
    "pagination[limit]": "50",
  })

  const res = await strapiFetch<StrapiListResponse<StrapiSocialLink>>(
    `/social-links?${params.toString()}`,
    { next: { revalidate: 300, tags: ["social-links"] } },
  )
  return res.data
}

interface LocalizedSlugPayload {
  documentId: string
  slug: string
  localizations?: Array<{ locale: Locale; slug: string }>
}

async function getAllLocalizedSlugs(
  collection: "articles" | "projects",
): Promise<LocalizedSlugRecord[]> {
  const result: LocalizedSlugRecord[] = []

  for (const locale of ["en", "id"] as Locale[]) {
    const params = new URLSearchParams({
      locale,
      "fields[0]": "documentId",
      "fields[1]": "slug",
      "populate[localizations][fields][0]": "locale",
      "populate[localizations][fields][1]": "slug",
      "pagination[limit]": "1000",
    })
    const res = await strapiFetch<StrapiListResponse<LocalizedSlugPayload>>(
      `/${collection}?${params.toString()}`,
      { next: { revalidate: 300 } },
    )
    res.data.forEach((record) =>
      result.push({
        documentId: record.documentId,
        locale,
        slug: record.slug,
        localizations: (record.localizations ?? []).map(
          ({ locale: localizationLocale, slug }) => ({
            locale: localizationLocale,
            slug,
          }),
        ),
      }),
    )
  }

  return result
}

export async function getAllSlugs(): Promise<LocalizedSlugRecord[]> {
  return getAllLocalizedSlugs("articles")
}

export async function getAllProjectSlugs(): Promise<LocalizedSlugRecord[]> {
  return optionalProjectRead(() => getAllLocalizedSlugs("projects"), [])
}
