import { Link, useNavigate } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { ChatStatus } from "ai";
import type { StickToBottomContext } from "use-stick-to-bottom";
import mark from "@/assets/oracle-mark.png";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import { buildContext } from "@/lib/context";
import { tidyMarkdown } from "@/lib/tidy-markdown";
import { typedBirthContext } from "@/lib/typed-birth-date";
import { skyCalendar } from "@/lib/sky-calendar";
import { streamAstrologer } from "@/lib/stream-chat";
import { uid, useActiveChart, useHouseSystem, useThreads, useDemoAllowance, type ChatMsg, type Thread } from "@/lib/store";
import { consumeDemo, remainingDemo, readDemoAllowance } from "@/lib/demo-allowance";
import { AIModeControl, AIDemoNote, LiveReadingLabel } from "@/components/AIModeControl";
import { useAIMode } from "@/lib/ai-mode";

const STARTERS = [
  "What is my Chiron teaching me right now?",
  "How do Uranus, Neptune and Pluto shape my soul's evolution?",
  "Which transits are most alive for me this month?",
  "What shadow patterns does my chart reveal in relationships?",
];

export function useNewThread() {
  const [, setThreads] = useThreads();
  const navigate = useNavigate();
  return () => {
    const t: Thread = { id: uid(), title: "New conversation", updatedAt: Date.now(), messages: [] };
    setThreads((ts) => [t, ...ts]);
    void navigate({ to: "/astrologer/$threadId", params: { threadId: t.id } });
  };
}

export function ThreadList({ activeId }: { activeId?: string }) {
  const [threads, setThreads] = useThreads();
  const newThread = useNewThread();
  const navigate = useNavigate();
  return (
    <aside className="glass flex flex-col gap-2 rounded-2xl p-3 lg:h-[calc(100vh-10rem)]">
      <Button onClick={newThread} className="w-full"><Plus className="h-4 w-4" /> New conversation</Button>
      <div className="flex justify-end px-1"><AIModeControl /></div>
      <div className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-y-auto">
        {[...threads].sort((a, b) => b.updatedAt - a.updatedAt).map((t) => (
          <div key={t.id} className={`group flex shrink-0 items-center rounded-lg lg:shrink ${t.id === activeId ? "bg-secondary" : "hover:bg-muted"}`}>
            <Link to="/astrologer/$threadId" params={{ threadId: t.id }} className="min-w-0 flex-1 truncate px-3 py-2 text-sm">{t.title}</Link>
            <button aria-label={`Delete ${t.title}`} className="px-2 text-muted-foreground opacity-60 hover:text-destructive group-hover:opacity-100"
              onClick={() => { setThreads((ts) => ts.filter((x) => x.id !== t.id)); if (t.id === activeId) void navigate({ to: "/astrologer" }); }}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}

export function AstrologerIdentity() {
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <img src={mark} alt="The Quantum Astrologer" width={120} height={120} className="h-28 w-28 drop-shadow-[0_0_30px_var(--amethyst)]" />
      <h2 className="mt-3 font-display text-3xl">The Quantum Astrologer</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">Chiron's lessons, archetypal patterns and the field of conscious choice.</p>
    </div>
  );
}

export function ChatWindow({ thread }: { thread: Thread }) {
  const [, setThreads] = useThreads();
  const { chart } = useActiveChart();
  const [system] = useHouseSystem();
  const { live, setLive } = useAIMode();
  const [allowance, setAllowance] = useDemoAllowance();
  const [today, setToday] = useState(() => new Date());
  const remaining = remainingDemo(allowance, today);
  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const [messages, setMessages] = useState<ChatMsg[]>(thread.messages);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [text, setText] = useState("");
  const abort = useRef<AbortController | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const scroller = useRef<StickToBottomContext>(null);
  useEffect(() => { taRef.current?.focus(); }, [status]);
  useEffect(() => () => abort.current?.abort(), []);

  const persist = (msgs: ChatMsg[]) =>
    setThreads((ts) => ts.map((t) => t.id === thread.id ? { ...t, messages: msgs, updatedAt: Date.now(), title: t.title === "New conversation" && msgs[0] ? msgs[0].parts[0].text.slice(0, 48) : t.title } : t));

  const send = async (content: string) => {
    if (!content.trim() || status === "submitted" || status === "streaming") return;
    if (!live) {
      const stored = readDemoAllowance(localStorage.getItem("aa.demoAllowance"));
      if (remainingDemo(stored) === 0) { setToday(new Date()); return; }
      setAllowance(consumeDemo(stored));
    }
    const user: ChatMsg = { id: uid(), role: "user", parts: [{ type: "text", text: content.trim() }] };
    const base = [...messages, user];
    setMessages(base); setText(""); setStatus("submitted");
    // Follow the new reply even if the visitor had scrolled up, and bring the chat on screen on phones.
    void scroller.current?.scrollToBottom();
    cardRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "nearest" });
    const ac = new AbortController(); abort.current = ac;
    const asst: ChatMsg = { id: uid(), role: "assistant", parts: [{ type: "text", text: "" }] };
    let acc = "";
    let source: ChatMsg["source"];
    try {
      // Demo readings come from the authored library, so nothing is looked up for them.
      const typed = live ? await typedBirthContext(base.filter((m) => m.role === "user").map((m) => m.parts[0].text), { saved: chart, system }) : "";
      const extra = live ? [skyCalendar(), typed].filter(Boolean).join("\n\n") : undefined;
      if (ac.signal.aborted) throw new DOMException("Stopped", "AbortError");
      const result = await streamAstrologer(
        { mode: "astrologer", context: buildContext(chart, extra, system), messages: base.map((m) => ({ role: m.role, content: m.parts[0].text })) },
        (d, from) => { acc += d; source = from; setStatus("streaming"); setMessages([...base, { ...asst, parts: [{ type: "text", text: acc }], source }]); },
        ac.signal,
        live,
      );
      // A capped visitor continues on the demo library, which has its own daily allowance.
      if (live && result.source === "demo") setAllowance(consumeDemo(readDemoAllowance(localStorage.getItem("aa.demoAllowance"))));
      if (result.capped) setLive(false);
      const final = [...base, { ...asst, parts: [{ type: "text" as const, text: acc }], source: result.source, ...(result.notice ? { notice: result.notice } : {}) }];
      setMessages(final); persist(final); setStatus("ready");
    } catch (e) {
      if (acc) { const partial = [...base, { ...asst, parts: [{ type: "text" as const, text: acc }], ...(source ? { source } : {}) }]; setMessages(partial); persist(partial); }
      else persist(base);
      if (!(e instanceof DOMException && e.name === "AbortError")) toast.error(e instanceof Error ? e.message : "Something went wrong");
      setStatus("ready");
    }
  };

  return (
    <div ref={cardRef} className="glass flex h-[calc(100vh-10rem)] min-h-[520px] scroll-mb-4 scroll-mt-20 flex-col rounded-2xl">
      <Conversation className="flex-1" contextRef={scroller}>
        <ConversationContent>
          {messages.length === 0 && (
            <>
              <AstrologerIdentity />
              <div className="mx-auto grid max-w-2xl gap-2 sm:grid-cols-2">
                {STARTERS.map((s) => <Button variant="outline" key={s} disabled={!live && remaining === 0} onClick={() => send(s)} className="h-auto whitespace-normal rounded-xl px-4 py-3 text-left text-sm">{s}</Button>)}
              </div>
              {!chart && <p className="text-center text-xs text-muted-foreground">Tip: <Link to="/chart" className="text-primary underline">cast your chart</Link> so I can read your placements.</p>}
            </>
          )}
          {messages.map((m) => (
            <Message key={m.id} from={m.role}>
              <MessageContent className={m.role === "user" ? "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground" : ""}>
                {m.role === "assistant" ? <>
                  {m.source === "live" && <LiveReadingLabel />}
                  {m.notice && <p role="status" className="text-xs text-muted-foreground">{m.notice}</p>}
                  <MessageResponse>{tidyMarkdown(m.parts.map((p) => p.text).join(""))}</MessageResponse>
                </> : m.parts.map((p, i) => <p key={i} className="whitespace-pre-wrap">{p.text}</p>)}
              </MessageContent>
            </Message>
          ))}
          {status === "submitted" && <Shimmer className="text-sm">{live ? "Consulting the stars…" : "Gathering a reflection…"}</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="p-3">
        {!live && remaining === 0 && <div role="status" className="mb-3 border-t border-border pt-3 text-center text-sm">
          <p className="font-display text-xl text-primary">Your daily reflections are complete.</p>
          <p className="mt-1 text-muted-foreground">Return tomorrow, or request a founder access code.</p>
          <Button asChild variant="link"><a href="mailto:contact@indigos.uk?subject=Archetype%20Astrology%20founder%20access">Contact contact@indigos.uk</a></Button>
        </div>}
        <PromptInput onSubmit={(msg) => send(msg.text ?? "")}>
          <PromptInputTextarea ref={taRef} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask the Quantum Astrologer…" />
          <PromptInputFooter className="justify-between">
            <AIModeControl />
            <PromptInputSubmit status={status} disabled={status === "ready" && (!text.trim() || (!live && remaining === 0))} onStop={() => abort.current?.abort()} />
          </PromptInputFooter>
        </PromptInput>
        <AIDemoNote />
        {!live && remaining > 0 && <p className="mt-1 text-center text-xs text-muted-foreground">{remaining} demo reflections remaining today</p>}
      </div>
    </div>
  );
}
