import { AlbumPanel } from "@/components/AlbumPanel";
import { FoundersPanel } from "@/components/FoundersPanel";

export const metadata = { title: "Your Club" };

export default function YourClubPage() {
  return (
    <div className="space-y-8 pb-10">
      <AlbumPanel />
      <div className="mx-auto max-w-2xl px-5">
        <div className="h-px bg-pitch-600/40" />
      </div>
      <FoundersPanel />
    </div>
  );
}
