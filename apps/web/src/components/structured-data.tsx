/**
 * Hidden labels for search engines and AI tools (JSON-LD), in the page's HTML from the start.
 * `<` is escaped so no text in the data can close the script tag.
 */
export function StructuredData({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
