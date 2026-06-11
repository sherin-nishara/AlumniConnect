import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { PublicProfileClient } from "./PublicProfileClient";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const session = await auth();

  if (session?.user?.id === userId) {
    redirect("/profile");
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PublicProfileClient userId={userId} />
    </div>
  );
}
