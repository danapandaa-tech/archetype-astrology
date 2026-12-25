import { createFileRoute, Link } from "@tanstack/react-router";
import { ChatWindow, ThreadList } from "@/components/Astrologer";
import { useThreads } from "@/lib/store";

export const Route = createFileRoute("/astrologer/$threadId")({
  head: () => ({ meta: [{ title: "Conversation — Archetype Astrology" }, { name: "description", content: "A conversation with the Quantum Astrologer." }, { property: "og:title", content: "Conversation — Archetype Astrology" }, { property: "og:description", content: "A conversation with the Quantum Astrologer." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ThreadPage,
});

function ThreadPage() {
  const { threadId } = Route.useParams();
  const [threads, , ready] = useThreads();
  const thread = threads.find((t) => t.id === threadId);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <ThreadList activeId={threadId} />
      {!ready ? <div className="glass h-[60vh] rounded-2xl" /> : thread ? <ChatWindow key={thread.id} thread={thread} /> : (
        <div className="glass rounded-2xl p-8 text-center">
          <p className="font-display text-2xl">This conversation has drifted beyond the horizon.</p>
          <Link to="/astrologer" className="mt-4 inline-block text-primary underline">Back to conversations</Link>
        </div>
      )}
    </div>
  );
}
