import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  sanityClient, PROPERTY_BY_SLUG_QUERY, PROPERTY_LOCALIZED_SLUGS_QUERY, PROPERTIES_QUERY, urlForImage,
} from "@/lib/sanity";
import { buildMetadata } from "@/lib/metadata";
import { localizedUrl } from "@/lib/site";
import { localizedField, localizedSlug, type Translations } from "@/lib/utils";
import { breadcrumbSchema, realEstateListingSchema } from "@/lib/schema";
import { routing } from "@/i18n/routing";
import JsonLd from "@/components/JsonLd";
import PropertyDetail from "@/components/sections/PropertyDetail";
import type { ListingProperty } from "@/lib/demo-listings";
import PageTransition from "@/components/ui/PageTransition";
import type { Metadata } from "next";

export const revalidate = 60;
// Only real (Sanity) listings exist: anything else is a 404, not a demo page.
export const dynamicParams = true;

interface Props {
  params: Promise<{ slug: string; locale: string }>;
}

interface LocalizedSlugRow {
  slug: string;
  translations?: Pick<Translations, "slug_es" | "slug_fr" | "slug_ca">;
}

export async function generateStaticParams() {
  const rows = await sanityClient
    .fetch<LocalizedSlugRow[]>(PROPERTY_LOCALIZED_SLUGS_QUERY)
    .catch(() => [] as LocalizedSlugRow[]);

  return routing.locales.flatMap((locale) =>
    rows.map((row) => ({ locale, slug: localizedSlug(row.slug, locale, row.translations) }))
  );
}

async function getProperty(slug: string): Promise<ListingProperty | null> {
  return sanityClient.fetch<ListingProperty | null>(PROPERTY_BY_SLUG_QUERY, { slug }).catch(() => null);
}

/** Other real listings with the same status, newest first. */
async function getSimilar(property: ListingProperty): Promise<ListingProperty[]> {
  const all = await sanityClient.fetch<ListingProperty[]>(PROPERTIES_QUERY).catch(() => []);
  return (all ?? []).filter((p) => p._id !== property._id && p.status === property.status).slice(0, 3);
}

/** Every locale's path for this property — used for hreflang and to
 *  canonicalize to the correct translated slug for the requested locale. */
function buildLocalizedPaths(property: ListingProperty): Record<string, string> {
  return Object.fromEntries(
    routing.locales.map((l) => [l, `/listings/${localizedSlug(property.slug.current, l, property.translations)}`])
  );
}

/** Cuts text to at most `max` characters on a word boundary. */
function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, clean.lastIndexOf(" ", max - 1)).replace(/[,;:.\s—-]+$/, "") + "…";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const property = await getProperty(slug);

  if (!property) return { title: "Property Not Found", robots: { index: false } };

  const t = await getTranslations({ locale, namespace: "property" });
  const title = localizedField(property.title, "title", locale, property.translations);
  const seo = property.seo;
  const image = seo?.ogImage
    ? urlForImage(seo.ogImage).width(1200).height(630).url()
    : property.mainImage
    ? urlForImage(property.mainImage).width(1200).height(630).url()
    : property.image;

  const localizedPaths = buildLocalizedPaths(property);

  // "4 habitacions · 4 banys · 200 m² — Les Salines, Ordino. <description…>",
  // in the page's language, skipping any field that isn't filled in.
  const facts = [
    property.bedrooms != null && property.bathrooms != null
      ? t("meta_facts", { beds: property.bedrooms, baths: property.bathrooms })
      : null,
    property.sqft ? `${property.sqft.toLocaleString("en-US")} m²` : null,
  ].filter(Boolean).join(" · ");
  const lead = [facts, property.location].filter(Boolean).join(" — ");
  const body = localizedField(property.description, "description", locale, property.translations);
  const description = truncate([lead && `${lead}.`, body].filter(Boolean).join(" "), 160);

  return buildMetadata({
    locale,
    path: localizedPaths[locale],
    localizedPaths,
    title: seo?.metaTitle || `${title} | The Sweet Home Co.`,
    description: seo?.metaDescription || description,
    image,
    // Sold/rented listings are unavailable, so keep them out of search by default
    // unless an editor explicitly re-enables indexing via the SEO field.
    noIndex: seo?.noIndex ?? property.status !== "for_sale",
  });
}

export default async function PropertyPage({ params }: Props) {
  const { slug, locale } = await params;
  setRequestLocale(locale);

  const property = await getProperty(slug);
  if (!property) notFound();

  const [tNav, similar] = await Promise.all([
    getTranslations({ locale, namespace: "nav" }),
    getSimilar(property),
  ]);

  const title = localizedField(property.title, "title", locale, property.translations);
  const description = localizedField(property.description, "description", locale, property.translations);
  const localizedPaths = buildLocalizedPaths(property);
  const propertyUrl = localizedUrl(locale, localizedPaths[locale]);
  const listingImage = property.mainImage
    ? urlForImage(property.mainImage).width(1200).height(630).url()
    : property.image;

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: tNav("home"), url: localizedUrl(locale, "") },
          { name: tNav("listings"), url: localizedUrl(locale, "/listings") },
          { name: title, url: propertyUrl },
        ])}
      />
      <JsonLd
        data={realEstateListingSchema({
          name: title,
          description,
          url: propertyUrl,
          image: listingImage,
          price: property.price,
          status: property.status,
          propertyType: property.propertyType,
          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,
          floorSizeSqm: property.sqft,
          address: property.address,
        })}
      />
      <PageTransition>
        <PropertyDetail property={property} similar={similar} />
      </PageTransition>
    </>
  );
}
