export type ArchetypeKey = "Sage" | "Healer" | "Rebel" | "Lover" | "Magician" | "Sovereign" | "Explorer" | "Creator";

export const ARCHETYPES: Record<ArchetypeKey, { planet: string; gift: string; shadow: string; practice: string }> = {
  Sage: { planet: "Jupiter · Mercury", gift: "Wisdom, discernment, the long view.", shadow: "Detachment, intellectualizing feelings, cold superiority.", practice: "Feel before you analyze. Ask your body what it knows." },
  Healer: { planet: "Chiron · Moon", gift: "Compassion, attunement, medicine for others.", shadow: "Martyrdom, rescuing, neglecting your own wound.", practice: "Receive care without earning it." },
  Rebel: { planet: "Uranus", gift: "Liberation, innovation, truth-telling.", shadow: "Chaos, contrarianism, isolation.", practice: "Rebel toward something, not only against." },
  Lover: { planet: "Venus · Neptune", gift: "Devotion, beauty, intimacy with life.", shadow: "Codependence, losing self in others, addiction to longing.", practice: "Court your own soul as you would a beloved." },
  Magician: { planet: "Pluto · Mercury", gift: "Transformation, seeing hidden patterns.", shadow: "Manipulation, control, secrecy.", practice: "Use your power transparently, in service." },
  Sovereign: { planet: "Sun · Saturn", gift: "Leadership, order, blessing others.", shadow: "Tyranny, rigidity, fear of losing control.", practice: "Lead from the heart; bless rather than command." },
  Explorer: { planet: "Jupiter · Sagittarius", gift: "Freedom, curiosity, pilgrimage.", shadow: "Restlessness, escapism, fear of commitment.", practice: "Find the infinite in one place." },
  Creator: { planet: "Sun · Neptune", gift: "Imagination, art, bringing visions into form.", shadow: "Perfectionism, creative paralysis, self-absorption.", practice: "Make something small and unfinished, daily." },
};

export const QUIZ: { q: string; options: { label: string; a: ArchetypeKey; shadow?: boolean }[] }[] = [
  { q: "When life falls apart, your first instinct is to…", options: [
    { label: "Understand why it happened", a: "Sage" }, { label: "Take care of everyone else", a: "Healer", shadow: true },
    { label: "Burn it down and start over", a: "Rebel" }, { label: "Take charge and restore order", a: "Sovereign" } ] },
  { q: "Which landscape calls to your soul?", options: [
    { label: "An ancient library at midnight", a: "Sage" }, { label: "An endless desert road", a: "Explorer" },
    { label: "A candlelit garden with a beloved", a: "Lover" }, { label: "A cave lit by alchemical fire", a: "Magician" } ] },
  { q: "Others most often come to you for…", options: [
    { label: "Comfort and listening", a: "Healer" }, { label: "Inspiration and ideas", a: "Creator" },
    { label: "Truth no one else will say", a: "Rebel" }, { label: "Direction and decisions", a: "Sovereign" } ] },
  { q: "The quality you secretly fear in yourself:", options: [
    { label: "Coldness", a: "Sage", shadow: true }, { label: "Neediness", a: "Lover", shadow: true },
    { label: "A hunger for control", a: "Magician", shadow: true }, { label: "Never staying anywhere", a: "Explorer", shadow: true } ] },
  { q: "Your ideal Saturday:", options: [
    { label: "Painting, writing or making music", a: "Creator" }, { label: "A spontaneous trip", a: "Explorer" },
    { label: "Tarot, ritual or deep study of the occult", a: "Magician" }, { label: "Slow intimacy and sensual pleasure", a: "Lover" } ] },
  { q: "In a group, you naturally become…", options: [
    { label: "The leader", a: "Sovereign" }, { label: "The disruptor", a: "Rebel" },
    { label: "The quiet counselor", a: "Sage" }, { label: "The one who holds the emotions", a: "Healer" } ] },
  { q: "Which dream feels most like yours?", options: [
    { label: "Flying above a city of light", a: "Explorer" }, { label: "A hidden room in an old house", a: "Magician" },
    { label: "Meeting a mysterious beloved", a: "Lover" }, { label: "Building a temple stone by stone", a: "Creator" } ] },
  { q: "What exhausts you most?", options: [
    { label: "Rules that make no sense", a: "Rebel", shadow: true }, { label: "Being unable to fix someone", a: "Healer", shadow: true },
    { label: "Chaos and incompetence", a: "Sovereign", shadow: true }, { label: "A blank page that won't come alive", a: "Creator", shadow: true } ] },
  { q: "Your relationship to the unseen is…", options: [
    { label: "A field to study and map", a: "Sage" }, { label: "A power to work with", a: "Magician" },
    { label: "A lover to merge with", a: "Lover" }, { label: "A frontier to explore", a: "Explorer" } ] },
  { q: "The legacy you'd want:", options: [
    { label: "I set people free", a: "Rebel" }, { label: "I healed what was broken", a: "Healer" },
    { label: "I built something lasting", a: "Sovereign" }, { label: "I made beauty that outlived me", a: "Creator" } ] },
];

export type QuizResult = { id: string; date: number; scores: Record<ArchetypeKey, number>; shadow: Record<ArchetypeKey, number>; dominant: ArchetypeKey[]; shadowLead: ArchetypeKey };

export function scoreQuiz(answers: number[]): Omit<QuizResult, "id" | "date"> {
  const keys = Object.keys(ARCHETYPES) as ArchetypeKey[];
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
