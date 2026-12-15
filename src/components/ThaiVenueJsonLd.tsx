import { BreadcrumbJsonLd, JsonLd } from "@/components/JsonLd";
import { SITE_CONFIG } from "@/lib/constants";
import { localizeHref } from "@/lib/i18n/path";

type VenueProps = {
  section: "/wedding-venues" | "/meeting-events";
  sectionTitle: string;
  description: string;
  detail?: { slug: string; title: string };
};

export default function ThaiVenueJsonLd({ section, sectionTitle, description, detail }: VenueProps) {
  const parent = localizeHref(section, "th");
  const path = detail ? `${parent}/${detail.slug}` : parent;
  const url = new URL(path, SITE_CONFIG.url).href;
  const items = [
    { name: "โรงแรมรอยัล ภูเก็ต ซิตี้", url: "/th" },
    { name: sectionTitle, url: parent },
  ];
  if (detail) items.push({ name: detail.title, url: path });

  return <>
    <BreadcrumbJsonLd items={items} />
    <JsonLd data={{
      "@context": "https://schema.org",
      "@type": "Service",
      "@id": `${url}#service`,
      name: detail?.title ?? sectionTitle,
      description,
      url,
      provider: { "@id": `${SITE_CONFIG.url}/#hotel` },
      areaServed: { "@type": "City", name: "ภูเก็ต" },
    }} />
  </>;
}
