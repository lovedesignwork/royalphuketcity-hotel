import type { MetadataRoute } from "next";
import { SITE_CONFIG, RESTAURANTS, PROMOTIONS } from "@/lib/constants";
import { ROOM_DETAILS } from "@/lib/room-data";
import { SEO_PAGE_SLUGS } from "@/lib/seo-pages-data";
import { WEDDING_TYPE_SLUGS } from "@/lib/wedding-types-data";
import { MICE_EVENT_TYPE_SLUGS } from "@/lib/mice-event-types-data";
import { THAI_INDEXABLE_PATHS } from "@/lib/seo-indexing";
import { localizeHref } from "@/lib/i18n/path";
import { getBlogPath } from "@/lib/blog-path";
import { getPublishedPostSitemapEntries } from "@/lib/blog";

// Refresh published posts without requiring a deployment after every article.
// Database publication must be discoverable without waiting for a rebuild.
export const dynamic = "force-dynamic";

const STATIC_PATHS = [
  "/",
  "/rooms-suites",
  "/promotions",
  "/dining",
  "/facilities",
  "/wedding-venues",
  "/meeting-events",
  "/contact",
  "/download-fact-sheets",
  "/artist",
  "/artist-story",
  "/royal-green",
  "/our-clients",
  "/sustainability",
  "/sustainability/activities",
  "/sustainability/cultural-historical",
  "/sustainability/michelin-restaurants",
  "/sustainability/natural-attractions",
  "/sustainability/transportation",
  "/blog",
  "/hotel-team",
  // Legal policy routes intentionally set noindex and stay out of the sitemap.
  "/accessibility",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [
    ...STATIC_PATHS,
    ...Object.keys(ROOM_DETAILS).map((slug) => `/rooms-suites/${slug}`),
    ...RESTAURANTS.map(({ slug }) => `/${slug}`),
    ...PROMOTIONS.map(({ slug }) => `/promotions/${slug}`),
    ...WEDDING_TYPE_SLUGS.map((slug) => `/wedding-venues/${slug}`),
    ...MICE_EVENT_TYPE_SLUGS.map((slug) => `/meeting-events/${slug}`),
    ...THAI_INDEXABLE_PATHS.map((path) => localizeHref(path, "th")),
    ...SEO_PAGE_SLUGS.map((slug) => `/${slug}`),
  ];

  const pages: MetadataRoute.Sitemap = [...new Set(paths)].map((path) => ({
    url: new URL(path, SITE_CONFIG.url).toString(),
  }));

  const posts = await getPublishedPostSitemapEntries();
  for (const post of posts) {
    // Slugs are a single path segment. Encoding also protects XML URL values.
    const url = new URL(getBlogPath(post.slug), SITE_CONFIG.url).toString();
    pages.push({ url });
  }

  // Static content has no editorial timestamps. Omitting lastmod is more
  // accurate than claiming every page changed whenever the sitemap is served.
  return [...new Map(pages.map((page) => [page.url, page])).values()];
}
