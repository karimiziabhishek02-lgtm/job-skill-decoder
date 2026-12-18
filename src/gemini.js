// Models are tried in order. If one returns 404 (not available for your key), the next is used.
// To force a specific model, add VITE_GEMINI_MODEL=model-name to your .env file.
const MODELS = [
  import.meta.env.VITE_GEMINI_MODEL,
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
].filter(Boolean);

const KEY = import.meta.env.VITE_GEMINI_API_KEY;
export const hasKey = Boolean(KEY) && KEY !== "your_key_here";

const SYSTEM = `You are an expert career mentor helping college students understand confusing job and internship descriptions. Analyze the pasted description and respond ONLY with valid JSON matching the schema below. Avoid corporate jargon in simpleSummary and qualifications. Order learningChecklist from foundational basics to advanced skills so a beginner knows exactly what to learn first. Give 3 learnFirst items and 6-9 checklist items.

Schema:
{
  "roleTitle": "string",
  "simpleSummary": "string (2-3 plain, beginner-friendly sentences on what the role actually does)",
  "qualifications": ["string (simplified qualification or degree requirement)"],
  "technicalSkills": ["string"],
  "softSkills": ["string"],
  "learnFirst": [{ "skill": "string", "reason": "string (one short sentence)" }],
  "learningChecklist": [{
    "id": "string (unique slug)",
    "task": "string (concrete, actionable learning step)",
    "category": "Technical | Soft Skill | Project",
    "priority": "High | Medium | Low",
    "estimatedTime": "string (e.g. 3-5 hours)"
  }]
}`;

const list = (v) => (Array.isArray(v) ? v : []);

const callModel = (model, description) =>
  fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: "user", parts: [{ text: `Job description:\n\n${description}` }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
    }),
  });

function explain(status) {
  if (status === 400 || status === 403)
    return `Gemini rejected the request (${status}). Your API key is probably invalid or restricted. Create a new key at aistudio.google.com/apikey, update .env, and restart the dev server.`;
  if (status === 404)
    return "None of the Gemini models in the code are available for your key. Open aistudio.google.com, copy a current model name, and set VITE_GEMINI_MODEL in .env.";
  if (status === 429) return "Gemini's rate limit was reached. Wait a minute, then retry.";
  return `Gemini returned an error (${status}). Retry in a moment.`;
}

export async function analyze(description) {
  if (!hasKey) {
    throw new Error("Gemini API key is missing. Add VITE_GEMINI_API_KEY to your .env file and restart the dev server.");
  }

  let res;
  try {
    for (const model of MODELS) {
      res = await callModel(model, description);
      if (res.status !== 404) break;
    }
  } catch {
    throw new Error("Couldn't reach Gemini. Check your internet connection and try again.");
  }
  if (!res.ok) throw new Error(explain(res.status));

  const data = await res.json();
  const raw = (data?.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");

  let j;
  try {
    j = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new Error("The AI's reply wasn't valid JSON. Retry to generate it again.");
  }
  if (!j.simpleSummary && !list(j.learningChecklist).length) {
    throw new Error("The AI's reply was missing the expected fields. Retry to generate it again.");
  }

  return {
    roleTitle: j.roleTitle || "This role",
    simpleSummary: j.simpleSummary || "",
    qualifications: list(j.qualifications),
    technicalSkills: list(j.technicalSkills),
    softSkills: list(j.softSkills),
    learnFirst: list(j.learnFirst).slice(0, 3),
    learningChecklist: list(j.learningChecklist).map((t, i) => ({ ...t, id: `${i}-${t.id || "task"}` })),
  };
}