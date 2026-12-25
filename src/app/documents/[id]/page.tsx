import { DocumentLoader } from "@/components/editor/document-loader";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DocumentLoader key={id} id={id} />;
}
