# Archetype Astrology

Build Archetype Astrology: an archetypal depth psychology and quantum astrology web app combining accurate natal chart calculations, transpersonal astrology, and quantum potential readings.

Core Features & Architecture:
1. Natal Chart & Astronomical Engine:
   - Accurate birth chart calculation (Date, Time, Location with geocoding/timezone support).
   - Calculates Sun, Moon, Ascendant/Rising, all houses, and planetary placements.
   - Core emphasis on Chiron (the Wounded Healer, sacred wounds, and soul integration) and the transpersonal outer planets (Uranus for awakening, Neptune for transcendent imagination, Pluto for deep metamorphosis).
   - Major aspects calculation (Conjunction, Opposition, Trine, Square, Sextile) with orb tolerances and archetypal interpretations.

2. Quantum Transits & Probability Horizon:
   - Daily & current transit interpretations framed through quantum mechanics and consciousness (superposition of potentials, observer effect collapsing unconscious patterns into conscious awareness).
   - Real-time lunar phase tracker with ritual prompts and meditative integration.

3. The Jungian Mirror & Healing Modules:
   - Chiron Healing Sanctuary: deep dive into Chiron placement, childhood wounding, and personal gift transmutations.
   - Dream Interpreter: log dreams, analyze archetypal symbols (Anima/Animus, Shadow, Self), and synthesize astrological transits with subconscious dream patterns.
   - Archetype Discovery Quiz & Spiritual Profile: interactive assessments to map dominant psychological archetypes and shadow tendencies.
   - Daily Quantum Journal & Reflections with persistent user history.

4. Built-in AI Quantum Astrologer:
   - Interactive conversational Astrologer capable of answering deep questions about birth charts, relational dynamics, Chiron lessons, and current transits.
   - Seamless streaming responses with contextual awareness of user's saved chart.

5. Design & User Experience:
   - Deep celestial aesthetic: velvety night-sky backgrounds, iridescent nebula glows, starlight gold and amethyst accents, refined typography, and smooth transitions.
   - Fully responsive layout with polished desktop header and mobile cosmic navigation.
   - Browser-only persistence for user birth charts, journal entries, and quiz results.

## How the numbers are made

- **Chart math runs in the browser** with [astronomy-engine](https://github.com/cosinekitty/astronomy). Chiron is interpolated from an embedded NASA JPL Horizons table (1900–2100). A place name typed into the search, or given as a birth place in a live chat, is sent to Open-Meteo to find coordinates. A live reading also sends your question and chart summary to our model.
- **Unknown birth times stay unknown.** Tick "I don't know my birth time" and the Ascendant, houses and Moon aspects are left out. Birth details typed to the Astrologer are calculated by the same code: a date alone gives the signs, and a time and place add the Ascendant, houses and exact Moon. The model is told to name only those placements.
- **Timing answers use a calculated calendar.** Live readings get the Moon's signs and void of course periods, and the planets' sign changes, for the next 30 days.
- **Rectification gives candidate fits, not a confirmed birth time.** It tests each minute around a starting time with two simplified traditional methods (prenatal syzygy and prenatal epoch) and reports the angular error in degrees and arcminutes: Exact under 0.25°, Close under 1°, Moderate under 2.5°, Weak beyond that.
- **Interpretations are symbolic.** Quantum language is metaphor, and the Astrologer runs from an authored local library unless you choose Live.

## Live readings

Live readings come from astro-seer, our astrology engine built on a 31B open-weights model hosted on Adaption; a fine-tuned version is in active training on our own 20,000-row corpus. They appear when `ADAPTION_API_KEY` and `DATABASE_URL` are set on the server (`ADAPTION_MODEL` picks the model).

- **Limits:** 3 readings a day per visitor and 50 a day overall, resetting at midnight UTC, with at most 600 output tokens and 45 seconds each. The caps live in `src/lib/demo-limits.server.ts`.
- **Owner access:** set `OWNER_ACCESS_CODE` (or `OWNER_ACCESS_KEY`) on the server (16 characters or more), then enter it once per browser under "Have an access code?". It gives 30 live readings a day, counted separately from the visitors' 50. Change the code to revoke it everywhere.
- **Counting:** each reading is counted in Postgres (`ai_usage`, created on first use) before the model is called, so a failed call still counts. If the count cannot be stored, the model is not called.
- **Privacy:** the visitor's IP address is never stored, only a keyed hash that changes every day.
- **Fallback:** a capped or failed request shows a reading from the authored library and says so.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/9114361f-8ad2-44f2-be90-d26133626039).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
