import { keywordScore, MODERN_DREAM_SOURCE, relationshipReading, TRADITIONAL_SYMBOLS, type DreamLens } from "./symbolic-readings";
import { SIGN_ARCHETYPES } from "./archetypes";

export type DemoMode = "astrologer" | "dream";
export type DemoEntry = { key: string; keywords: string[]; text: string };

const reflection = (title: string, body: string, question: string) => `### ${title}\n\n${body}\n\n*${question}*`;

const zodiac = [
  ["Aries", "The Innocent begins before there is proof. Hope makes the first step possible; its shadow mistakes urgency for truth and calls every warning a lack of faith.", "Where could you begin without declaring war on yourself?"],
  ["Taurus", "The Ruler tends what must last. Steadiness can become stewardship or a refusal to change; the same rootedness holds both potentials.", "What nourishes you, and what merely keeps you comfortable?"],
  ["Gemini", "The Jester moves between perspectives and lets the truth in sideways. Play makes room for the unknown; its shadow keeps talking to avoid meeting a feeling.", "Which conversation needs your presence more than your cleverness?"],
  ["Cancer", "The Orphan knows what it is to need shelter, and so knows how to offer it. Care can be a refuge or an enclosure; awareness makes a boundary that lets love breathe.", "What would it mean to belong without becoming responsible for everyone?"],
  ["Leo", "The Hero steps forward when it would be easier to stay unseen. Courage is not domination; its shadow confuses recognition with permission to exist.", "What could you offer even if no one applauded?"],
  ["Virgo", "The Caregiver listens to the small things. Discernment can serve life or become a tribunal of perfection; the difference is whether care includes you.", "Where could good enough become an act of tenderness?"],
  ["Libra", "The Lover seeks a meeting of equals. Harmony becomes coherent when disagreement is allowed into the room; its shadow exchanges truth for approval.", "What honest difference could deepen a relationship?"],
  ["Scorpio", "The Magician accompanies what is hidden. Depth does not require suffering; its shadow holds tightly to control when vulnerability asks for an open hand.", "What are you ready to witness without possessing it?"],
  ["Sagittarius", "The Explorer follows meaning beyond the familiar horizon. Faith can open inquiry or close it with certainty; wisdom remains willing to be surprised.", "Which belief could become a question again?"],
  ["Capricorn", "The Sage gives time a form. Responsibility becomes a container when it serves living needs, rather than a monument to endurance.", "What are you building that also makes room for rest?"],
  ["Aquarius", "The Rebel hears an unfamiliar possibility. Liberation asks for belonging as well as distance; its shadow mistakes emotional exile for independence.", "How could your difference become a bridge rather than a wall?"],
  ["Pisces", "The Creator feels the porous edges of the self and gives them form. Compassion needs a shoreline; coherence means keeping your own voice within the ocean of feeling.", "Which boundary could protect, rather than diminish, your sensitivity?"],
] as const;

const planets = [
  ["Chiron", ["chiron", "kiron", "wound", "wounded healer"], "The wound that becomes a way of knowing", "Chiron symbolizes the tender place where belonging can feel conditional. The Wounded Healer's gift is not the wound's disappearance; it is learning the terrain from the inside. The same sensitivity holds a superposition of potentials: old self-abandonment, or a new capacity to meet yourself with care. This is a symbolic reflection, not a claim about your particular sign or house.", "Where did you first learn you had to earn your place — and what would it feel like to stop earning it?"],
  ["Sun", ["sun", "identity", "solar"], "A center that does not need to conquer", "The Sun symbolizes conscious identity and the organizing Self. Its sign describes a style of expression; its house locates a sphere of life, not a fixed destiny. Jungian individuation asks for a center that can include the Shadow rather than banish it.", "What feels alive in you before anyone names it a success?"],
  ["Moon", ["moon", "emotion", "inner child"], "The feeling beneath the story", "The Moon symbolizes memory, instinct and the emotional body. A familiar response may hold both protection and confinement. The observer effect is a metaphor here: noticing a feeling can open a choice where repetition once seemed inevitable.", "What feeling needs a home rather than an explanation?"],
  ["Mercury", ["mercury", "communication", "mind"], "The messenger between worlds", "Mercury symbolizes thought and language, a psychopomp between conscious understanding and what has not yet found words. Its gift is translation; its shadow turns explanation into a defense against experience.", "What truth could you speak simply, without proving it?"],
  ["Venus", ["venus", "love", "relationship", "beauty"], "The value beneath the longing", "Venus symbolizes attraction, relationship and what we cherish. The Lover can seek meeting or disappear into approval. Entanglement is a metaphor for relationship, not a reason to surrender a separate self.", "Where could intimacy include your own desire?"],
  ["Mars", ["mars", "anger", "desire"], "A flame with a chosen direction", "Mars symbolizes assertion and desire. Anger can carry information without becoming a command. The mature gift of Mars is an action that protects life rather than a reflex that repeats an old battle.", "What boundary could you express without attacking?"],
  ["Jupiter", ["jupiter", "faith", "meaning"], "A horizon wide enough for doubt", "Jupiter symbolizes expansion and the search for meaning. The Sage grows through inquiry; its shadow inflates certainty. Possibility becomes useful when it meets one grounded act rather than a promise of endless abundance.", "Which possibility deserves a small experiment?"],
  ["Saturn", ["saturn", "boundary", "restriction"], "The pressure that builds a container", "Saturn symbolizes structure, time and responsibility. In superposition, the same heaviness holds two potentials: restriction that shrinks you, or structure that finally holds you. Awareness can help distinguish them. A Saturn–Moon contact, if present in a chart, can symbolize emotional containment; this demo does not establish that contact.", "What feeling in you is ready for a container, not a cure?"],
  ["Uranus", ["uranus", "awakening", "freedom"], "The lightning that opens a question", "Uranus symbolizes awakening and liberation from inherited patterns. The Rebel may disrupt compulsively or choose a truer form of belonging. Freedom is not a prediction of upheaval; it is an invitation to notice where a familiar identity has grown too narrow.", "What could you change without abandoning everything that holds you?"],
  ["Neptune", ["neptune", "spiritual", "illusion"], "An ocean with a shoreline", "Neptune symbolizes imagination, longing and the porous boundary between self and world. The Mystic's gift is compassion; its shadow confuses surrender with disappearance. Coherence is our metaphor for keeping discernment alive within wonder.", "Where does your intuition need a gentle reality check?"],
  ["Pluto", ["pluto", "transformation", "power"], "The power of an open hand", "Pluto symbolizes the underworld of buried feeling, power and renewal. Transformation does not demand catastrophe. The Alchemist begins by witnessing what has been hidden, allowing control and trust to be seen as different possibilities rather than one inevitable script.", "What could you release without erasing your own strength?"],
] as const;

const anglesAndAspects = [
  ["Ascendant", ["asc", "ascendant", "rising"], "The threshold of embodiment", "The Ascendant is the eastern horizon at birth: an angle, not a planet. It symbolizes how you enter experience. The Persona can be a useful doorway without becoming the whole house of the Self.", "Which way of meeting the world feels protective but no longer fully yours?"],
  ["Midheaven", ["mc", "midheaven", "vocation", "career"], "A calling beyond the performance", "The Midheaven is the chart's culminating angle, associated with vocation and public life. It is not automatically the tenth cusp in every house system. Calling becomes coherent when outer responsibility and inner meaning can speak to one another.", "What contribution matters even when the title falls away?"],
  ["Conjunction", ["conjunction", "conjunct"], "Two voices at one hearth", "A conjunction centers on 0° of angular separation, with an orb defining how close the contact is. Symbolically, two planetary functions share a hearth. Fusion can become collaboration or a difficulty telling their needs apart; the planets involved matter.", "Which intertwined needs could you name separately?"],
  ["Square", ["square", "squared"], "The friction that asks for movement", "A square centers on 90°, within a chosen orb. It symbolizes tension between functions, not a verdict of failure. The Shadow may appear where neither side is allowed to speak; conscious choice creates a third response rather than repeating the conflict.", "What action could honor both sides of an inner disagreement?"],
  ["Opposition", ["opposition", "opposite"], "The other end of the mirror", "An opposition centers on 180°, within a chosen orb. One pole may be lived consciously while the other is projected onto someone else. Integration does not erase difference; it gives both ends of the axis a place in awareness.", "What quality you see in another might also belong to you?"],
  ["Trine", ["trine"], "The gift that still needs your hand", "A trine centers on 120°, within a chosen orb. It symbolizes a potential ease between functions, not guaranteed good fortune. Flow can become creative participation or comfortable inertia; a gift becomes alive through use.", "Which natural capacity are you ready to practice deliberately?"],
] as const;

const extraArchetypes = [
  ["Innocent", "Trust is a way of beginning. It deepens when it can look at a hard fact without closing its eyes.", "What could you hope for and still see clearly?"],
  ["Orphan", "The one who was left out often learns how to leave a door open. Belonging grows through honest need, not through proof of hurt.", "Whom could you let know that you need something?"],
  ["Hero", "Courage serves something larger than winning. Its shadow keeps finding battles because rest feels like defeat.", "Which fight are you ready to set down?"],
  ["Jester", "Laughter can open a locked room or guard its door. Play becomes honest when the joke does not have to hide the feeling.", "What would you say if you were not being funny?"],
  ["Sage", "Knowledge ripens into wisdom when it can sit beside an unanswered feeling.", "What can you listen to without explaining?"],
  ["Caregiver", "Care becomes coherent when the one offering it is included in its circle.", "Could you receive care without earning it?"],
  ["Rebel", "Liberation has a direction; disruption alone can become another inherited pattern.", "What are you rebelling toward?"],
  ["Lover", "Devotion need not erase the self; intimacy can hold difference without making it exile.", "How could you court your own soul today?"],
  ["Magician", "Seeing hidden patterns invites responsibility, not ownership of another person's becoming.", "Where could you use your power transparently?"],
  ["Ruler", "Mature authority blesses what it leads; its shadow confuses control with safety.", "What could you guide without commanding?"],
  ["Explorer", "The pilgrimage can move inward; novelty is not the only doorway to freedom.", "What unfamiliar depth exists in one familiar place?"],
  ["Creator", "Imagination asks for embodiment rather than perfection. A small unfinished work can break an old spell of waiting.", "What could you make without asking it to prove your worth?"],
] as const;

/** Words visitors may still use for two renamed archetypes. */
const FORMER_NAMES: Record<string, string[]> = { Caregiver: ["healer"], Ruler: ["sovereign"] };

export const ASTROLOGER_DEMOS: DemoEntry[] = [
  ...planets.map(([key, keywords, title, body, question]) => ({ key, keywords: [...keywords], text: reflection(title, body, question) })),
  ...anglesAndAspects.map(([key, keywords, title, body, question]) => ({ key, keywords: [...keywords], text: reflection(title, body, question) })),
  ...zodiac.map(([key, body, question]) => ({ key, keywords: [key.toLowerCase(), SIGN_ARCHETYPES[key].toLowerCase()], text: reflection(`${key} — the ${SIGN_ARCHETYPES[key]}`, `${body} This is an archetypal lens, not an assertion that this sign occupies a particular place in your chart. Quantum potential is metaphor for the choices awareness makes available.`, question) })),
  ...extraArchetypes.map(([key, body, question]) => ({ key, keywords: [key.toLowerCase(), ...(FORMER_NAMES[key] ?? [])], text: reflection(`The ${key} within`, `${body} In Jungian language, the gift and its Shadow coexist; observing them can make a habitual pattern into a conscious choice.`, question) })),
];

const dreamSymbols = [
  ["Shadow", ["shadow", "dark figure", "chased", "monster"], "The half-seen figure", "The Shadow is what the conscious self has not yet admitted, not necessarily something hostile.", "Write one sentence in the figure's voice without correcting it.", "What part of you has been left outside the door?"],
  ["Anima/Animus", ["anima", "animus", "beloved", "lover"], "The mysterious beloved", "Anima and Animus can symbolize an inner other: qualities seeking relationship beyond the familiar identity, not fixed gender destinies.", "Name a quality of the beloved and find one small way to embody it yourself.", "What are you seeking outside that might also grow within?"],
  ["Self", ["self", "mandala", "circle", "center"], "The organizing center", "The Self symbolizes a wholeness larger than the ego. A circle can hold contradiction without demanding that one side vanish.", "Draw a circle and place two conflicting feelings inside it.", "What could belong together without being resolved?"],
  ["Persona", ["persona", "mask", "costume"], "The face you wear", "The Persona helps us meet the world; a mask may invite inquiry into where a social role has become too tight.", "Write who you are when no role is being performed.", "What part of you needs room behind the mask?"],
  ["Trickster", ["trickster", "clown", "jester", "fox"], "The interruption that loosens certainty", "The Trickster disrupts rigid meanings. Mischief can reveal a truth without requiring you to trust every impulse.", "Retell one rigid story about yourself with a gently absurd ending.", "Where could a little play loosen an old certainty?"],
  ["Great Mother", ["great mother", "mother", "womb"], "The shelter and its boundary", "The Great Mother can symbolize nourishment and enclosure. The dream's feeling helps distinguish care from engulfment.", "Name one kind of support you want and one boundary that makes it safe.", "What would nurturing without enclosure feel like?"],
  ["Wise Old One", ["wise old", "elder", "teacher", "old man", "old woman"], "The quiet guide", "The Wise Old One may personify an inner capacity for perspective, not an authority whose words must be obeyed.", "Write the guide's advice, then answer it in your own voice.", "What wisdom can you receive without surrendering discernment?"],
  ["Wounded Healer", ["wounded healer", "chiron", "wound", "injury"], "The tender instrument", "The Wounded Healer suggests that sensitivity can become understanding without making suffering a requirement.", "Offer the injured figure one sentence of care without trying to fix them.", "What tenderness could include you?"],
  ["Water", ["water", "sea", "ocean", "river", "flood"], "The moving emotional field", "Water may symbolize feeling and the unconscious; its depth and motion matter more than a universal dictionary meaning.", "Describe the water's movement, then name a feeling with a similar rhythm.", "What feeling could you meet without being swept away?"],
  ["House", ["house", "room", "basement", "home"], "The rooms of the psyche", "A house can symbolize the psyche: familiar rooms, hidden chambers and the foundations of belonging. A basement need not mean danger; it may hold what is not yet visited.", "Sketch the house and name a feeling for each room.", "Which room in you has been waiting for a light?"],
  ["Threshold", ["doorway", "threshold", "door", "gate"], "The figure at the doorway", "In Jung's map, the threshold can mark the boundary between the known self and what has not yet been admitted. A half-seen figure might carry Shadow qualities; your associations matter.", "Write down a quality you hesitate to claim, then let it speak one sentence on the page.", "What part of you have you left standing outside the door?"],
  ["Snake", ["snake", "serpent"], "The skin that no longer fits", "A serpent may evoke instinct, fear or renewal. Shedding is a symbolic possibility, not a forecast of an event.", "Name an identity that once protected you and now feels too small.", "What could you outgrow without rejecting your past?"],
  ["Flying", ["flying", "fly", "wings"], "The wider perspective", "Flight may express freedom or distance from embodied feeling. Notice whether the height felt joyful, lonely or precarious.", "Write what you could see from above, then bring one insight into a grounded action.", "What could freedom look like with your feet on the earth?"],
  ["Falling", ["falling", "fall", "drop"], "The moment without a foothold", "Falling may symbolize uncertainty or a loss of familiar control; it does not predict disaster.", "Recall the feeling just before the fall and name one available source of support.", "What support could you allow yourself to reach for?"],
  ["Teeth", ["teeth", "tooth"], "The voice and its vulnerability", "Teeth can evoke power, speech, appearance or change. The dreamer's own association is more useful than a fixed omen.", "Finish the sentence: the words I have been holding back are…",
   "What needs expression without a performance of strength?"],
  ["Death", ["death", "dead", "dying", "died"], "An ending held symbolically", "Dream death may symbolize an ending or transition; it is not a prediction of literal death. Pluto's underworld is a metaphor for meeting what an old identity can no longer contain.", "Write a farewell to one role you are reconsidering, without forcing yourself to let it go.", "What ending needs acknowledgment rather than a deadline?"],
  ["Child", ["child", "baby", "infant"], "The vulnerable beginning", "The child may carry new possibility or an early unmet need. Potential needs a container, not pressure to become remarkable.", "Ask the child what it needs and answer with one realistic act of care.", "What small beginning deserves protection?"],
  ["Forest", ["forest", "woods", "trees"], "The path beyond the familiar map", "The forest may symbolize entering an unconscious landscape where the ego's usual directions are less certain.", "Imagine one safe resting place in the forest and describe it in detail.", "What can you explore without demanding the whole map?"],
] as const;

export const DREAM_DEMOS: DemoEntry[] = dreamSymbols.map(([key, keywords, symbol, reading, practice, question]) => ({
  key, keywords: [...keywords],
  text: `**Symbols** — ${symbol}.\n\n**Archetypal Reading** — ${reading}\n\n**Cosmic Weather** — This is a prewritten symbolic lens, not a calculated transit reading. Chiron invites tenderness; Uranus, Neptune and Pluto offer metaphors of awakening, imagination and renewal. Awareness opens a field of possible responses, not a prediction.\n\n**Integration** — ${practice}\n\n*${question}*`,
}));

export function selectDemo(mode: DemoMode, message: string, context = ""): DemoEntry {
  if (mode === "astrologer" && /\b(relationships?|love|partner|partners|intimacy|romance|romantic|synastry|compatibility|betrayal|jealousy|boundaries)\b/i.test(message)) return relationshipReading(message, context);
  const normalized = message.toLowerCase();
  const words: string[] = normalized.match(/[a-z]+/g) ?? [];
  const library = mode === "dream" ? DREAM_DEMOS : ASTROLOGER_DEMOS;
  let best: DemoEntry | undefined;
  let score = 0;
  for (const entry of library) {
    const next = keywordScore(message, entry.keywords);
    const directTopic = words.includes(entry.key.toLowerCase());
    if (next > score || (next > 0 && next === score && directTopic)) { score = next; best = entry; }
  }
  return best ?? { key: "General", keywords: [], text: mode === "dream"
    ? "**Symbols** — An image seeking your own associations.\n\n**Archetypal Reading** — Rather than fixing the dream into one meaning, notice the feeling that remains after waking. The psyche may hold several possibilities at once.\n\n**Cosmic Weather** — This demo offers symbolic reflection, not a calculated transit or a prediction. Quantum language is metaphor for conscious choice.\n\n**Integration** — Give the strongest image a voice and write three sentences without interpreting them.\n\n*What does this image ask you to feel before you explain it?*"
    : reflection("Give the question a shape", "Which part of your question feels most alive: emotional security, a relationship, a recurring wound or a decision? Naming one concrete situation lets us explore it through the appropriate planetary language. This local library uses authored interpretations rather than live AI.", "What happened recently that brought this question to you?") };
}

export function retrieveDreamSymbols(message: string) {
  const body = message.replace(/^Dream \"[^\n]*\":\n/, "");
  return dreamSymbols.filter(([, keywords]) => keywordScore(body, keywords) > 0);
}

export function dreamReading(message: string, lens: DreamLens = "compare") {
  const matches = retrieveDreamSymbols(message);
  if (!matches.length) return "### An image not yet in the library\n\nNo supported symbol was recognized in this dream. I cannot retrieve a source-based interpretation for it yet.\n\nWhich image stayed with you, and did it feel comforting, frightening or unfamiliar?";
  const sections = matches.map(([key, , title, modern, practice, question]) => {
    const traditional = TRADITIONAL_SYMBOLS[key];
    return `### ${key} · ${title}\n\n${lens !== "modern" && traditional ? `**Traditional · ${traditional.tradition}**\n\n${traditional.reading}\n\n[Tradition reference](${traditional.source})\n\n` : ""}${lens !== "traditional" ? `**Modern · Jungian / depth psychology**\n\n${modern}\n\n` : ""}**Personal association** · ${question}\n\n**Integration** · ${practice}`;
  });
  return `### ${lens === "compare" ? "Traditional & modern readings" : lens === "traditional" ? "Traditional readings" : "Modern readings"}\n\n${sections.join("\n\n---\n\n")}\n\n### The dream as a whole\n\n${matches.length > 1 ? `You described ${matches.map(([key]) => key.toLowerCase()).join(", ")}. Their sequence matters: what changed between the first image and the last, and how did your feeling change with it?` : "What was happening before this image appeared, and what changed afterward?"}\n\nContemporary dream research examines links with waking concerns, memory and emotion; it does not validate a universal symbol dictionary. [Research overview](${MODERN_DREAM_SOURCE})\n\n*Traditional entries above distinguish recorded dream beliefs from mythic parallels; modern entries are interpretive possibilities, not clinical findings.*`;
}