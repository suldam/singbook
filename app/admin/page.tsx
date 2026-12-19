import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getAllSongs, getMergedCategories } from "@/lib/songs";
import AdminPanel from "@/components/AdminPanel";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  const songs = authenticated ? getAllSongs() : [];
  const categories = authenticated ? getMergedCategories(songs) : [];

  return (
    <AdminPanel
      initialAuthenticated={authenticated}
      initialSongs={songs}
      initialCategories={categories}
    />
  );
}
