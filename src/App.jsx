import { useEffect, useState } from "react";
import { AlertTriangle, Check, Clock, RotateCcw } from "lucide-react";
import { analyze, hasKey } from "./gemini";
import { SAMPLES } from "./samples";

const STORE = "job-skill-decoder:v1";
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE)) || null;
  } catch {
    return null;
  }
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";
const card = "rounded-xl border border-slate-200 bg-white";
const PRIORITY = {
  High: "bg-indigo-50 text-indigo-700",
  Medium: "bg-slate-100 text-slate-700",
  Low: "bg-slate-50 text-slate-500",
};

export default function App() {
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(load); // { result, done: [ids] } or null

  useEffect(() => {
    if (saved) localStorage.setItem(STORE, JSON.stringify(saved));
    else localStorage.removeItem(STORE);
  }, [saved]);

  async function run() {
    setBusy(true);
    setError("");
    try {
      setSaved({ result: await analyze(jd), done: [] });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const toggle = (id) =>
    setSaved((s) => ({ ...s, done: s.done.includes(id) ? s.done.filter((d) => d !== id) : [...s.done, id] }));

  const reset = () => {
    setSaved(null);
    setJd("");
    setError("");
  };

  return (
    <div className="min-h-screen font-sans">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-5">
          <span className="text-lg font-bold tracking-tight">Job Skill Decoder</span>
          <span className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-500">
            Powered by Gemini API
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
        {!hasKey && (
          <Alert>
            No API key found. Copy <code className="font-semibold">.env.example</code> to{" "}
            <code className="font-semibold">.env</code>, add your Gemini key, and restart <code>npm run dev</code>.
          </Alert>
        )}

        {busy ? (
          <Skeleton />
        ) : saved ? (
          <Results result={saved.result} done={saved.done} toggle={toggle} reset={reset} />
        ) : (
          <>
            <h1 className="max-w-2xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
              Decode any job post into a plan you can start today.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-600">
              Paste a job or internship description. You'll get what the role really involves, the skills it asks for,
              and what to learn first.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm text-slate-500">Try a sample:</span>
              {SAMPLES.map((s) => (
                <button
                  key={s.label}
                  onClick={() => setJd(s.text)}
                  className={`rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:border-indigo-600 hover:text-indigo-700 ${focus}`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className={`${card} mt-3 p-2`}>
              <textarea
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                rows={11}
                placeholder="Paste the full job description here…"
                className="w-full resize-y rounded-lg bg-transparent p-3 leading-relaxed placeholder:text-slate-400 focus:outline-none"
              />
              <div className="flex items-center justify-between border-t border-slate-100 px-3 pt-2">
                <span className="text-sm text-slate-500">{jd.length.toLocaleString()} characters</span>
                <button
                  onClick={run}
                  disabled={!jd.trim()}
                  className={`rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 ${focus}`}
                >
                  Analyze job description
                </button>
              </div>
            </div>

            {error && (
              <Alert action={<Retry onClick={run} />}>{error}</Alert>
            )}
            {!jd.trim() && !error && (
              <p className="mt-3 text-sm text-slate-500">Paste a description or pick a sample to enable Analyze.</p>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Alert({ children, action }) {
  return (
    <div role="alert" className="my-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
      <p className="flex-1">{children}</p>
      {action}
    </div>
  );
}

const Retry = ({ onClick }) => (
  <button onClick={onClick} className={`rounded-md border border-rose-300 bg-white px-3 py-1 font-semibold hover:bg-rose-100 ${focus}`}>
    Retry
  </button>
);

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Analyzing job description">
      <div className="h-40 rounded-xl bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-xl bg-slate-200" />)}
      </div>
      <div className="h-56 rounded-xl bg-slate-200" />
      <p className="text-center text-sm text-slate-500">Reading the job post…</p>
    </div>
  );
}

const Heading = ({ children }) => <h2 className="mb-3 text-lg font-semibold tracking-tight">{children}</h2>;

function Chips({ items, tone }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((s, i) => (
        <span key={i} className={`rounded-md px-2.5 py-1 text-sm font-medium ${tone}`}>{s}</span>
      ))}
    </div>
  );
}

function Results({ result: r, done, toggle, reset }) {
  const total = r.learningChecklist.length;
  const count = r.learningChecklist.filter((t) => done.includes(t.id)).length;
  const pct = total ? Math.round((count / total) * 100) : 0;

  return (
    <div className="space-y-8">
      <section className={`${card} p-6 sm:p-8`}>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight">{r.roleTitle}</h1>
          <button
            onClick={reset}
            className={`flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium hover:border-indigo-600 hover:text-indigo-700 ${focus}`}
          >
            <RotateCcw size={15} /> Analyze another
          </button>
        </div>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-600">{r.simpleSummary}</p>
      </section>

      {r.learnFirst.length > 0 && (
        <section>
          <Heading>Learn these first</Heading>
          <div className="grid gap-4 sm:grid-cols-3">
            {r.learnFirst.map((l, i) => (
              <div key={i} className="rounded-xl border border-indigo-200 bg-indigo-50 p-5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-3 font-semibold text-indigo-950">{l.skill}</h3>
                <p className="mt-1 text-sm leading-relaxed text-indigo-900/80">{l.reason}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <div className={`${card} p-5`}>
          <Heading>Technical skills and tools</Heading>
          <Chips items={r.technicalSkills} tone="bg-blue-50 text-blue-800" />
        </div>
        <div className={`${card} p-5`}>
          <Heading>Soft skills</Heading>
          <Chips items={r.softSkills} tone="bg-emerald-50 text-emerald-800" />
        </div>
      </section>

      {r.qualifications.length > 0 && (
        <section className={`${card} p-5`}>
          <Heading>What they're asking for</Heading>
          <ul className="space-y-2 text-slate-700">
            {r.qualifications.map((q, i) => (
              <li key={i} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />{q}</li>
            ))}
          </ul>
        </section>
      )}

      <section className={card}>
        <div className="border-b border-slate-200 p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold tracking-tight">Your learning checklist</h2>
            <span className="text-sm font-medium text-slate-600">{count} / {total} completed</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-indigo-600 transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <ul className="divide-y divide-slate-100">
          {r.learningChecklist.map((t) => {
            const on = done.includes(t.id);
            return (
              <li key={t.id}>
                <button
                  onClick={() => toggle(t.id)}
                  aria-pressed={on}
                  className={`flex w-full items-start gap-4 p-5 text-left hover:bg-slate-50 ${focus}`}
                >
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white"}`}>
                    {on && <Check size={14} strokeWidth={3} />}
                  </span>
                  <span className="flex-1">
                    <span className={on ? "text-slate-400 line-through" : ""}>{t.task}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">{t.category}</span>
                      <span className={`rounded px-2 py-0.5 font-medium ${PRIORITY[t.priority] || PRIORITY.Low}`}>{t.priority} priority</span>
                      <span className="flex items-center gap-1 text-slate-500"><Clock size={12} />{t.estimatedTime}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
