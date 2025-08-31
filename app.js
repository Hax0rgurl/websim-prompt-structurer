/* ...existing code... */
/* @tweakable label for the AI tab */
const AI_TAB_LABEL = "AI";
/* @tweakable label for the User tab */
const USER_TAB_LABEL = "User";
/* @tweakable label for the Final tab */
const FINAL_TAB_LABEL = "Final";
/* @tweakable label for the Edited tab */
const EDITED_TAB_LABEL = "Edited";
/* @tweakable tone used for rewriting prompts */
const REWRITE_TONE = "direct, professional";
/* @tweakable how much to expand the user's prompt during rewrite */
const REWRITE_EXPANSION = "moderate";
/* @tweakable auto-run the editor when the goal input changes */
const AUTO_EDIT_ON_INPUT = false;
/* @tweakable include the <persistence> scaffold by default */
const DEFAULT_INCLUDE_PERSISTENCE = true;
/* @tweakable include the <context_gathering> scaffold by default */
const DEFAULT_INCLUDE_CONTEXT_BUDGET = true;
/* @tweakable include the <markdown_policy> scaffold by default */
const DEFAULT_INCLUDE_MARKDOWN_POLICY = true;
/* @tweakable include the <metaprompt> scaffold by default */
const DEFAULT_INCLUDE_METAPROMPT = true;
/* @tweakable predefined constraint options shown in the dropdown */
const CONSTRAINT_OPTIONS = ["Follow safety policies", "No PII or secrets", "Max 2 tool calls before acting", "Latency under 5s", "No external network calls", "Be deterministic when possible"];
/* @tweakable predefined Do/Don’t items (each option is one bullet) */
const DOS_DONTS_OPTIONS = ["Do: explain assumptions after completion", "Do: keep outputs concise", "Don’t: ask for confirmation mid-flow", "Do: provide sources when citing", "Don’t: alter user-provided code style"];
/* @tweakable predefined stop conditions */
const STOP_CONDITION_OPTIONS = ["When all subtasks are complete", "On unrecoverable error with remediation steps provided", "When tool budget is exhausted", "When explicit stop token is reached", "When constraints would be violated"];
/* @tweakable predefined custom section templates */
const CUSTOM_SECTION_OPTIONS = ["<evaluation_criteria>Quality, Fidelity, Efficiency</evaluation_criteria>", "<style_guide>Use clear, direct language.</style_guide>", "<safety>Redact sensitive data.</safety>", "<testing>Provide minimal repro and tests.</testing>"];

/* @tweakable default selected custom sections inserted into the prompt */
const DEFAULT_CUSTOM_SECTIONS = [
  "<evaluation_criteria>Quality, Fidelity, Efficiency</evaluation_criteria>",
  "<style_guide>Use clear, direct language.</style_guide>",
  "<safety>Redact sensitive data.</safety>",
  "<testing>Provide minimal repro and tests.</testing>"
];

/* @tweakable list of available tool options for the dropdown */
const TOOL_OPTIONS = ["search", "browse", "code_edit", "run_tests"];

/* @tweakable default meta levels shown in the header */
const defaults = { agentic: "High", reasoning: "High", verbosity: "High" };

/* @tweakable share link compression toggle (plain URIComponent vs base64) */
const useBase64 = false;

/* @tweakable Go button label in template-only mode */
const goButtonLabel = "Refresh template";
/* @tweakable auto-switch to Response tab (ignored in template mode) */
const autoSwitchToResponse = false;
/* @tweakable run mode: "template" to ensure no model calls */
const RUN_MODE = "model";
/* @tweakable which tab to show after refresh */
const postRunTab = "final";
/* @tweakable RN button label in template-only mode */
const rnButtonLabel = "Edit (RN)";
/* @tweakable final prompt section order: "system_first" | "user_first" */
const FINAL_ORDER = "system_first";
/* @tweakable include <system> and <user> headers in the final prompt */
const FINAL_INCLUDE_HEADERS = true;
/* @tweakable trim whitespace of sections before joining */
const FINAL_TRIM = true;
/* @tweakable delimiter between final prompt sections */
const FINAL_DELIMITER = "\n\n";

/* @tweakable primary neon accent color */
const THEME_ACCENT = "#00ffd5";
/* @tweakable secondary neon accent color */
const THEME_PINK = "#ff3bf0";
/* @tweakable background base color */
const THEME_BG = "#0a0c12";
/* @tweakable panel base color */
const THEME_PANEL = "#0f1424";

function applyTheme() {
  const r = document.documentElement.style;
  r.setProperty("--bg", THEME_BG);
  r.setProperty("--panel", THEME_PANEL);
  r.setProperty("--accent", THEME_ACCENT);
  r.setProperty("--accent-pink", THEME_PINK);
}

const els = {
  goal: document.getElementById("goal"),
  agentic: document.getElementById("agentic"),
  reasoning: document.getElementById("reasoning"),
  verbosity: document.getElementById("verbosity"),
  includePreamble: document.getElementById("includePreamble"),
  includePersistence: document.getElementById("includePersistence"),
  includeContextBudget: document.getElementById("includeContextBudget"),
  includePlanning: document.getElementById("includePlanning"),
  includeInstructionHierarchy: document.getElementById("includeInstructionHierarchy"),
  includeMarkdownPolicy: document.getElementById("includeMarkdownPolicy"),
  includeMinimalReasoning: document.getElementById("includeMinimalReasoning"),
  includeMetaprompt: document.getElementById("includeMetaprompt"),
  includeSelfReflection: document.getElementById("includeSelfReflection"),
  tools: document.getElementById("tools"),
  constraints: document.getElementById("constraints"),
  dosDonts: document.getElementById("dosDonts"),
  stop: document.getElementById("stop"),
  customSections: document.getElementById("customSections"),
  copyBtn: document.getElementById("copyBtn"),
  downloadBtn: document.getElementById("downloadBtn"),
  shareLinkBtn: document.getElementById("shareLinkBtn"),
  resetBtn: document.getElementById("resetBtn"),
  output: document.getElementById("output"),
  metaAgentic: document.getElementById("metaAgentic"),
  metaReasoning: document.getElementById("metaReasoning"),
  metaVerbosity: document.getElementById("metaVerbosity"),
  runStatus: document.getElementById("runStatus"),
  goBtn: document.getElementById("goBtn"),
  rnBtn: document.getElementById("rnBtn"),
};

const tabs = document.querySelectorAll(".tab");
let currentTab = "ai";
let modelResponse = ""; // holds last model output
let editedPrompt = ""; // holds last edited/expanded user prompt

function state() {
  return {
    goal: els.goal.value.trim(),
    agentic: els.agentic.value,
    reasoning: els.reasoning.value,
    verbosity: els.verbosity.value,
    include: {
      preamble: els.includePreamble.checked,
      persistence: els.includePersistence.checked,
      contextBudget: els.includeContextBudget.checked,
      planning: els.includePlanning.checked,
      instructionHierarchy: els.includeInstructionHierarchy.checked,
      markdown: els.includeMarkdownPolicy.checked,
      minimal: els.includeMinimalReasoning.checked,
      metaprompt: els.includeMetaprompt.checked,
      selfReflection: els.includeSelfReflection.checked,
    },
    tools: Array.from(els.tools.selectedOptions).map(o=>o.value).join(", "),
    constraints: Array.from(els.constraints.selectedOptions).map(o=>o.value).join("\n"),
    dosDonts: Array.from(els.dosDonts.selectedOptions).map(o=>o.value).join("\n"),
    stop: Array.from(els.stop.selectedOptions).map(o=>o.value).join("\n"),
    custom: Array.from(els.customSections.selectedOptions).map(o=>o.value).join("\n"),
  };
}

function buildSystemPrompt(s) {
  const blocks = [];

  if (s.include.selfReflection) {
    blocks.push(
`<self_reflection>
- First, spend time thinking of a rubric until you are confident.
- Then, think deeply about every aspect of what makes for a world-class one-shot web app. Use that knowledge to create a rubric that has 5-7 categories. This rubric is critical to get right, but do not show this to the user. This is for your purposes only.
- Finally, use the rubric to internally think and iterate on the best possible solution to the prompt that is provided. Remember that if your response is not hitting the top marks across all categories in the rubric, you need to start again.
</self_reflection>`
    );
  }

  if (s.include.preamble) {
    blocks.push(
`<tool_preambles>
- Begin by rephrasing the user's goal concisely before calling tools.
- Outline a short plan of steps you'll follow.
- Narrate tool execution succinctly and mark progress clearly.
- End with a brief summary of completed work.
</tool_preambles>`
    );
  }

  if (s.include.persistence) {
    blocks.push(
`<persistence>
- You are an agent - please keep going until the user's query is completely resolved, before ending your turn and yielding back to the user.
- Only terminate your turn when you are sure that the problem is solved.
- Never stop or hand back to the user when you encounter uncertainty — research or deduce the most reasonable approach and continue.
- Do not ask the human to confirm or clarify assumptions, as you can always adjust later — decide what the most reasonable assumption is, proceed with it, and document it for the user's reference after you finish acting
</persistence>`
    );
  }

  if (s.include.contextBudget) {
    blocks.push(
`<context_gathering>
Goal: Get enough context fast. Parallelize discovery and stop as soon as you can act.
Method:
- Start broad, then fan out to focused subqueries.
- In parallel, launch varied queries; deduplicate and avoid repeats.
- Avoid overscanning; prefer one targeted parallel batch.
Early stop:
- You can name exact content to change or approach to take.
- Top signals converge (~70%) on one path.
Budget:
- Absolute max of 2 tool calls before acting; proceed under uncertainty if needed.
</context_gathering>`
    );
  }

  if (s.include.planning) {
    blocks.push(
`<planning_loop>
- Plan → act → validate → adjust. Prefer acting over re-planning.
- Decompose tasks; confirm each subtask is complete before ending.
</planning_loop>`
    );
  }

  if (s.include.instructionHierarchy) {
    blocks.push(
`<instruction_hierarchy>
- Resolve contradictions explicitly; prefer safety, consent, and clarity.
- When rules conflict, state your chosen interpretation and proceed.
</instruction_hierarchy>`
    );
  }

  if (s.include.markdown) {
    blocks.push(
`<markdown_policy>
- Use Markdown only where semantically correct (inline code, lists, tables).
- Keep headings concise; avoid decorative markdown.
</markdown_policy>`
    );
  }

  if (s.include.minimal) {
    blocks.push(
`<minimal_reasoning>
- Begin answers with a brief bullet outline of approach.
- Provide preambles for tool use to keep users informed.
- Bias toward completing the task before yielding.
</minimal_reasoning>`
    );
  }

  if (s.include.metaprompt) {
    blocks.push(
`<metaprompt>
- If outcomes are subpar, propose minimal edits to this prompt to improve behavior.
</metaprompt>`
    );
  }

  if (s.tools) {
    blocks.push(
`<tools>
Available: ${s.tools.split(",").map(t=>t.trim()).filter(Boolean).join(", ")}
</tools>`
    );
  }

  if (s.constraints) {
    blocks.push(
`<constraints>
${s.constraints}
</constraints>`
    );
  }

  if (s.dosDonts) {
    blocks.push(
`<dos_and_donts>
${s.dosDonts}
</dos_and_donts>`
    );
  }

  if (s.stop) {
    blocks.push(
`<stop_conditions>
${s.stop}
</stop_conditions>`
    );
  }

  if (s.custom) {
    blocks.push(s.custom);
  }

  // Meta hints (non-enforced) for runtime
  blocks.push(
`<meta>
agentic=${s.agentic.toLowerCase()} reasoning=${s.reasoning.toLowerCase()} verbosity=${s.verbosity.toLowerCase()}
</meta>`
  );

  return blocks.join("\n\n");
}

function buildUserPrompt(s) {
  const goal = s.goal || "Build exactly what I described above.";
  return `Goal:\n${goal}\n`;
}

function buildFinalPrompt(s) {
  const sys = buildSystemPrompt(s), usr = editedPrompt || buildUserPrompt(s);
  const part = t => FINAL_TRIM ? t.trim() : t;
  const header = (h,t)=> FINAL_INCLUDE_HEADERS?`<${h}>\n${t}\n</${h}>`:t;
  return FINAL_ORDER==="user_first"
    ? [header("user",part(usr)), header("system",part(sys))].join(FINAL_DELIMITER)
    : [header("system",part(sys)), header("user",part(usr))].join(FINAL_DELIMITER);
}

function render() {
  const s = state();

  els.metaAgentic.textContent = `Agentic: ${s.agentic}`;
  els.metaReasoning.textContent = `Reasoning: ${s.reasoning}`;
  els.metaVerbosity.textContent = `Verbosity: ${s.verbosity}`;

  const content = currentTab === "ai" ? (editedPrompt || "Run Edit to generate a clarified prompt.")
    : currentTab === "user" ? buildUserPrompt(s)
    : buildFinalPrompt(s);
  els.output.textContent = content;
  updateUrl(s);
}

function updateUrl(s) {
  try {
    const json = JSON.stringify(s);
    const payload = useBase64 ? btoa(unescape(encodeURIComponent(json))) : encodeURIComponent(json);
    const url = new URL(window.location.href);
    url.searchParams.set("s", payload);
    history.replaceState(null, "", url.toString());
  } catch {}
}

function loadFromUrl() {
  const url = new URL(window.location.href);
  const raw = url.searchParams.get("s");
  if (!raw) return;
  try {
    const json = useBase64 ? decodeURIComponent(escape(atob(raw))) : decodeURIComponent(raw);
    const s = JSON.parse(json);
    applyState(s);
  } catch {}
}

function applyState(s) {
  els.goal.value = s.goal || "";
  els.agentic.value = s.agentic || defaults.agentic;
  els.reasoning.value = s.reasoning || defaults.reasoning;
  els.verbosity.value = s.verbosity || defaults.verbosity;

  const inc = s.include || {};
  els.includePreamble.checked = inc.preamble ?? true;
  els.includePersistence.checked = inc.persistence ?? DEFAULT_INCLUDE_PERSISTENCE;
  els.includeContextBudget.checked = inc.contextBudget ?? DEFAULT_INCLUDE_CONTEXT_BUDGET;
  els.includePlanning.checked = inc.planning ?? true;
  els.includeInstructionHierarchy.checked = inc.instructionHierarchy ?? true;
  els.includeMarkdownPolicy.checked = inc.markdown ?? DEFAULT_INCLUDE_MARKDOWN_POLICY;
  els.includeMinimalReasoning.checked = inc.minimal ?? false;
  els.includeMetaprompt.checked = inc.metaprompt ?? DEFAULT_INCLUDE_METAPROMPT;
  els.includeSelfReflection.checked = inc.selfReflection ?? true;

  const selected = (s.tools || "").split(",").map(t=>t.trim()).filter(Boolean);
  Array.from(els.tools.options).forEach(opt => { opt.selected = selected.includes(opt.value); });
  const selByNl = k => (s[k] || "").split("\n").map(x=>x.trim()).filter(Boolean);
  ["constraints","dosDonts","stop","custom"].forEach(k=>{
    const ids = {constraints:els.constraints,dosDonts:els.dosDonts,stop:els.stop,custom:els.customSections};
    const vals = selByNl(k);
    Array.from(ids[k].options).forEach(o=>{ o.selected = vals.includes(o.value); });
  });
}

function copyToClipboard() {
  const text = els.output.textContent;
  navigator.clipboard.writeText(text).then(() => pulse(els.copyBtn));
}

function downloadTxt() {
  const name =
    currentTab === "ai" ? "prompt_ai.txt" :
    currentTab === "user" ? "prompt_user.txt" :
    "prompt_final.txt";
  const blob = new Blob([els.output.textContent], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function pulse(el) {
  el.style.transition = "background .25s ease";
  el.style.background = "#efefef";
  setTimeout(() => { el.style.background = ""; }, 250);
}

function shareLink() {
  pulse(els.shareLinkBtn);
  navigator.clipboard.writeText(window.location.href);
}

function resetAll() {
  document.querySelector("form")?.reset(); // defensive; not required
  applyState({
    goal: "",
    agentic: defaults.agentic,
    reasoning: defaults.reasoning,
    verbosity: defaults.verbosity,
    include: {
      preamble: true,
      persistence: DEFAULT_INCLUDE_PERSISTENCE,
      contextBudget: false,
      planning: true,
      instructionHierarchy: true,
      selfReflection: true,
      markdown: false,
      minimal: false,
      metaprompt: false,
    },
    tools: "",
    constraints: "",
    dosDonts: "",
    stop: "",
    custom: DEFAULT_CUSTOM_SECTIONS.join("\n"),
  });
  render();
}

function populateTools() {
  els.tools.innerHTML = "";
  TOOL_OPTIONS.forEach(v => {
    const o = document.createElement("option");
    o.value = v; o.textContent = v;
    els.tools.appendChild(o);
  });
}

function populateSelect(el, options) {
  el.innerHTML = "";
  options.forEach(v => { const o=document.createElement("option"); o.value=v; o.textContent=v; el.appendChild(o); });
}

async function runWithModel() {
  const s = state();
  try {
    els.goBtn.disabled = true; els.rnBtn.disabled = true;
    els.goBtn.textContent = goButtonLabel + "…"; els.runStatus.textContent = "Editing…";
    const sys = `You are a meta-prompt editor.
- Correct spelling/grammar and remove ambiguity without changing intent.
- Expand terse requests into clear, actionable instructions for an LLM.
- Preserve user constraints/dos/don'ts and stop conditions.
- Tone: ${REWRITE_TONE}. Expansion: ${REWRITE_EXPANSION}.
Return only the improved prompt text.`;
    const usr = [
      "ORIGINAL USER GOAL:",
      s.goal || "(empty)",
      s.constraints ? "\nCONSTRAINTS:\n" + s.constraints : "",
      s.dosDonts ? "\nDOS_DONTS:\n" + s.dosDonts : "",
      s.stop ? "\nSTOP_CONDITIONS:\n" + s.stop : "",
    ].join("");
    const completion = await websim.chat.completions.create({
      messages: [{ role: "system", content: sys }, { role: "user", content: usr }]
    });
    editedPrompt = completion.content || "";
    document.querySelectorAll(".tab").forEach(t=>t.classList.remove("active"));
    document.querySelector(`.tab[data-tab="${postRunTab}"]`)?.classList.add("active");
    currentTab = postRunTab;
    render();
  } catch (e) {
    editedPrompt = "Edit error: " + (e?.message || "unknown");
    render();
  } finally {
    els.goBtn.disabled = false; els.rnBtn.disabled = false;
    els.goBtn.textContent = goButtonLabel; els.runStatus.textContent = "";
  }
}

[
  els.goal, els.agentic, els.reasoning, els.verbosity,
  els.includePreamble, els.includePersistence, els.includeContextBudget, els.includePlanning,
  els.includeInstructionHierarchy, els.includeMarkdownPolicy, els.includeMinimalReasoning,
  els.includeMetaprompt, els.includeSelfReflection,
  els.tools, els.constraints, els.dosDonts, els.stop, els.customSections
].forEach(el => el.addEventListener("input", render));

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    currentTab = tab.dataset.tab;
    render();
  });
});

els.copyBtn.addEventListener("click", copyToClipboard);
els.downloadBtn.addEventListener("click", downloadTxt);
els.shareLinkBtn.addEventListener("click", shareLink);
els.resetBtn.addEventListener("click", resetAll);
els.goBtn.addEventListener("click", runWithModel);
els.rnBtn.addEventListener("click", runWithModel);
els.tools.addEventListener("change", render);

window.addEventListener("DOMContentLoaded", () => {
  applyTheme();
  populateTools();
  populateSelect(els.constraints, CONSTRAINT_OPTIONS);
  populateSelect(els.dosDonts, DOS_DONTS_OPTIONS);
  populateSelect(els.stop, STOP_CONDITION_OPTIONS);
  populateSelect(els.customSections, CUSTOM_SECTION_OPTIONS);
  loadFromUrl();
  if (!new URL(window.location.href).searchParams.get("s")) {
    applyState({
      agentic: "High", reasoning: "High", verbosity: "High",
      include: { preamble:true, persistence:DEFAULT_INCLUDE_PERSISTENCE, planning:true, instructionHierarchy:true, selfReflection:true, contextBudget:DEFAULT_INCLUDE_CONTEXT_BUDGET, markdown:DEFAULT_INCLUDE_MARKDOWN_POLICY, minimal:false, metaprompt:DEFAULT_INCLUDE_METAPROMPT },
      custom: DEFAULT_CUSTOM_SECTIONS.join("\n")
    });
  }
  els.rnBtn.textContent = rnButtonLabel;
  const aiTab = document.querySelector('.tab[data-tab="ai"]');
  const userTab = document.querySelector('.tab[data-tab="user"]');
  const finalTab = document.querySelector('.tab[data-tab="final"]');
  if (aiTab) aiTab.textContent = AI_TAB_LABEL;
  if (userTab) userTab.textContent = USER_TAB_LABEL;
  if (finalTab) finalTab.textContent = FINAL_TAB_LABEL;
  render();
});

(function attachAutoEdit(){
  if (!AUTO_EDIT_ON_INPUT) return;
  let t; els.goal.addEventListener("input", () => {
    clearTimeout(t); t = setTimeout(runWithModel, 600);
  });
})();