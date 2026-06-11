import { DirectoryExplorer } from "@/components/directory/DirectoryExplorer";

export default async function NetworkPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const q = (await searchParams).q ?? "";
  return (
    <DirectoryExplorer
      title="Network"
      description="Discover alumni and students, filter by major, and request connections."
      initialQuery={q}
    />
  );
}
