// Renders schema.org structured data (see lib/structured-data.ts) as an
// inline <script type="application/ld+json">. `<` is escaped so a value
// containing "</script>" (e.g. an admin-entered lecture title) can't break
// out of the tag.
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
