import { SIGNS, type PlanetKey } from "./astro";

export const HOUSE_THEMES = [
  "", "self, body and the mask of emergence", "resources, worth and the body's wisdom", "mind, siblings and everyday speech",
  "roots, ancestry and the inner home", "creativity, play and the radiant child", "service, health and sacred ritual",
  "partnership and the projected Other", "intimacy, death-rebirth and shared power", "philosophy, pilgrimage and higher mind",
  "vocation, legacy and public destiny", "community, ideals and the future", "the unconscious, solitude and the collective dream",
];

const ELEMENT_TONE: Record<string, string> = {
  Fire: "through spirit, courage and the urge to ignite",
  Earth: "through embodiment, patience and tangible form",
  Air: "through ideas, relationship and the clarity of perspective",
  Water: "through feeling, empathy and the depths of the psyche",
};

export function placementReading(key: PlanetKey, sign: number, house?: number) {
  const s = SIGNS[sign];
  const h = house ? ` In the ${ordinal(house)} house, this plays out in the arena of ${HOUSE_THEMES[house]}.` : "";
  const base: Record<PlanetKey, string> = {
    Sun: `Your solar Self shines as ${s.archetype}, expressing identity ${ELEMENT_TONE[s.element]}.`,
    Moon: `Your emotional body is nourished ${ELEMENT_TONE[s.element]}; the inner child seeks the safety of ${s.archetype}.`,
    Mercury: `Your mind speaks in the voice of ${s.archetype}, thinking ${ELEMENT_TONE[s.element]}.`,
    Venus: `You love and value ${ELEMENT_TONE[s.element]}; your anima of beauty wears the mask of ${s.archetype}.`,
    Mars: `Your will acts ${ELEMENT_TONE[s.element]}; desire moves as ${s.archetype}.`,
    Jupiter: `Faith and meaning expand ${ELEMENT_TONE[s.element]}; grace arrives via ${s.archetype}.`,
    Saturn: `Your threshold guardian demands mastery ${ELEMENT_TONE[s.element]}; maturity is earned as ${s.archetype}.`,
    Uranus: `Your generation awakens ${ELEMENT_TONE[s.element]} — lightning breaks open the old order of ${s.name}.`,
    Neptune: `Your generation dreams ${ELEMENT_TONE[s.element]}, dissolving boundaries around ${s.archetype}.`,
    Pluto: `Your generation is metamorphosed ${ELEMENT_TONE[s.element]}; the underworld initiates through ${s.name}.`,
    Chiron: `Your sacred wound lives where ${s.archetype} was once unseen — and the medicine you carry for others grows from that very place.`,
    "North Node": `Your soul is pulled toward the lessons of ${s.archetype}, ${ELEMENT_TONE[s.element]}.`,
  };
  return base[key] + h;
}

export const ASPECT_MEANING: Record<string, string> = {
  Conjunction: "fuse into a single archetypal complex — amplifying each other, for better and for shadow.",
  Sextile: "form a cooperative channel; latent talents await conscious activation.",
  Square: "create dynamic friction — a crucible that forges strength through conflict.",
  Trine: "flow in natural harmony; a gift so easy it may go unnoticed until honored.",
  Opposition: "stand as polarity — often projected onto others until integrated as a whole.",
};

export const QUANTUM_FRAME: Record<string, string> = {
  Conjunction: "A new eigenstate is seeding: potentials are densely entangled and waiting for your attention to choose a form.",
  Sextile: "Probability waves gently constructive — a small act of observation tips the field toward opportunity.",
  Square: "Interference pattern detected. The unconscious pattern is loud; observing it without reacting collapses it into awareness.",
  Trine: "Coherent resonance: the field supports you. Intend clearly and let synchronicity respond.",
  Opposition: "Superposition of opposites — both selves are real. Hold the tension until a third, transcendent option appears.",
};

export const CHIRON_SIGN: string[] = [
  "Wound of existence: 'Do I have the right to be here, to take up space?' Gift: you teach others to claim courage and initiate their own lives.",
  "Wound of scarcity and body-worth. Gift: you restore people's trust in the senses, nature and their inherent value.",
  "Wound of being misunderstood or silenced. Gift: you become a translator of souls, giving words to the unspeakable.",
  "Wound of the nest — insecure belonging or mothering. Gift: you create sanctuary and emotional home for the orphaned.",
  "Wound of unseen radiance — creativity shamed or ignored. Gift: you mirror others' brilliance and heal the inner child's joy.",
  "Wound of never being good enough. Gift: you become a practical healer, sanctifying imperfection and daily ritual.",
  "Wound of relationship — love that felt conditional or unbalanced. Gift: you guide others toward fair, soul-honest partnership.",
  "Wound of betrayal, power or taboo. Gift: you accompany people through their underworld and back to life.",
  "Wound of meaning — faith broken or truth denied. Gift: you become a teacher of lived wisdom, not dogma.",
  "Wound of authority — absent or harsh fathering. Gift: you model humane, grounded leadership and earned self-trust.",
  "Wound of alienation — feeling like the outsider. Gift: you build communities where every misfit belongs.",
  "Wound of boundarylessness and spiritual abandonment. Gift: you channel compassion and mystical healing for the collective.",
];

export const CHIRON_HOUSE: string[] = ["",
  "The wound is carried in the body and self-image; healing comes by inhabiting yourself fully.",
  "The wound touches money and self-worth; healing comes through valuing your own gifts.",
  "The wound lives in early learning and voice; healing comes through speaking and writing.",
  "The wound lives in the family of origin; healing comes through re-parenting and ancestral work.",
  "The wound touches creativity, romance and children; healing comes through play.",
  "The wound shows in health and work; healing comes through compassionate routine.",
  "The wound surfaces in partnerships; healing comes through conscious relating.",
  "The wound touches intimacy, trust and loss; healing comes through shadow work.",
  "The wound touches belief; healing comes through pilgrimage and study.",
  "The wound touches vocation and recognition; healing comes by leading as yourself.",
  "The wound touches friendship and belonging; healing comes through chosen tribe.",
  "The wound lives in the unconscious; healing comes through dreams, solitude and prayer.",
];

export const CHIRON_PRACTICES = [
  "Write a letter from your adult Self to your child-self at the age the wound began.",
  "Name the one thing you most wish someone had said to you — then say it to someone else this week.",
  "Place a hand on your heart, breathe into the wound, and ask: 'What medicine do you hold?'",
  "Notice who comes to you for help. Your Chiron gift is usually what they seek.",
];

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export const DREAM_SYMBOLS: { words: string[]; archetype: string; meaning: string }[] = [
  { words: ["shadow", "monster", "chase", "chased", "attacker", "stranger", "intruder", "dark figure"], archetype: "Shadow", meaning: "Disowned parts of the self seeking integration." },
  { words: ["woman", "goddess", "lover", "queen", "mermaid"], archetype: "Anima", meaning: "The inner feminine — soul, feeling and receptivity." },
  { words: ["man", "king", "hero", "soldier", "guide"], archetype: "Animus", meaning: "The inner masculine — logos, direction and agency." },
  { words: ["mandala", "circle", "temple", "child", "light", "golden"], archetype: "Self", meaning: "Wholeness; the organizing center of the psyche." },
  { words: ["water", "ocean", "sea", "flood", "river", "lake"], archetype: "Unconscious", meaning: "The emotional depths and collective unconscious (Neptune/Moon)." },
  { words: ["house", "room", "door", "basement", "attic"], archetype: "Psyche-as-House", meaning: "Floors are layers of consciousness; hidden rooms are undiscovered potential." },
  { words: ["death", "dying", "funeral", "snake", "fire"], archetype: "Transformation", meaning: "Plutonian rebirth — something ends so something truer can begin." },
  { words: ["flying", "falling", "sky", "bird"], archetype: "Transcendence", meaning: "Uranian liberation or loss of grounding." },
  { words: ["wound", "blood", "injury", "hospital", "doctor", "healer"], archetype: "Wounded Healer", meaning: "Chironic material — the place of hurt becoming medicine." },
  { words: ["mother", "grandmother", "baby"], archetype: "Great Mother", meaning: "Nurture, dependency and the maternal complex." },
  { words: ["old man", "teacher", "wizard", "sage"], archetype: "Wise Old One", meaning: "The inner guide offering meaning." },
  { words: ["trickster", "clown", "joke", "fox"], archetype: "Trickster", meaning: "Disruption that exposes rigidity and invites play." },
];

export function detectSymbols(text: string) {
  const t = text.toLowerCase();
  return DREAM_SYMBOLS.filter((s) => s.words.some((w) => new RegExp(`\\b${w}`).test(t)));
}
