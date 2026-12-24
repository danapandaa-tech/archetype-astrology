/** The canonical twelve. Every archetype name in the app comes from this list. */
export const ARCHETYPE_KEYS = ["Innocent", "Orphan", "Hero", "Caregiver", "Explorer", "Rebel", "Lover", "Creator", "Jester", "Sage", "Magician", "Ruler"] as const;
export type ArchetypeKey = (typeof ARCHETYPE_KEYS)[number];

export const SIGN_ARCHETYPES = {
  Aries: "Innocent", Taurus: "Ruler", Gemini: "Jester", Cancer: "Orphan", Leo: "Hero", Virgo: "Caregiver",
  Libra: "Lover", Scorpio: "Magician", Sagittarius: "Explorer", Capricorn: "Sage", Aquarius: "Rebel", Pisces: "Creator",
} as const satisfies Record<string, ArchetypeKey>;
export type SignName = keyof typeof SIGN_ARCHETYPES;

export const ARCHETYPES: Record<ArchetypeKey, { sign: SignName; gift: string; shadow: string; practice: string }> = {
  Innocent: { sign: "Aries", gift: "Trust, fresh starts, the courage to begin.", shadow: "Denial, naivety, waiting to be rescued.", practice: "Keep your hope, and name one hard fact beside it." },
  Orphan: { sign: "Cancer", gift: "Empathy, realism, belonging earned through honesty.", shadow: "Victimhood, cynicism, expecting abandonment.", practice: "Ask one safe person for one specific thing." },
  Hero: { sign: "Leo", gift: "Courage, resolve, standing up when it counts.", shadow: "Needing an enemy, burnout, refusing help.", practice: "Let a battle go unfought and notice what remains." },
  Caregiver: { sign: "Virgo", gift: "Compassion, attunement, medicine for others.", shadow: "Martyrdom, rescuing, neglecting your own wound.", practice: "Receive care without earning it." },
  Explorer: { sign: "Sagittarius", gift: "Freedom, curiosity, pilgrimage.", shadow: "Restlessness, escapism, fear of commitment.", practice: "Find the infinite in one place." },
  Rebel: { sign: "Aquarius", gift: "Liberation, innovation, truth-telling.", shadow: "Chaos, contrarianism, isolation.", practice: "Rebel toward something, not only against." },
  Lover: { sign: "Libra", gift: "Devotion, beauty, intimacy with life.", shadow: "Codependence, losing self in others, addiction to longing.", practice: "Court your own soul as you would a beloved." },
  Creator: { sign: "Pisces", gift: "Imagination, art, bringing visions into form.", shadow: "Perfectionism, creative paralysis, self-absorption.", practice: "Make something small and unfinished, daily." },
  Jester: { sign: "Gemini", gift: "Play, wit, lightness that tells the truth.", shadow: "Deflection, mockery, hiding behind the joke.", practice: "Say the serious thing once, without a punchline." },
  Sage: { sign: "Capricorn", gift: "Wisdom, discernment, the long view.", shadow: "Detachment, intellectualizing feelings, cold superiority.", practice: "Feel before you analyze. Ask your body what it knows." },
  Magician: { sign: "Scorpio", gift: "Transformation, seeing hidden patterns.", shadow: "Manipulation, control, secrecy.", practice: "Use your power transparently, in service." },
  Ruler: { sign: "Taurus", gift: "Leadership, order, blessing others.", shadow: "Tyranny, rigidity, fear of losing control.", practice: "Lead from the heart; bless rather than command." },
};

/** Twelve questions, four options each. Every archetype appears exactly four times. */
export const QUIZ: { q: string; options: { label: string; a: ArchetypeKey; shadow?: boolean }[] }[] = [
  { q: "When life falls apart, your first instinct is to…", options: [
    { label: "Understand why it happened", a: "Sage" }, { label: "Take care of everyone else", a: "Caregiver", shadow: true },
    { label: "Burn it down and start over", a: "Rebel" }, { label: "Take charge and restore order", a: "Ruler" } ] },
  { q: "Which landscape calls to your soul?", options: [
    { label: "An ancient library at midnight", a: "Sage" }, { label: "An endless desert road", a: "Explorer" },
    { label: "A candlelit garden with a beloved", a: "Lover" }, { label: "A cave lit by alchemical fire", a: "Magician" } ] },
  { q: "Others most often come to you for…", options: [
    { label: "Comfort and listening", a: "Caregiver" }, { label: "Inspiration and ideas", a: "Creator" },
    { label: "Truth no one else will say", a: "Rebel" }, { label: "Direction and decisions", a: "Ruler" } ] },
  { q: "The quality you secretly fear in yourself:", options: [
    { label: "Coldness", a: "Sage", shadow: true }, { label: "Neediness", a: "Lover", shadow: true },
    { label: "A hunger for control", a: "Magician", shadow: true }, { label: "Never staying anywhere", a: "Explorer", shadow: true } ] },
  { q: "Your ideal Saturday:", options: [
    { label: "Painting, writing or making music", a: "Creator" }, { label: "A spontaneous trip", a: "Explorer" },
    { label: "Laughing with friends until it hurts", a: "Jester" }, { label: "Slow intimacy and sensual pleasure", a: "Lover" } ] },
  { q: "In a group, you naturally become…", options: [
    { label: "The one who steps up first", a: "Hero" }, { label: "The disruptor", a: "Rebel" },
    { label: "The quiet counselor", a: "Sage" }, { label: "The one who holds the emotions", a: "Caregiver" } ] },
  { q: "Which dream feels most like yours?", options: [
    { label: "Flying above a city of light", a: "Explorer" }, { label: "A hidden room in an old house", a: "Magician" },
    { label: "Searching for the way home", a: "Orphan" }, { label: "Building a temple stone by stone", a: "Creator" } ] },
  { q: "What exhausts you most?", options: [
    { label: "Rules that make no sense", a: "Rebel", shadow: true }, { label: "Being unable to fix someone", a: "Caregiver", shadow: true },
    { label: "Chaos and incompetence", a: "Ruler", shadow: true }, { label: "A blank page that won't come alive", a: "Creator", shadow: true } ] },
  { q: "Your relationship to the unseen is…", options: [
    { label: "A goodness to trust", a: "Innocent" }, { label: "A power to work with", a: "Magician" },
    { label: "A lover to merge with", a: "Lover" }, { label: "A cosmic joke I am in on", a: "Jester" } ] },
  { q: "The legacy you'd want:", options: [
    { label: "I stood up when it mattered", a: "Hero" }, { label: "I made sure no one felt alone", a: "Orphan" },
    { label: "I built something lasting", a: "Ruler" }, { label: "I never stopped believing in people", a: "Innocent" } ] },
  { q: "Under pressure, you tend to…", options: [
    { label: "Pretend everything is fine", a: "Innocent", shadow: true }, { label: "Expect to be let down", a: "Orphan", shadow: true },
    { label: "Push through and refuse help", a: "Hero", shadow: true }, { label: "Turn it into a joke", a: "Jester", shadow: true } ] },
  { q: "What gives you courage?", options: [
    { label: "Believing things can turn out well", a: "Innocent" }, { label: "Knowing others have been through it too", a: "Orphan" },
    { label: "Having something worth defending", a: "Hero" }, { label: "Not taking myself too seriously", a: "Jester" } ] },
];

export type QuizResult = { id: string; date: number; scores: Record<ArchetypeKey, number>; shadow: Record<ArchetypeKey, number>; dominant: ArchetypeKey[]; shadowLead: ArchetypeKey };

export function scoreQuiz(answers: number[]): Omit<QuizResult, "id" | "date"> {
  const keys = [...ARCHETYPE_KEYS];
  const scores = Object.fromEntries(keys.map((k) => [k, 0])) as Record<ArchetypeKey, number>;
  const shadow = { ...scores };
  answers.forEach((ai, qi) => {
    const o = QUIZ[qi]?.options[ai];
    if (!o) return;
    scores[o.a] += 1;
    if (o.shadow) shadow[o.a] += 1;
  });
  const dominant = [...keys].sort((a, b) => scores[b] - scores[a]).slice(0, 3);
  const shadowLead = [...keys].sort((a, b) => shadow[b] - shadow[a] || scores[b] - scores[a])[0];
  return { scores, shadow, dominant, shadowLead };
}

const RENAMED: Record<string, ArchetypeKey> = { Healer: "Caregiver", Sovereign: "Ruler" };

/** Quiz results saved before the canonical twelve used Healer and Sovereign and had no score for the four newer names. */
export function canonicalResult(r: QuizResult): QuizResult {
  const name = (k: string) => RENAMED[k] ?? (k as ArchetypeKey);
  const tally = (saved: Record<string, number>) => {
    const out = Object.fromEntries(ARCHETYPE_KEYS.map((k) => [k, 0])) as Record<ArchetypeKey, number>;
    for (const [k, v] of Object.entries(saved)) if (name(k) in out) out[name(k)] += v;
    return out;
  };
  return { ...r, scores: tally(r.scores), shadow: tally(r.shadow), dominant: r.dominant.map(name), shadowLead: name(r.shadowLead) };
}
