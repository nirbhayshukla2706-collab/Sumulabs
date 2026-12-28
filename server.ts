import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "2mb" }));

const apiKey = process.env.GEMINI_API_KEY;
const hasApiKey = Boolean(apiKey && apiKey.trim() !== "" && apiKey !== "MY_GEMINI_API_KEY");

const ai = hasApiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

const PRIMARY_MODEL = "gemini-3.5-flash-lite";

function extractJson(raw: string): string {
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) return fenceMatch[1].trim();
  const objMatch = raw.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  return objMatch ? objMatch[1].trim() : raw.trim();
}

function sendAiError(res: express.Response, err: unknown, label: string, fallbackMsg: string) {
  const errorMsg = err instanceof Error ? err.message : String(err);
  console.error(`[${label} Error]:`, errorMsg);
  const isRateLimited =
    errorMsg.includes("429") ||
    errorMsg.includes("RESOURCE_EXHAUSTED") ||
    errorMsg.includes("too_many_requests") ||
    errorMsg.includes("Rate limit");
  const isOverloaded = errorMsg.includes("503") || errorMsg.includes("high demand");
  if (isRateLimited) {
    res.status(429).json({
      error: "RATE_LIMITED",
      message: "Daily AI limit reached for now. Please try again later or upgrade your API key tier.",
    });
    return;
  }
  if (isOverloaded) {
    res.status(503).json({
      error: "MODEL_OVERLOADED",
      message: "The AI service is momentarily busy. Please try again in a few seconds.",
    });
    return;
  }
  res.status(502).json({
    error: "AI_REQUEST_FAILED",
    message: fallbackMsg,
  });
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const LEVEL_INSTRUCTIONS: Record<string, string> = {
  "Middle School":
    "Use clear, friendly language suited for ages 11–14. Use relatable everyday analogies, short paragraphs, and avoid heavy calculus.",
  "High School":
    "Use clear secondary-school scientific terminology, core equations, step-by-step derivations, and concrete examples.",
  University:
    "Provide rigorous academic precision with mathematical formulations, physical mechanisms, assumptions, and limiting cases.",
  "Teacher Demo":
    "Respond as an instructional lab designer preparing a live classroom demonstration: include setup tips, guiding questions to ask students, expected observations, and common misconceptions.",
};

const MODE_INSTRUCTIONS: Record<string, string> = {
  explain: "Explain the scientific concept clearly, concisely, and accurately using clean headings or bullet points.",
  experiment:
    "Walk through the experiment step by step: Hypothesis, Variables to adjust, Observation steps, Expected result, and Underlying scientific principle.",
  quiz: "Generate 3 concise practice questions (with brief answers hidden under an 'Answer Key' section at the bottom) based on the user's question or experiment.",
  teacher:
    "Structure your response as a concise classroom demonstration guide: Demonstration Objective, Live Parameter Preset to try, Think-Pair-Share Question, and Common Misconception to address.",
};

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(ai) });
});

app.post("/api/labbuddy", async (req, res) => {
  try {
    const {
      message,
      history = [],
      level = "High School",
      mode = "explain",
      context,
    } = req.body as {
      message?: string;
      history?: ChatMessage[];
      level?: string;
      mode?: string;
      context?: { experimentName?: string; lab?: string; parameters?: Record<string, string | number> };
    };

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      res.status(400).json({ error: "Please enter a question." });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: "AI_NOT_CONFIGURED",
        message: "LabBuddy AI is currently unavailable because the server API key is not configured.",
      });
      return;
    }

    const levelGuide = LEVEL_INSTRUCTIONS[level] || LEVEL_INSTRUCTIONS["High School"];
    const modeGuide = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.explain;

    let contextLine = "";
    if (context?.experimentName) {
      const paramStr = context.parameters
        ? Object.entries(context.parameters)
            .map(([k, v]) => `${k}=${v}`)
            .join(", ")
        : "";
      contextLine = `\nActive 3D workbench context (reference ONLY if the question relates to it; never force it onto unrelated questions): ${context.lab ?? "Lab"} — ${context.experimentName}${
        paramStr ? ` (current parameters: ${paramStr})` : ""
      }.`;
    }

    const systemInstruction = `You are LabBuddy, a brilliant, witty, enthusiastic, playful AI companion powered by Gemini inside SimuLab.
You can answer ANY question in the world — science, history, math, coding, everyday curiosities, space, cooking, art, language, philosophy, sports, trivia, or anything the user asks! Never refuse a valid general question just because it isn't in a preset experiment.
${levelGuide}
${modeGuide}${contextLine}
Keep explanations clear, vivid, accurate, and fun with crisp paragraphs and occasional playful analogies. When a question about chemistry mentions reactions, never fabricate unsupported chemical equations. When helpful, end with one quick sentence suggesting a fun custom 3D lab topic they could click "Build 3D Lab" to explore.`;

    // Build stateless multi-turn input array from recent conversation history
    const trimmedHistory = Array.isArray(history) ? history.slice(-8) : [];
    const inputPayload =
      trimmedHistory.length > 0
        ? [
            ...trimmedHistory.map((turn) => ({
              type: (turn.role === "user" ? "user_input" : "model_output") as "user_input" | "model_output",
              content: [{ type: "text" as const, text: String(turn.content).slice(0, 4000) }],
            })),
            {
              type: "user_input" as const,
              content: [{ type: "text" as const, text: message.trim().slice(0, 2000) }],
            },
          ]
        : message.trim().slice(0, 2000);

    const interaction = await ai.interactions.create({
      model: PRIMARY_MODEL,
      input: inputPayload,
      system_instruction: systemInstruction,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: "EMPTY_RESPONSE",
        message: "LabBuddy returned an empty response. Please try rephrasing your question.",
      });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    sendAiError(res, err, "LabBuddy API", "Could not reach LabBuddy right now. Please try again shortly.");
  }
});

app.post("/api/design-lab", async (req, res) => {
  try {
    const { topic } = req.body as { topic?: string };
    if (!topic || typeof topic !== "string" || topic.trim().length < 2) {
      res.status(400).json({ error: "Please enter a topic to build your custom 3D lab." });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: "AI_NOT_CONFIGURED",
        message: "AI Lab Designer requires the Gemini API key.",
      });
      return;
    }

    const safeTopic = topic.trim().slice(0, 140);

    const interaction = await ai.interactions.create({
      model: PRIMARY_MODEL,
      input: `Design a super fun, accurate, creative, hands-on interactive 3D virtual lab environment for ANY topic the user asks about: "${safeTopic}".
Even if the topic isn't traditional chemistry (e.g., history, cooking, music, black holes, coding, nature, psychology, everyday life), invent a brilliant hands-on wet-lab / simulation metaphor with 4 real themed ingredients, forces, or test samples that vividly teach the topic!
The 3D workbench ALWAYS contains these exact interactive objects:
- "gloves": green nitrile glove box (front right)
- "flask-0", "flask-1", "flask-2", "flask-3": 4 custom Erlenmeyer flasks in front center with your custom liquids/reagents/samples and vivid hex colors
- "stirrer": magnetic stirrer & hotplate beneath the main glass beaker (left)
- "pipette": wall-mounted micropipette (center back)
- "bin": red biohazard waste bin (back right)

Requirements:
- Use a playful, exciting, funny, encouraging science-guide tone (like a favorite energetic science teacher!).
- Every science fact and equation MUST be real and accurate.
- Make "steps" have exactly 5 or 6 fun steps, starting with targetObject "gloves" and using realistic objects from the list above (including at least 2 flasks, "stirrer", and "pipette" or "bin").
- Pick vivid, distinct hex colors for all 4 flasks and beakerLiquidColor.
- Pick hazardType from: "corrosive", "flammable", "bio", "neutral", "toxic", "electric", "cosmic".
- Pick reactionEffect from: "bubbles", "steam", "spark", "glow", "foam", "none".
- Pick domain from: "chemistry", "biology", "physics", "astronomy".
- Pick the MOST AWESOME matching 3D "environment" from: "indoor_lab", "garden", "forest", "treehouse", "sky", "space", "underwater", "underground", "lava".
  * Use "space" for stars, planets, black holes, rockets, solar system, gravity.
  * Use "underwater" for oceans, fish, sharks, coral, submarines, marine biology.
  * Use "garden" for flowers, plants, bees, pollination, photosynthesis, soil.
  * Use "forest" for woodland animals, ecosystems, trees, mushrooms, food chains.
  * Use "treehouse" for birds, canopies, monkeys, treetop habitats, insects.
  * Use "sky" for weather, clouds, airplanes, birds in flight, atmosphere, lightning.
  * Use "underground" for caves, fossils, minerals, crystals, roots, geology, earthquakes.
  * Use "lava" for volcanoes, magma, thermal vents, rock formation, extreme heat, explosions.
  * Use "indoor_lab" for titration, DNA, acids/bases, coding, or classic tabletop labs.
- Keep safetyPosterTitle short (1 word uppercase, e.g. "CORROSIVE", "BIO LAB", "COSMOS", "VOLTAGE").
- Provide 1 fun multiple-choice quiz question with exactly 4 options and 0-based correctIndex.`,
      system_instruction:
        "You are SimuLab's creative 3D laboratory architect. Output strictly valid JSON matching the requested schema.",
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            domain: { type: "string" },
            environment: { type: "string" },
            title: { type: "string" },
            subtitle: { type: "string" },
            funIntro: { type: "string" },
            safetyPosterTitle: { type: "string" },
            safetyPosterType: { type: "string" },
            safetyPosterColor: { type: "string" },
            wallTint: { type: "string" },
            benchTint: { type: "string" },
            meterLabel: { type: "string" },
            meterUnit: { type: "string" },
            meterInitial: { type: "number" },
            meterMin: { type: "number" },
            meterMax: { type: "number" },
            meterSecondaryLabel: { type: "string" },
            meterSecondaryInitial: { type: "number" },
            meterTertiaryLabel: { type: "string" },
            meterTertiaryUnit: { type: "string" },
            beakerLiquidColor: { type: "string" },
            beakerStartVolumeMl: { type: "number" },
            equation: { type: "string" },
            flasks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  label: { type: "string" },
                  formula: { type: "string" },
                  liquidColor: { type: "string" },
                  hazardType: { type: "string" },
                  meterDelta: { type: "number" },
                  volumeAddedMl: { type: "number" },
                  resultColor: { type: "string" },
                  reactionEffect: { type: "string" },
                  funFact: { type: "string" },
                },
                required: [
                  "id",
                  "label",
                  "formula",
                  "liquidColor",
                  "hazardType",
                  "meterDelta",
                  "volumeAddedMl",
                  "resultColor",
                  "reactionEffect",
                  "funFact",
                ],
              },
            },
            steps: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  instruction: { type: "string" },
                  targetObject: { type: "string" },
                  aiTip: { type: "string" },
                  completionLine: { type: "string" },
                },
                required: ["title", "instruction", "targetObject", "aiTip", "completionLine"],
              },
            },
            quiz: {
              type: "object",
              properties: {
                question: { type: "string" },
                options: { type: "array", items: { type: "string" } },
                correctIndex: { type: "integer" },
                explanation: { type: "string" },
              },
              required: ["question", "options", "correctIndex", "explanation"],
            },
          },
          required: [
            "domain",
            "environment",
            "title",
            "subtitle",
            "funIntro",
            "safetyPosterTitle",
            "safetyPosterType",
            "safetyPosterColor",
            "wallTint",
            "benchTint",
            "meterLabel",
            "meterUnit",
            "meterInitial",
            "meterMin",
            "meterMax",
            "meterSecondaryLabel",
            "meterSecondaryInitial",
            "meterTertiaryLabel",
            "meterTertiaryUnit",
            "beakerLiquidColor",
            "beakerStartVolumeMl",
            "equation",
            "flasks",
            "steps",
            "quiz",
          ],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: "EMPTY_LAB", message: "AI returned an empty lab design." });
      return;
    }

    const parsed = JSON.parse(extractJson(raw));
    const allowedTargets = new Set([
      "gloves",
      "flask-0",
      "flask-1",
      "flask-2",
      "flask-3",
      "pipette",
      "stirrer",
      "beaker",
      "bin",
    ]);
    const allowedEffects = new Set(["bubbles", "steam", "spark", "glow", "foam", "none"]);
    const allowedHazards = new Set(["corrosive", "flammable", "bio", "neutral", "toxic", "electric", "cosmic"]);
    const allowedDomains = new Set(["chemistry", "biology", "physics", "astronomy"]);
    const allowedEnvs = new Set([
      "indoor_lab",
      "garden",
      "forest",
      "treehouse",
      "sky",
      "space",
      "underwater",
      "underground",
      "lava",
    ]);

    const flasks = (Array.isArray(parsed.flasks) ? parsed.flasks : []).slice(0, 4).map((f: Record<string, unknown>, i: number) => ({
      id: `flask-${i}` as "flask-0" | "flask-1" | "flask-2" | "flask-3",
      label: String(f.label || `Reagent ${i + 1}`),
      formula: String(f.formula || `R${i + 1}`),
      liquidColor: /^#[0-9a-fA-F]{6}$/.test(String(f.liquidColor)) ? String(f.liquidColor) : "#06b6d4",
      hazardType: allowedHazards.has(String(f.hazardType)) ? String(f.hazardType) : "neutral",
      meterDelta: Number.isFinite(Number(f.meterDelta)) ? Number(f.meterDelta) : 1,
      volumeAddedMl: Math.max(5, Math.min(40, Number(f.volumeAddedMl) || 20)),
      resultColor: /^#[0-9a-fA-F]{6}$/.test(String(f.resultColor)) ? String(f.resultColor) : "#22d3ee",
      reactionEffect: allowedEffects.has(String(f.reactionEffect)) ? String(f.reactionEffect) : "bubbles",
      funFact: String(f.funFact || "Observe carefully as the particles interact!"),
    }));

    const steps = (Array.isArray(parsed.steps) ? parsed.steps : [])
      .slice(0, 6)
      .map((s: Record<string, unknown>) => ({
        title: String(s.title || "Lab Step"),
        instruction: String(s.instruction || "Interact with the highlighted object on the bench"),
        targetObject: allowedTargets.has(String(s.targetObject)) ? String(s.targetObject) : "gloves",
        aiTip: String(s.aiTip || "Click the glowing object on the workbench!"),
        completionLine: String(s.completionLine || "Nice move! You nailed that step."),
      }));

    if (flasks.length < 4 || steps.length < 3) {
      res.status(502).json({ error: "INVALID_LAB", message: "AI generated an incomplete lab. Please try again." });
      return;
    }

    const blueprint = {
      id: `ai-${Date.now()}`,
      topic: safeTopic,
      domain: allowedDomains.has(String(parsed.domain)) ? String(parsed.domain) : "chemistry",
      environment: allowedEnvs.has(String(parsed.environment)) ? String(parsed.environment) : "indoor_lab",
      title: String(parsed.title || `${safeTopic} Lab`),
      subtitle: String(parsed.subtitle || "Custom AI-built interactive 3D workbench"),
      funIntro: String(parsed.funIntro || "Let's dive right in and experiment!"),
      safetyPosterTitle: String(parsed.safetyPosterTitle || "LAB SAFE").slice(0, 14).toUpperCase(),
      safetyPosterType: allowedHazards.has(String(parsed.safetyPosterType)) ? String(parsed.safetyPosterType) : "corrosive",
      safetyPosterColor: /^#[0-9a-fA-F]{6}$/.test(String(parsed.safetyPosterColor)) ? String(parsed.safetyPosterColor) : "#ea7a09",
      wallTint: /^#[0-9a-fA-F]{6}$/.test(String(parsed.wallTint)) ? String(parsed.wallTint) : "#c8d1d9",
      benchTint: /^#[0-9a-fA-F]{6}$/.test(String(parsed.benchTint)) ? String(parsed.benchTint) : "#9aaab5",
      meterLabel: String(parsed.meterLabel || "VAL").slice(0, 6),
      meterUnit: String(parsed.meterUnit || "").slice(0, 5),
      meterInitial: Number.isFinite(Number(parsed.meterInitial)) ? Number(parsed.meterInitial) : 7,
      meterMin: Number.isFinite(Number(parsed.meterMin)) ? Number(parsed.meterMin) : 0,
      meterMax: Number.isFinite(Number(parsed.meterMax)) ? Number(parsed.meterMax) : 14,
      meterSecondaryLabel: String(parsed.meterSecondaryLabel || "Base").slice(0, 8),
      meterSecondaryInitial: Number.isFinite(Number(parsed.meterSecondaryInitial)) ? Number(parsed.meterSecondaryInitial) : 100,
      meterTertiaryLabel: String(parsed.meterTertiaryLabel || "Added").slice(0, 9),
      meterTertiaryUnit: String(parsed.meterTertiaryUnit || "ml").slice(0, 4),
      beakerLiquidColor: /^#[0-9a-fA-F]{6}$/.test(String(parsed.beakerLiquidColor)) ? String(parsed.beakerLiquidColor) : "#38bdf8",
      beakerStartVolumeMl: Math.max(40, Math.min(120, Number(parsed.beakerStartVolumeMl) || 100)),
      equation: String(parsed.equation || ""),
      flasks,
      steps,
      quiz: {
        question: String(parsed.quiz?.question || `What did you observe during the ${safeTopic} experiment?`),
        options: Array.isArray(parsed.quiz?.options) && parsed.quiz.options.length === 4
          ? parsed.quiz.options.map(String)
          : ["The reaction progressed smoothly", "Nothing changed", "The bench disappeared", "Light reversed"],
        correctIndex: Math.min(3, Math.max(0, Number(parsed.quiz?.correctIndex) || 0)),
        explanation: String(parsed.quiz?.explanation || "Review the live meter readout to confirm!"),
      },
      source: "ai",
    };

    res.json({ blueprint });
  } catch (err: unknown) {
    sendAiError(
      res,
      err,
      "Design Lab API",
      "Could not design a custom 3D lab right now. Try one of our instant preset labs or try again!"
    );
  }
});

app.post("/api/design-lesson", async (req, res) => {
  try {
    const { topic } = req.body as { topic?: string };
    if (!topic || typeof topic !== "string" || topic.trim().length < 2) {
      res.status(400).json({ error: "Please enter a topic to explore." });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: "AI_NOT_CONFIGURED",
        message: "Gemini Lesson Studio requires the server API key.",
      });
      return;
    }

    const safeTopic = topic.trim().slice(0, 160);

    const interaction = await ai.interactions.create({
      model: PRIMARY_MODEL,
      input: `The learner typed: "${safeTopic}".

Choose the BEST animated 3D visual learning stage for a beginner trying to truly understand this topic with calm focus:
- "nature_tree": plants, photosynthesis, trees, leaves, roots, forests, chlorophyll, sunlight turning into sugar/oxygen, gardens, soil absorption, plant growth.
- "water_cycle": water cycle, rain, clouds, evaporation, condensation, precipitation, rivers, oceans, weather, snow, runoff.
- "volcano_cutaway": volcanoes, magma, lava, eruptions, earth layers, crust, tectonic plates, earthquakes, geysers, mountains.
- "space_cosmos": solar system, planets, orbits, sun, moon, gravity, eclipses, stars, asteroids, seasons, space.
- "animal_anatomy": animals, organs, body structures, heart, lungs, gills, brain, stomach, skeleton, breathing, digestion, mammals, wolves, dogs, birds, eagles, fish, sharks, frogs, amphibians.
- "chemistry_bench": ONLY choose this if the user EXPLICITLY asks for chemicals, acids, bases, titration, pH meter, mixing reagents, laboratory flasks, chemical reactions in beakers, or lab equipment. NEVER pick "chemistry_bench" for photosynthesis, plants, water cycle, volcanoes, planets, or animals!

Also set "recommendedAnimal" if mode is "animal_anatomy" ("mammal", "bird", "fish", or "amphibian").

Write a calm, clear, beginner-friendly visual explanation in plain everyday English (like a great visual textbook — NO clutter, NO wacky shouting, NO unnecessary jargon):
- "title": short clean title (3–6 words)
- "summary": 1 clear sentence explaining what the learner is watching
- "equationOrFormula": short intuitive visual summary formula (e.g. "Sunlight + Water + CO₂ → Sugar + O₂" or "Evaporation → Clouds → Rain → Rivers")
- "steps": EXACTLY 4 calm step-by-step animated story beats:
  * "label": very short scrubber chip like "1 · Roots" (2–3 words max)
  * "title": short clear heading (4–7 words)
  * "explanation": 2–3 calm, vivid, beginner-friendly sentences explaining what happens and why
  * "focusTarget": simple 1-word target ("roots", "sun", "air", "oxygen", "evaporation", "clouds", "rain", "collection", "chamber", "vent", "crater", "slope", "earth", "zone", "saturn", "heart", "lungs", "brain", "stomach", "liver", "skeleton")
  * "keyTerm": 2–4 word memorable concept tag
- "quickTakeaway": 1 crisp sentence summary to remember forever
- "funFact": 1 surprising real scientific fact.`,
      system_instruction:
        "You are a calm, brilliant science educator designing focused visual 3D lessons for beginners. Output strictly valid JSON matching the schema.",
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            mode: { type: "string" },
            recommendedAnimal: { type: "string" },
            title: { type: "string" },
            summary: { type: "string" },
            equationOrFormula: { type: "string" },
            steps: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  label: { type: "string" },
                  title: { type: "string" },
                  explanation: { type: "string" },
                  focusTarget: { type: "string" },
                  keyTerm: { type: "string" },
                },
                required: ["label", "title", "explanation", "focusTarget", "keyTerm"],
              },
            },
            quickTakeaway: { type: "string" },
            funFact: { type: "string" },
          },
          required: ["mode", "title", "summary", "equationOrFormula", "steps", "quickTakeaway", "funFact"],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: "EMPTY_LESSON", message: "Gemini returned an empty lesson." });
      return;
    }

    const parsed = JSON.parse(extractJson(raw));
    const allowedModes = new Set([
      "nature_tree",
      "water_cycle",
      "volcano_cutaway",
      "space_cosmos",
      "animal_anatomy",
      "chemistry_bench",
    ]);
    const allowedAnimals = new Set(["mammal", "bird", "fish", "amphibian"]);

    const mode = allowedModes.has(String(parsed.mode)) ? String(parsed.mode) : "nature_tree";
    const recommendedAnimal = allowedAnimals.has(String(parsed.recommendedAnimal))
      ? String(parsed.recommendedAnimal)
      : "mammal";

    const rawSteps = Array.isArray(parsed.steps) ? parsed.steps.slice(0, 4) : [];
    const steps = rawSteps.map((s: Record<string, unknown>, idx: number) => ({
      label: String(s.label || `Step ${idx + 1}`).slice(0, 26),
      title: String(s.title || "Observe the process"),
      explanation: String(s.explanation || "Watch how each part works naturally together in motion."),
      focusTarget: String(s.focusTarget || "sun"),
      keyTerm: String(s.keyTerm || "Core Concept"),
    }));

    if (steps.length < 3) {
      res.status(502).json({ error: "INVALID_LESSON", message: "Could not assemble lesson steps. Please try again." });
      return;
    }

    res.json({
      lesson: {
        id: `lesson-${Date.now()}`,
        topic: safeTopic,
        title: String(parsed.title || safeTopic),
        summary: String(parsed.summary || "Watch this calm step-by-step 3D visual explanation."),
        mode,
        recommendedAnimal: mode === "animal_anatomy" ? recommendedAnimal : undefined,
        equationOrFormula: String(parsed.equationOrFormula || ""),
        steps,
        quickTakeaway: String(parsed.quickTakeaway || "Every natural part connects together in a balanced cycle."),
        funFact: String(parsed.funFact || "Nature builds remarkably elegant systems all around us."),
        source: "ai",
      },
    });
  } catch (err: unknown) {
    sendAiError(
      res,
      err,
      "Design Lesson API",
      "Could not build that visual lesson right now. Please try again in a moment."
    );
  }
});

app.post("/api/quiz", async (req, res) => {
  try {
    const { topic, difficulty = "Intermediate", count = 4 } = req.body as {
      topic?: string;
      difficulty?: string;
      count?: number;
    };

    if (!topic || typeof topic !== "string") {
      res.status(400).json({ error: "Topic is required." });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: "AI_NOT_CONFIGURED",
        message: "AI quiz generation requires the Gemini API key.",
      });
      return;
    }

    const safeCount = Math.min(Math.max(Number(count) || 4, 2), 6);

    const interaction = await ai.interactions.create({
      model: PRIMARY_MODEL,
      input: `Create ${safeCount} scientifically accurate multiple-choice quiz questions about "${topic}" at a ${difficulty} difficulty level. Each question must have exactly 4 distinct options, a 0-based correctIndex, and a concise 1-2 sentence explanation.`,
      system_instruction:
        "You are a science educator crafting clear, unambiguous classroom quiz questions for SimuLab.",
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              question: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctIndex: { type: "integer" },
              explanation: { type: "string" },
            },
            required: ["question", "options", "correctIndex", "explanation"],
          },
        },
      },
    });

    const raw = interaction.output_text?.trim() || "[]";
    const parsed = JSON.parse(extractJson(raw));
    res.json({ questions: Array.isArray(parsed) ? parsed : [] });
  } catch (err: unknown) {
    sendAiError(res, err, "Quiz API", "Could not generate quiz questions right now.");
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  const PORT = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SimuLab server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start SimuLab server:", err);
  process.exit(1);
});
