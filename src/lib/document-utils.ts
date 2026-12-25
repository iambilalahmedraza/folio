import type { DocumentSummary } from "@/types/document";

export type Sort = "edited" | "created" | "title";

/** Applies the sidebar view, title search and sort order to the loaded documents. */
export function selectDocuments(
  documents: DocumentSummary[],
  { view, search, sort }: { view: "all" | "mine" | "shared" | "starred"; search: string; sort: Sort },
): DocumentSummary[] {
  const term = search.trim().toLowerCase();
  return documents
    .filter((doc) => {
      if (view === "mine" && doc.role !== "owner") return false;
      if (view === "shared" && doc.role === "owner") return false;
      if (view === "starred" && !doc.isStarred) return false;
      return doc.title.toLowerCase().includes(term);
    })
    .sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title, undefined, { numeric: true });
      const key = sort === "created" ? "createdAt" : "updatedAt";
      return Date.parse(b[key]) - Date.parse(a[key]);
    });
}

/** Counts words by splitting on whitespace. */
export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** Accepts a bare domain, and returns null for anything but http, https and mailto. */
export function normalizeUrl(input: string): string | null {
  const value = input.trim();
  if (!value || /\s/.test(value)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? withScheme : null;
  } catch {
    return null;
  }
}
