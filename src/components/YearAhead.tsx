import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { yearAhead, type Chart } from "@/lib/astro";

const growth = [
  "Who are you becoming when nobody needs you to play a familiar role?",
  "Which part of your worth do you find yourself trying to prove? What would change if you stopped for a week?",
  "Which conversation have you rehearsed in your head? Write the first honest sentence.",
  "What small ritual would make home feel more like yours?",
  "What did you love doing before you cared whether you were good at it?",
  "Which everyday promise to yourself could you make small enough to keep?",
  "Where could you speak a preference before asking what the other person wants?",
  "What would make it easier to accept help without feeling indebted?",
  "Which belief about yourself might be ready for a second look?",
  "What would success look like if only you could see it?",
  "Which friendships leave room for the person you’re becoming?",
  "What do you notice when you leave a little time unclaimed?",
];

const connection = {
  Fire: "Try making the invitation you’ve been hoping to receive. Tell someone exactly what you’d enjoy doing together, and leave room for their answer.",
  Earth:
    "Small, dependable gestures could bring you closer. Ask someone what would make their week easier, then name one thing that would help you too.",
  Air: "There may be more to learn about someone you know well. Ask what’s changed for them lately and listen for the part that surprises you.",
  Water:
    "When someone shares something tender, ask whether they’d like comfort, ideas or simply company. Try naming your own preference next time, too.",
};
const practice = {
  Fire: "Try one small act of courage before you feel completely ready.",
  Earth:
    "Give yourself a steady place to return to, even if it’s just ten quiet minutes each Sunday.",
  Air: "A conversation could help you put words to something you’ve only felt. Start with a voice note to yourself.",
  Water:
    "Give a feeling a little time before deciding what it means. Notice what still feels true tomorrow.",
};
const prompts = [
  "What have you learned to ask for?",
  "Where does care feel mutual?",
  "Which habit would you like to carry into your next year?",
];

export function YearAhead({ chart }: { chart: Chart | null }) {
  const solar = useMemo(() => chart && yearAhead(chart, new Date()), [chart]);
  return (
    <section
      id="year-ahead"
      aria-labelledby="annual-title"
      className="glass relative overflow-hidden rounded-3xl p-6 sm:p-9"
    >
      <svg
        aria-hidden="true"
        viewBox="-50 -50 100 100"
        className="absolute right-5 top-5 w-14 text-primary sm:w-24"
        fill="none"
        stroke="currentColor"
      >
        <circle r="44" strokeDasharray="1 4" />
        <circle r="21" />
        {Array.from({ length: 32 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 11.25})`} d={i % 2 ? "M0 25V31" : "M0 25V39"} />
        ))}
        <path d="M4 -14A15 15 0 1 0 14 6A16 16 0 0 1 4 -14Z" fill="currentColor" />
      </svg>
      <p className="text-xs uppercase tracking-widest text-primary">Solar return</p>
      <h2 id="annual-title" className="mt-2 pr-12 font-display text-4xl sm:text-5xl">
        Your Year Ahead
      </h2>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Each year, near your birthday, the Sun returns to its position at your birth. What could the
        coming year bring to the way you grow and the way you love?
      </p>
      {chart && solar ? (
        <>
          <p className="mt-4 text-primary">
            Next return ·{" "}
            <time dateTime={solar.date.toISOString()}>
              {solar.date.toLocaleString("en-GB", {
                dateStyle: "long",
                timeStyle: "short",
                timeZone: "UTC",
              })}{" "}
              UTC
            </time>
          </p>
          <div className="my-7 grid gap-7 md:grid-cols-2">
            <div>
              <h3 className="font-display text-2xl">Growing into yourself</h3>
              <p className="my-2 text-sm text-primary">
                Moon in {solar.moon.name} · Natal house {solar.house} (
                {chart.houseSystem === "equal" ? "Equal" : "Placidus"})
              </p>
              <p>{practice[solar.moon.element]}</p>
              <p className="mt-3 italic text-muted-foreground">{growth[solar.house - 1]}</p>
            </div>
            <div>
              <h3 className="font-display text-2xl">Growing closer</h3>
              <p className="my-2 text-sm text-primary">
                Venus in {solar.venus.name} at your return
              </p>
              <p>{connection[solar.venus.element]}</p>
            </div>
          </div>
          <div className="border-t border-primary/25 pt-5">
            <h3 className="font-display text-2xl">Three moments to pause</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              A journal question for each quarter turn of the Sun after your return. Dates in UTC.
            </p>
            <ol className="my-5 grid gap-5 md:grid-cols-3">
              {solar.quarters.map(
                (date, i) =>
                  date && (
                    <li key={i} className="border-l border-primary/50 pl-4">
                      <time className="text-sm text-primary" dateTime={date.toISOString()}>
                        {date.toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" })}
                      </time>
                      <p className="mt-1">{prompts[i]}</p>
                    </li>
                  ),
              )}
            </ol>
            <Link to="/journal" className="text-primary underline underline-offset-4">
              Open my journal
            </Link>
          </div>
        </>
      ) : (
        <div className="mt-5">
          <p className="font-display text-2xl">Who makes it easier to be yourself?</p>
          <p className="my-3 text-sm text-muted-foreground">
            {chart?.timeUnknown
              ? "Your birth time is unknown, so we’ve left the exact return and houses open."
              : chart
                ? "Check your birth details to calculate your return."
                : "Add a chart with your birth time to explore your return Moon, Venus and three dates for reflection."}
          </p>
          <Link className="text-primary underline underline-offset-4" to="/chart">
            {chart ? "Review birth details" : "Create my free chart"}
          </Link>
        </div>
      )}
    </section>
  );
}
