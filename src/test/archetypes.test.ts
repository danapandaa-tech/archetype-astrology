import { describe, expect, it } from "vitest";
import { ARCHETYPE_KEYS, ARCHETYPES, canonicalResult, QUIZ, scoreQuiz, SIGN_ARCHETYPES, type QuizResult } from "@/lib/archetypes";
import { SIGNS } from "@/lib/astro";
import { ASTROLOGER_DEMOS, selectDemo } from "@/lib/demo-responses";

describe("canonical twelve archetypes", () => {
  it("maps each sign to its archetype everywhere the name is shown", () => {
    const expected = { Aries: "Innocent", Taurus: "Ruler", Gemini: "Jester", Cancer: "Orphan", Leo: "Hero", Virgo: "Caregiver", Libra: "Lover", Scorpio: "Magician", Sagittarius: "Explorer", Capricorn: "Sage", Aquarius: "Rebel", Pisces: "Creator" };
    expect(SIGN_ARCHETYPES).toEqual(expected);
    expect(Object.fromEntries(SIGNS.map((s) => [s.name, s.archetype.replace("the ", "")]))).toEqual(expected);
    for (const [sign, name] of Object.entries(expected)) {
      expect(ARCHETYPES[name as keyof typeof ARCHETYPES].sign).toBe(sign);
      expect(ASTROLOGER_DEMOS.find((d) => d.key === sign)?.text).toContain(`${sign} — the ${name}`);
      expect(selectDemo("astrologer", `Tell me about the ${name}`).key).toBe(name);
    }
  });

  it("gives every archetype the same chance in the quiz", () => {
    const options = QUIZ.flatMap((q) => q.options);
    for (const key of ARCHETYPE_KEYS) {
      expect(options.filter((o) => o.a === key)).toHaveLength(4);
      expect(options.some((o) => o.a === key && o.shadow)).toBe(true);
    }
    expect(Object.keys(scoreQuiz(QUIZ.map(() => 0)).scores)).toEqual([...ARCHETYPE_KEYS]);
  });

  it("reads quiz results saved under the former names", () => {
    const old = { id: "1", date: 0, scores: { Sage: 2, Healer: 4, Sovereign: 3 }, shadow: { Healer: 1 }, dominant: ["Healer", "Sovereign", "Sage"], shadowLead: "Healer" } as unknown as QuizResult;
    const result = canonicalResult(old);
    expect(result.dominant).toEqual(["Caregiver", "Ruler", "Sage"]);
    expect(result.shadowLead).toBe("Caregiver");
    expect(result.scores).toMatchObject({ Caregiver: 4, Ruler: 3, Sage: 2, Jester: 0 });
    expect(canonicalResult(result)).toEqual(result);
  });
});
