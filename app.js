/* ...existing code... */
/* @tweakable list of available tool options for the dropdown */
const TOOL_OPTIONS = ["search", "browse", "code_edit", "run_tests"];
/* @tweakable predefined constraint options */
const CONSTRAINT_OPTIONS = ["No PII", "Stay within 2 tool calls", "Max latency 10s", "Cite sources", "No code execution"];
/* @tweakable predefined stop condition options */
const STOP_OPTIONS = ["Answer complete", "Budget reached", "Tool limit reached", "On explicit user OK", "When uncertainty remains low"];
/* @tweakable predefined 'Do' options */
const DO_OPTIONS = ["Use step-by-step plan", "Explain assumptions", "Validate outputs", "Prefer precision over recall"];
/* @tweakable predefined 'Don't' options */
const DONT_OPTIONS = ["Don't ask for confirmation mid-flow", "Don't fabricate data", "Don't change requirements", "Don't over-search"];
/* @tweakable predefined custom section snippets */
const CUSTOM_SECTION_OPTIONS = ["<evaluation>Define how success is measured.</evaluation>", "<success_criteria>List crisp, testable outcomes.</success_criteria>", "<output_contract>Specify format and fields.</output_contract>", "<markdown_policy>Use semantic markdown only.</markdown_policy>"];

/* @tweakable default meta levels shown in the header */
const defaults = { agentic: "High", reasoning: "High", verbosity: "High" };

/* @tweakable share link compression toggle (plain URIComponent vs base64) */
const useBase64 = false;

/* @tweakable label of the Go button */
const goButtonLabel = "Go";
/* @tweakable auto-switch to Response tab when model returns */
const autoSwitchToResponse = true;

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
  constraintsSelect: document.getElementById("constraintsSelect"),
  dosSelect: document.getElementById("dosSelect"),
  dontsSelect: document.getElementById("dontsSelect"),
  stopSelect: document.getElementById("stopSelect"),
  customSelect: document.getElementById("customSelect"),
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
};

const tabs = document.querySelectorAll(".tab");
let currentTab = "system";
let modelResponse = ""; // holds last model output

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
    constraints: Array.from(els.constraintsSelect.selectedOptions).map(o=>o.value).join("\n"),
    dosDonts: [
      ...Array.from(els.dosSelect.selectedOptions).map(o=>`- Do: ${o.value}`),
      ...Array.from(els.dontsSelect.selectedOptions).map(o=>`- Don't: ${o.value}`)
    ].join("\n"),
    stop: Array.from(els.stopSelect.selectedOptions).map(o=>o.value).join("\n"),
    custom: Array.from(els.customSelect.selectedOptions).map(o=>o.value).join("\n"),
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
- Keep going until the user's query is completely resolved.
- Do not hand back on uncertainty; research or deduce and continue.
- Avoid asking for confirmation mid-flow; document assumptions after finishing.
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

function render() {
  const s = state();

  els.metaAgentic.textContent = `Agentic: ${s.agentic}`;
  els.metaReasoning.textContent = `Reasoning: ${s.reasoning}`;
  els.metaVerbosity.textContent = `Verbosity: ${s.verbosity}`;

  const content = currentTab === "system" ? buildSystemPrompt(s) : currentTab === "user" ? buildUserPrompt(s) : (modelResponse || "No response yet.");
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
  els.includePersistence.checked = inc.persistence ?? true;
  els.includeContextBudget.checked = inc.contextBudget ?? false;
  els.includePlanning.checked = inc.planning ?? true;
  els.includeInstructionHierarchy.checked = inc.instructionHierarchy ?? true;
  els.includeMarkdownPolicy.checked = inc.markdown ?? false;
  els.includeMinimalReasoning.checked = inc.minimal ?? false;
  els.includeMetaprompt.checked = inc.metaprompt ?? false;
  els.includeSelfReflection.checked = inc.selfReflection ?? true;

  const selected = (s.tools || "").split(",").map(t=>t.trim()).filter(Boolean);
  Array.from(els.tools.options).forEach(opt => { opt.selected = selected.includes(opt.value); });
  (s.constraints || "").split("\n").forEach(v=>{
    Array.from(els.constraintsSelect.options).forEach(o=>{ if(o.value===v) o.selected=true; });
  });
  (s.dosDonts || "").split("\n").forEach(v=>{
    const mDo = v.match(/^- Do:\s*(.+)$/i); const mDont = v.match(/^- Don[’']?t:\s*(.+)$/i);
    if (mDo) Array.from(els.dosSelect.options).forEach(o=>{ if(o.value===mDo[1]) o.selected=true; });
    if (mDont) Array.from(els.dontsSelect.options).forEach(o=>{ if(o.value===mDont[1]) o.selected=true; });
  });
  (s.stop || "").split("\n").forEach(v=>{
    Array.from(els.stopSelect.options).forEach(o=>{ if(o.value===v) o.selected=true; });
  });
  (s.custom || "").split("\n").forEach(v=>{
    Array.from(els.customSelect.options).forEach(o=>{ if(o.value===v) o.selected=true; });
  });
}

function copyToClipboard() {
  const text = els.output.textContent;
  navigator.clipboard.writeText(text).then(() => pulse(els.copyBtn));
}

function downloadTxt() {
  const filename = currentTab === "system" ? "prompt_system.txt" : "prompt_user.txt";
  const blob = new Blob([els.output.textContent], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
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
      persistence: true,
      contextBudget: false,
      planning: true,
      instructionHierarchy: true,
      markdown: false,
      minimal: false,
      metaprompt: false,
      selfReflection: true,
    },
    tools: "",
    constraints: "",
    dosDonts: "",
    stop: "",
    custom: "",
  });
  render();
}

function populateSelect(selectEl, options) {
  selectEl.innerHTML = "";
  options.forEach(v => {
    const o = document.createElement("option");
    o.value = v; o.textContent = v;
    selectEl.appendChild(o);
  });
}

function populateTools() {
  els.tools.innerHTML = "";
  TOOL_OPTIONS.forEach(v => {
    const o = document.createElement("option");
    o.value = v; o.textContent = v;
    els.tools.appendChild(o);
  });
  populateSelect(els.constraintsSelect, CONSTRAINT_OPTIONS);
  populateSelect(els.stopSelect, STOP_OPTIONS);
  populateSelect(els.dosSelect, DO_OPTIONS);
  populateSelect(els.dontsSelect, DONT_OPTIONS);
  populateSelect(els.customSelect, CUSTOM_SECTION_OPTIONS);
}

[
  els.goal, els.agentic, els.reasoning, els.verbosity,
  els.includePreamble, els.includePersistence, els.includeContextBudget, els.includePlanning,
  els.includeInstructionHierarchy, els.includeMarkdownPolicy, els.includeMinimalReasoning,
  els.includeMetaprompt, els.includeSelfReflection,
  els.tools, els.constraintsSelect, els.dosSelect, els.dontsSelect, els.stopSelect, els.customSelect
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
els.tools.addEventListener("change", render);

window.addEventListener("DOMContentLoaded", () => {
  applyTheme();
  populateTools();
  loadFromUrl();
  if (!new URL(window.location.href).searchParams.get("s")) {
    applyState({
      agentic: "High", reasoning: "High", verbosity: "High",
      include: { preamble:true, persistence:true, planning:true, instructionHierarchy:true, selfReflection:true, contextBudget:false, markdown:false, minimal:false, metaprompt:false }
    });
  }
  render();
});