import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/SiteHeader";
import { AstrologerIdentity, ThreadList, useNewThread } from "@/components/Astrologer";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/astrologer/")({
  head: () => ({ meta: [{ title: "AI Quantum Astrologer — Archetype Astrology" }, { name: "description", content: "Converse with an AI astrologer that knows your natal chart, Chiron and current transits." }, { property: "og:title", content: "AI Quantum Astrologer — Archetype Astrology" }, { property: "og:description", content: "Converse with an AI astrologer that knows your natal chart, Chiron and current transits." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AstrologerHome,
});

function AstrologerHome() {
  const newThread = useNewThread();
  return (
    <div>
      <PageTitle eyebrow="Built-in oracle" title="The Quantum Astrologer" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <ThreadList />
        <div className="glass flex flex-col items-center justify-center rounded-2xl p-8">
          <AstrologerIdentity />
          <Button onClick={newThread}>Begin a conversation</Button>
        </div>
      </div>
    </div>
  );
}
