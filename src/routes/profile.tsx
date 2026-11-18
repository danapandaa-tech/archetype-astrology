import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageTitle } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCharts, useDreams, useJournal, useProfile, useQuizResults, useThreads } from "@/lib/store";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Your Profile — Archetype Astrology" }, { name: "description", content: "Your name, avatar and saved celestial records." }, { property: "og:title", content: "Your Profile — Archetype Astrology" }, { property: "og:description", content: "Your name, avatar and saved celestial records." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ProfilePage,
});

function resize(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = 160, cv = document.createElement("canvas"); cv.width = s; cv.height = s;
      const k = Math.min(img.width, img.height);
      cv.getContext("2d")!.drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, s, s);
      res(cv.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

function ProfilePage() {
  const [profile, setProfile, ready] = useProfile();
  const [name, setName] = useState("");
  const [charts] = useCharts(); const [journal] = useJournal(); const [dreams] = useDreams(); const [quiz] = useQuizResults(); const [threads] = useThreads();
  useEffect(() => { if (ready) setName(profile.name); }, [ready, profile.name]);
  return (
    <div className="max-w-2xl space-y-8">
      <PageTitle eyebrow="Spiritual profile" title="Your Profile">Everything is saved privately in this browser.</PageTitle>
      <div className="glass flex flex-col gap-6 rounded-2xl p-6 sm:flex-row sm:items-center">
        <label className="flex h-28 w-28 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-primary bg-secondary font-display text-4xl text-primary">
          {profile.avatar ? <img src={profile.avatar} alt="Your avatar" className="h-full w-full object-cover" /> : (profile.name?.[0]?.toUpperCase() ?? "✦")}
          <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setProfile((p) => ({ ...p, avatar: undefined })); const a = await resize(f); setProfile((p) => ({ ...p, avatar: a })); toast.success("Avatar updated"); } }} />
        </label>
        <div className="flex-1 space-y-2">
          <Label htmlFor="name">Display name</Label>
          <div className="flex gap-2"><Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            <Button onClick={() => { setProfile((p) => ({ ...p, name: name.trim() })); toast.success("Profile saved"); }}>Save</Button></div>
          <p className="text-xs text-muted-foreground">Tap the circle to upload an avatar.</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[["Charts", charts.length], ["Journal", journal.length], ["Dreams", dreams.length], ["Quizzes", quiz.length], ["Conversations", threads.length]].map(([k, v]) => (
          <div key={k} className="glass rounded-xl p-4 text-center"><p className="font-display text-3xl text-primary">{v}</p><p className="text-xs text-muted-foreground">{k}</p></div>
        ))}
      </div>
    </div>
  );
}
