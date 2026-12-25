export type DreamLens = "compare" | "traditional" | "modern";

const mythSource = "https://www.theoi.com/";
const researchSource = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11911046/";
const ancientSource = "https://theappendix.net/issues/2014/7/divine-reverie-revelation-dream-interpretation-and-teeth-in-antiquity";

/** Original summaries of named traditions, not quotations or universal dream-dictionary claims. */
export const TRADITIONAL_SYMBOLS: Record<string, { tradition: string; reading: string; source: string }> = {
  Shadow: { tradition: "Greek myth · encounters with monsters", reading: "Heroes meeting monsters dramatize a trial at the edge of the familiar world. Unlike a Jungian Shadow reading, the myth often stages an external adversary; the dream's pursuer need not represent an enemy in waking life.", source: mythSource },
  "Anima/Animus": { tradition: "Greek myth · Eros and Psyche", reading: "The mysterious beloved evokes longing, trust and the trials of relationship. Eros and Psyche is a mythic parallel, not an ancient diagnosis of this dream or a rule about gender.", source: mythSource },
  Self: { tradition: "Mandala traditions · Buddhist sacred art", reading: "The mandala is a sacred arrangement of center and surrounding world, used in contemplative practice. Its religious meaning is distinct from Jung's later psychological account of wholeness.", source: "https://www.metmuseum.org/essays/tibetan-buddhist-art" },
  Persona: { tradition: "Greek theatre · the mask", reading: "The theatrical mask makes a role visible to the community. Read through this cultural image, a dream mask raises questions of role, concealment and recognition; this is a cultural parallel rather than a documented ancient dream omen.", source: "https://www.metmuseum.org/essays/theater-in-ancient-greece" },
  Trickster: { tradition: "Greek myth · Hermes", reading: "Hermes crosses boundaries, carries messages and unsettles ownership. A mischievous figure can be explored through this mythic tension between ingenuity and deception, without assuming its advice should be followed.", source: mythSource },
  "Great Mother": { tradition: "Greek myth · Demeter and Persephone", reading: "Demeter's search for Persephone holds nourishment, separation and reunion together. A mother image may resonate with grief over separation as much as with protection.", source: mythSource },
  "Wise Old One": { tradition: "Greek myth · mentors and Chiron", reading: "Chiron teaches heroes while carrying his own wound. A dream elder can be approached as a teacher whose knowledge comes with limits, rather than an infallible authority.", source: mythSource },
  "Wounded Healer": { tradition: "Greek myth · Chiron", reading: "The wounded centaur combines medicine and suffering. This myth gives an injured healer a language of hard-won knowledge; it does not make suffering necessary for wisdom.", source: mythSource },
  Water: { tradition: "Greek myth · rivers and sea crossings", reading: "The Styx marks a boundary of the underworld; sea journeys expose travelers to forces beyond their control. River, calm sea and flood are different images: crossing, passage and overwhelming force should not be collapsed into one meaning.", source: mythSource },
  House: { tradition: "Greek myth · Hestia and the hearth", reading: "Hestia's hearth anchors household and belonging. A familiar home can be approached through protection and continuity; an abandoned house changes that emphasis toward lost shelter. This is a mythic association, not an ancient house-dream rule.", source: mythSource },
  Threshold: { tradition: "Greek myth · Hermes at boundaries", reading: "Hermes belongs to roads and crossings. A gate or doorway can stage a passage between conditions; whether you enter, wait or are refused matters more than treating every door as a lucky omen.", source: mythSource },
  Snake: { tradition: "Greek religion · Asclepius", reading: "The serpent accompanies Asclepius, the healing god. This gives the image a healing association alongside its danger; fear of the snake and its behavior remain essential to the dream's interpretation.", source: mythSource },
  Flying: { tradition: "Greek myth · Icarus", reading: "Icarus's flight holds invention and exhilaration alongside the limits of an attempted escape. This mythic comparison differs from a simple promise of success or freedom.", source: mythSource },
  Falling: { tradition: "Greek myth · Icarus", reading: "Icarus's fall belongs to a story about flight, limits and vulnerability. It is useful as a narrative parallel only when the dream has that shape, not as a forecast of misfortune.", source: mythSource },
  Teeth: { tradition: "Ancient Greek dream interpretation · Artemidorus", reading: "Artemidorus associated different teeth with members of a household, interpreting tooth loss according to which teeth were involved and the dreamer's circumstances. This records an ancient divinatory belief, not evidence that a tooth dream foretells loss.", source: ancientSource },
  Death: { tradition: "Greek myth · Persephone's descent", reading: "Descent and return link the underworld to cycles of separation and renewal. That narrative may illuminate a dream ending, while remaining different from an omen about a real person's lifespan.", source: mythSource },
  Child: { tradition: "Greek myth · the protected infant", reading: "Stories of the infant Zeus place a vulnerable beginning within concealment and protection. A dream child can be explored through that narrative of fragile potential; this is not a traditional fertility prediction.", source: mythSource },
  Forest: { tradition: "Greek myth · Artemis and wild places", reading: "Artemis's wild landscape contrasts with settled domestic life. A dream forest can be approached as a place of independence, danger or refuge, depending on whether you are lost, hunted or at home there.", source: mythSource },
};

export const MODERN_DREAM_SOURCE = researchSource;

export function keywordScore(message: string, keywords: readonly string[]) {
  const words = message.toLowerCase().match(/[a-z]+/g) ?? [];
  const normalized = words.join(" ");
  return keywords.reduce((score, keyword) => {
    const phrase = keyword.toLowerCase().replace(/\//g, " ");
    return score + (` ${normalized} `.includes(` ${phrase} `) ? phrase.split(" ").length : 0);
  }, 0);
}

export function relationshipReading(message: string, context = "") {
  const theme = /betray|trust|cheat|jealous/i.test(message) ? "trust"
    : /communicat|argument|conflict/i.test(message) ? "communication"
    : /boundar|people.pleas|approval/i.test(message) ? "boundaries" : "projection";
  const themes = {
    trust: "Separate an observed breach of trust from the fear that closeness will always end in betrayal. Pluto's symbolism concerns power and vulnerability; Chiron's concerns the tender place that seeks protection. Neither establishes what a partner has done.",
    communication: "Notice the sequence of an argument: what happened, what you inferred, what you felt, and what you asked for. Mercury describes expression; Mars describes assertion. A direct request gives both functions a place without making disagreement a threat to the bond.",
    boundaries: "Approval-seeking can disguise an unmet need as generosity. Venus describes what you value; Mars the capacity to say yes or no. Try naming a preference before adjusting it to another person's response.",
    projection: "Relationship shadow work begins with a specific charge: the quality that fascinates or irritates you in another. Projection is a possibility to explore, not a reason to dismiss real behavior. Venus speaks to attraction, the Moon to emotional security, Mars to assertion and Chiron to sensitive points.",
  };
  const placements = context.split("\n").filter((line) => /^(Venus|Moon|Mars|Chiron): (?:\d+°\d+′ |about \d+° )?(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)(?! or )/.test(line));
  const signThemes: Record<string, string> = { Aries: "directness and room to initiate", Taurus: "consistency and embodied reassurance", Gemini: "curiosity and spoken exchange", Cancer: "emotional safety and belonging", Leo: "warmth and visible appreciation", Virgo: "practical care without perfectionism", Libra: "reciprocity without suppressing disagreement", Scorpio: "trust without control", Sagittarius: "honesty and space to explore", Capricorn: "reliability without over-responsibility", Aquarius: "independence with emotional presence", Pisces: "compassion with clear boundaries" };
  const natal = placements.map((line) => {
    const sign = Object.keys(signThemes).find((name) => line.includes(name));
    return `- **${line.replace(/ \(Rx\)/, " · retrograde")}** — explore ${sign ? signThemes[sign] : "the needs of this placement"}.`;
  });
  const contacts = context.match(/Relationship aspects:\n([^\n]+)/)?.[1];
  const functions: Record<string, string> = { Venus: "affection and values", Moon: "emotional security", Mars: "desire and assertion", Chiron: "sensitivity and repair", Sun: "identity", Mercury: "communication", Jupiter: "belief and growth", Saturn: "commitment and boundaries", Uranus: "independence", Neptune: "idealization and imagination", Pluto: "power and vulnerability", Ascendant: "how you meet others" };
  const aspectReadings = (contacts ?? "").split("; ").slice(0, 3).flatMap((contact) => {
    const match = contact.match(/^(\w+) (Conjunction|Square|Opposition|Trine|Sextile) (\w+) \(orb (\d+\.\d+)°\)$/);
    if (!match) return [];
    const [, a, aspect, b] = match;
    const needs = `${functions[a] ?? a} and ${functions[b] ?? b}`;
    const meaning = aspect === "Square" ? `Tension between ${needs} may become an argument when only one need is voiced. Name both before deciding what to do.`
      : aspect === "Opposition" ? `Watch whether ${needs} are assigned to opposite people: “I need this; you always need that.” Try finding some of each need in yourself.`
      : aspect === "Conjunction" ? `${needs} may feel inseparable. Ask which need is driving your response in this particular encounter.`
      : `There is a potential cooperative channel between ${needs}. Use it deliberately: describe a need clearly, then choose one action that supports it.`;
    return [`- **${contact}** — ${meaning}`];
  });
  const chartSection = natal.length ? `\n\n### Your relationship signatures\n\n${natal.join("\n")}${aspectReadings.length ? `\n\n### Closest relationship contacts\n\n${aspectReadings.join("\n\n")}` : ""}` : "\n\nNo saved chart is available, so I cannot identify your Venus, Moon, Mars or Chiron placements. Add your birth data for a chart-specific relationship reading.";
  return { key: "Relationships", keywords: ["relationships"], text: `### Relationships · ${theme}\n\n${themes[theme]}${chartSection}\n\n### One concrete inquiry\n\nThink of one recent encounter. What did the other person actually do, what meaning did you give it, and what need remained unspoken?${/compatib|synastr|partner.*chart/i.test(message) ? " A compatibility comparison needs both people's birth data; your chart alone cannot establish the dynamic between two charts." : ""}` };
}