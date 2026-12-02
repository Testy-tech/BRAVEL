import { siteConfig } from "@/config/site";
import { getSiteUrl } from "@/lib/supabase/env";

/** Organization + WebSite JSON-LD for search engines. Only facts we can stand behind. */
export function StructuredData() {
  const url = getSiteUrl();
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: siteConfig.name,
        url,
        logo: `${url}/icon-512.png`,
        description: siteConfig.description,
        areaServed: [
          { "@type": "AdministrativeArea", name: "Lagos State" },
          { "@type": "Country", name: "Nigeria" },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        url,
        name: siteConfig.name,
        description: siteConfig.description,
        inLanguage: "en-GB",
        publisher: { "@id": `${url}/#organization` },
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      // JSON-LD must be inline; "<" is escaped so the content cannot close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
