const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "latin1");

function loadActions() {
  const start = bundle.indexOf("  const ACTIONS={");
  assert.ok(start > 0, "the ACTIONS table must exist");
  const end = bundle.indexOf("  };", start) + 4;
  const code = bundle.slice(bundle.indexOf("{", start), end);
  return new Function("humanizeContract", "return " + code)(() => "HUMANIZE");
}

const ACTIONS = loadActions();
const KEYS = Object.keys(ACTIONS);

test("every skill has a label, a mode and a prompt", () => {
  assert.ok(KEYS.length >= 30, "the table must keep every skill");
  KEYS.forEach((key) => {
    const a = ACTIONS[key];
    assert.ok(String(a.label || "").trim(), key + " needs a label");
    assert.ok(String(a.prompt || "").trim(), key + " needs a prompt");
    assert.ok(["text", "notes", "slide_json", "deck_json", "chart_json"].includes(a.mode), key + " has an unknown mode");
  });
});

test("a skill that returns JSON says so and asks for nothing else", () => {
  const json = KEYS.filter((k) => String(ACTIONS[k].mode).endsWith("_json"));
  assert.ok(json.length >= 3, "the JSON skills must stay in the table");
  json.forEach((key) => {
    const p = ACTIONS[key].prompt;
    assert.match(p, /Return only/, key + " must ask for the JSON alone");
    assert.match(p, /JSON/, key + " must name the JSON output");
    assert.match(p, /no code fence|one JSON object|keys /, key + " must block prose or a code fence");
  });
});

test("no skill asks for a bullet glyph the renderer already draws", () => {
  KEYS.forEach((key) => {
    assert.ok(
      !/beginning each line with/.test(ACTIONS[key].prompt),
      key + " must ask for '- ' bullets, not its own bullet glyph"
    );
  });
});

test("the extraction skills ask for cards, not a duplicate list", () => {
  assert.match(ACTIONS.action_items.prompt, /:::task\{/, "action items must emit task cards");
  assert.match(ACTIONS.action_items.prompt, /Do not repeat/, "action items must not duplicate the cards as a checklist");
  assert.match(ACTIONS.action_items.prompt, /Set priority to "normal" by default/i, "action items must default priority to normal");
  assert.match(ACTIONS.action_items.prompt, /do not infer priority from due dates/i, "action items must not infer priority from due dates");
  assert.match(ACTIONS.extract_schedules.prompt, /:::event\{/, "schedules must emit event cards");
  assert.match(ACTIONS.extract_schedules.prompt, /never guess/i, "schedules must not guess a date");
  assert.match(ACTIONS.extract_schedules.prompt, /Date-only deadline with no stated time: do not skip it and do not invent a clock time/, "date-only deadlines must still become cards");
  assert.match(ACTIONS.extract_schedules.prompt, /"start":"YYYY-MM-DD","allDay":true,"category":"deadlines"/, "date-only deadlines use the all-day deadline format");
  assert.match(ACTIONS.extract_schedules.prompt, /and omit end/, "date-only deadlines do not need an end time");
});

test("the workflow card calls the handler that exists", () => {
  assert.equal(
    bundle.split("data-launch-workflow=").length - 1,
    1,
    "the workflow card must emit the attribute the handler listens for"
  );
  assert.ok(bundle.includes('closest("[data-launch-workflow]")'), "the launch handler must stay");
  assert.ok(!bundle.includes("data-apply-workflow"), "the dead attribute must not come back");
});

test("the project card has a real click handler", () => {
  assert.equal(bundle.split('data-create-project="').length - 1, 1, "the project card must emit the attribute");
  assert.ok(bundle.includes('closest("[data-create-project]")'), "a handler must listen for it");
  assert.ok(bundle.includes("_paperussProjects"), "the handler must use the project API");
});

test("the PDF audit and the multi-leaf skill emit cards", () => {
  assert.match(ACTIONS.pdf_missing.prompt, /:::herbarium\{/, "a missing field must give a focus card");
  assert.match(ACTIONS.pdf_missing.prompt, /never invent one/, "field names must come from the document");
  const at = bundle.indexOf('cmd:"/leaves"');
  assert.ok(at > 0, "the /leaves command must stay");
  const leaves = bundle.slice(at, at + 900);
  assert.ok(leaves.includes(":::leaf"), "/leaves must emit leaf cards so each section can become a Leaf");
});

test("two tasks made in the same millisecond get different ids", () => {
  const at = bundle.indexOf("function addTaskFromAi(");
  assert.ok(at > 0, "the task helper must stay");
  const body = bundle.slice(at, bundle.indexOf("function scanNotesForScheduleCandidates", at));
  assert.ok(
    body.includes("${Math.random().toString(36).slice(2, 7)}"),
    "the fallback task id needs a random suffix, or a bundle of tasks collapses into one id"
  );
});

test("summarize asks for real compression, not a copy", () => {
  assert.match(ACTIONS.summarize.prompt, /shorter/i, "summarize must ask for a shorter version");
  assert.match(ACTIONS.summarize.prompt, /half the source word count/i, "summarize must set a compression target");
  assert.match(ACTIONS.summarize.prompt, /in your own words/i, "summarize must ask for a rewrite");
  assert.match(ACTIONS.summarize.prompt, /do not keep the source structure/i, "summarize must not copy the source structure");
  assert.match(ACTIONS.summarize.prompt, /every fact, number, name and date/i, "summarize must keep every fact");
  assert.match(ACTIONS.summarize.prompt, /Do not copy sentences/i, "summarize must forbid verbatim copying");
  assert.match(ACTIONS.summarize.prompt, /6-word or longer phrase/i, "summarize must name the reuse threshold");
});

test("summarize adds a concrete word budget and trims an over-long answer", () => {
  const start = bundle.indexOf("  function actionItemsSourceText(");
  const end = bundle.indexOf("  function shortText(", start);
  assert.ok(start > 0 && end > start, "summarize must have source word budget helpers");
  const helpers = new Function(bundle.slice(start, end) + "; return { summarizePromptWithSourceLimit, summarizeWordLimit, summarizeTrimPrompt, summarizeCleanText, summarizeCheck, summarizeIssueScore, summarizeReusedPhrases, summarizeFitToLimit, summarizeEnforceContract };")();
  const words = n => Array(n).fill("word").join(" ");
  assert.match(helpers.summarizePromptWithSourceLimit("BASE", { leafText: words(229) }), /The source text has 229 words\. Keep the whole summary to 114 words or fewer\. Shorten the wording; keep every fact, number, name and date\. Count the words in your summary before replying\.[\s\S]*Do not write a word count or any note about length\./);
  assert.match(helpers.summarizePromptWithSourceLimit("BASE", { selectedText: words(60), leafText: words(200) }), /The source text has 60 words\. Keep the whole summary to 30 words or fewer\./);
  assert.match(helpers.summarizePromptWithSourceLimit("BASE", { documentText: words(100) }), /The source text has 100 words\. Keep the whole summary to 50 words or fewer\./);
  assert.equal(helpers.summarizePromptWithSourceLimit("BASE", { leafText: "short note only" }), "BASE", "short notes get no word floor");
  assert.equal(helpers.summarizePromptWithSourceLimit("BASE", {}), "BASE");
  assert.equal(helpers.summarizeWordLimit({ leafText: words(98) }), 49, "the limit is half the source, rounded down");
  assert.equal(helpers.summarizeTrimPrompt(words(49), { leafText: words(98) }), "", "a summary within the limit is kept");
  const trim = helpers.summarizeTrimPrompt(words(61), { leafText: words(98) });
  assert.match(trim, /previous summary has 61 words, which is over the 49-word limit\. Rewrite it in 47 words or fewer so it stays under the limit\. Cut at least 14 words\./, "a retry asks for a smaller target below the limit");
  assert.ok(trim.includes("Previous summary:\n" + words(61)), "a retry includes the previous summary text");
  assert.match(trim, /Keep every fact, number, name and date[\s\S]*Do not write a word count or any note about length/, "a retry keeps facts and forbids a length note");
  assert.ok(helpers.summarizeTrimPrompt(words(61) + "\nWord count: 61.", { leafText: words(98) }).includes("Previous summary:\n" + words(61) + "\n\nUse one compact paragraph."), "a retry cleans the previous summary and skips the word-count line");
  assert.equal(helpers.summarizeCleanText("Short summary.\n\nWord count: 45."), "Short summary.", "a trailing word-count line is removed");
  assert.equal(helpers.summarizeCleanText("Short summary. (45 words)"), "Short summary. (45 words)");
  assert.ok(bundle.includes('if (actionId === "summarize" && !/^Your previous summary has /.test(String(prompt || "").trim())) prompt = summarizePromptWithSourceLimit(prompt, context);'), "summarize must use the source word budget on the first request only");
  assert.ok(bundle.includes('const trimPrompt = summarizeTrimPrompt(text, ctx, summaryCheck, attempt);'), "summarize must retry with the guardrail check");
  assert.ok(bundle.includes('for (let attempt = 0; attempt < 4 && summarizeLimit && !summaryCheck.ok; attempt++)'), "summarize retries until the guardrail passes");
  assert.ok(bundle.includes('const remainingMs = 78000 - elapsedMs;'), "summarize retries get a total time budget");
  assert.ok(bundle.includes('if (remainingMs < 15000) break;'), "summarize retries stop inside the time budget so the fallback can run");
  assert.ok(bundle.includes('requestTimeoutMs: Math.max(6000, remainingMs)'), "a summarize retry gets only the remaining time");
  assert.ok(bundle.includes('if (summarizeIssueScore(trimmedCheck) < summarizeIssueScore(summaryCheck))'), "a retry must not replace a summary with one that drops facts");
  assert.ok(bundle.includes('const fitted = summarizeEnforceContract(text, ctx);'), "summarize must enforce the contract on a still-failing answer");
  assert.ok(!bundle.includes('if (!isInline && actionId === "summarize")'), "inline summarize also gets the guardrail retry");
});

test("summarize guardrail rejects copied phrases, missing facts, and over-length text", () => {
  const start = bundle.indexOf("  function actionItemsSourceText(");
  const end = bundle.indexOf("  function shortText(", start);
  const helpers = new Function(bundle.slice(start, end) + "; return { summarizeCheck, summarizeIssueScore, summarizeTrimPrompt, summarizeFitToLimit, summarizeReusedPhrases, summarizeEnforceContract };")();
  const source = "In 2026 the North region sold 1,240 units across four stores and revenue grew 18% to $2.4 million. Support tickets fell from 410 in January to 265 in March after the team published a new help guide.";
  const copied = "Support tickets fell from 410 in January. North sold 1,240 units.";
  const bad = helpers.summarizeCheck(copied, { leafText: source });
  assert.equal(bad.ok, false);
  assert.equal(bad.overLimit, false, "the copied answer is short enough but still fails");
  assert.ok(bad.reused.includes("support tickets fell from 410 in january"), "a copied 7-word phrase is flagged: " + JSON.stringify(bad.reused));
  assert.ok(bad.missingFacts.includes("2026") && bad.missingFacts.includes("18%") && bad.missingFacts.includes("2.4"), "missing facts are named: " + JSON.stringify(bad.missingFacts));
  const goodText = "North sold 1,240 units in 2026; revenue rose 18% to 2.4 million. Tickets fell 410 to 265.";
  const good = helpers.summarizeCheck(goodText, { leafText: source });
  assert.equal(good.ok, true, "a half-length paraphrase that keeps the facts passes: " + JSON.stringify(good));
  assert.ok(good.words <= good.limit, "the passing summary is at or below half the source word count");
  assert.deepEqual(good.reused, [], "a full paraphrase has no copied long phrase");
  const dropped = helpers.summarizeCheck("North sold 1,240 units.", { leafText: source });
  assert.ok(helpers.summarizeIssueScore(dropped) > helpers.summarizeIssueScore(bad), "dropping facts scores worse than copying a phrase");
  const retry = helpers.summarizeTrimPrompt(copied, { leafText: source }, bad);
  assert.match(retry, /Rewrite these copied phrases in new words: "support tickets fell from 410 in january"/, "the retry names the copied phrase");
  assert.match(retry, /Restore these missing facts: [^\n]*2026/, "the retry lists missing facts");
  assert.match(retry, /Do not reuse any 6-word or longer phrase/, "the retry repeats the reuse rule");
  assert.match(retry, /Previous summary:\nSupport tickets fell from 410 in January\. North sold 1,240 units\./, "the retry includes the previous summary");
  const overText = Array(30).fill("extra").join(" ") + " 18% 2026 1,240 2.4 410 265";
  const over = helpers.summarizeCheck(overText, { leafText: source });
  assert.equal(over.overLimit, true, "an over-length answer is flagged");
  const overRetry = helpers.summarizeTrimPrompt(overText, { leafText: source }, over);
  assert.match(overRetry, /is over the 18-word limit/, "an over-length retry still asks for the word budget");
  assert.match(overRetry, /Use terse note style: drop articles, auxiliary verbs and linking words/, "an over-length retry asks for terse wording");
  const laterRetry = helpers.summarizeTrimPrompt(overText, { leafText: source }, over, 2);
  assert.match(laterRetry, /Rewrite it in \d+ words or fewer/, "a later retry keeps the word target");
  const datedSource = "The Harbor Team met on 2026-03-14 at 07:15 and approved $48,500 for the dock. The Northwind bid was 12% lower than the estimate. The signed contract goes to Dana Reed by 2026-03-20. Fuel costs rose 6% last year after the review.";
  const reformatted = "Harbor met March 14, 2026 at 7:15, approved 48500 for the dock. Northwind bid 12 percent lower; contract goes to Dana Reed by March 20, 2026; fuel rose 6%.";
  assert.deepEqual(helpers.summarizeCheck(reformatted, { leafText: datedSource }).missingFacts, [], "formatted dates, times, currency and percent match the source facts");
  assert.deepEqual(helpers.summarizeReusedPhrases("Train left at 07:30. Fuel costs rose 6%.", "Train left at 07:30; fuel costs rose 6%."), [], "a token run split by sentence punctuation is not a copied phrase");
  const padded = "The Harbor Team approved $48,500 for the new ferry dock and the crew will also review the plan.";
  const fitted = helpers.summarizeFitToLimit(padded, 14);
  assert.ok(fitted.trim().split(/\s+/).filter(Boolean).length <= 14, "the fit helper trims filler to the limit: " + fitted);
  assert.ok(fitted.includes("$48,500"), "the fit helper keeps the fact and has no trailing punctuation gap: " + fitted);
  assert.ok(!/\s+[,.;:]/.test(fitted), "the fit helper cleans gaps before punctuation");
});

test("summarize guard compresses a 119-word source and keeps every fact", () => {
  const start = bundle.indexOf("  function actionItemsSourceText(");
  const end = bundle.indexOf("  function shortText(", start);
  const helpers = new Function(bundle.slice(start, end) + "; return { summarizeCheck, summarizeTrimPrompt, summarizeEnforceContract };")();
  const source = "During the January 2026 planning review, the Harbor Operations Team examined the winter daily ferry schedule across three terminals. The morning crossing from Pier 4 to North Island carried 1,840 passengers each week, while the evening return carried 1,290 each week. After the team moved the 07:15 departure to 07:30, missed connections fell from 92 to 31 in two weeks. Fuel use rose 6% because the ferry waited longer at the dock. The team added two ticket kiosks near the main gate and extended the help desk until 20:00 on Fridays. The final report says the schedule should stay in place through October 2026, and the team must review ridership again on 15 September 2026 before winter planning starts.";
  const candidate = "Harbor Ops reviewed winter ferry schedule across three terminals. The morning Pier 4 to North Island crossings carried 1,840 weekly, and evening returns carried 1,290 weekly. Shifting 07:15 departure to 07:30 cut missed connections from 92 to 31. Fuel use rose 6% from longer dock waits. The team added two ticket kiosks; help desk extended to 20:00 Fridays. Final schedule stays through October 2026; ridership review on 15 September 2026 before winter planning.";
  assert.equal(source.trim().split(/\s+/).filter(Boolean).length, 119);
  assert.equal(candidate.trim().split(/\s+/).filter(Boolean).length, 73);
  const check = helpers.summarizeCheck(candidate, { leafText: source });
  assert.equal(check.words, 73);
  assert.equal(check.limit, 59, "119 source words allow 59 summary words");
  assert.equal(check.overLimit, true, "73 words is over the half-length limit");
  assert.ok(check.reused.length > 0, "copied long source phrases are detected");
  assert.equal(check.missingFacts.length, 0, "the candidate keeps every source fact");
  const retry = helpers.summarizeTrimPrompt(candidate, { leafText: source }, check);
  assert.match(retry, /over the 59-word limit/, "the retry asks for the half-length target");
  assert.match(retry, /Do not reuse any 6-word or longer phrase/, "the retry repeats the copied-phrase rule");
  const finalText = helpers.summarizeEnforceContract(candidate, { leafText: source });
  const finalCheck = helpers.summarizeCheck(finalText, { leafText: source });
  assert.ok(finalCheck.words <= 59, "the fallback cuts the summary to the half-length limit: " + finalCheck.words);
  assert.deepEqual(finalCheck.reused, [], "the fallback removes copied long phrases");
  assert.deepEqual(finalCheck.missingFacts, [], "the fallback keeps every fact: " + finalText);
  assert.match(finalText, /1,840/, "numbers stay in the compressed summary");
  assert.match(finalText, /15 September 2026/, "dates stay in the compressed summary");
});

test("summarize guard keeps percent and date facts when it compresses and breaks copied phrases", () => {
  const start = bundle.indexOf("  function actionItemsSourceText(");
  const end = bundle.indexOf("  function shortText(", start);
  const helpers = new Function(bundle.slice(start, end) + "; return { summarizeCheck, summarizeEnforceContract, summarizeFactList };")();
  const source = "The Harbor Operations Team reviewed the winter ferry schedule across three terminals on January 15 2026. Morning crossing from Pier 4 to North Island carried 1840 passengers weekly. Fuel use rose 6 percent after the delay. Missed connections fell from 92 to 31.";
  const candidate = "Harbor Operations Team reviewed winter ferry schedule across three terminals January 15 2026. Morning Pier 4 North Island carried 1840 passengers weekly. Fuel rose 6 percent. Missed connections 92 to 31.";
  const before = helpers.summarizeCheck(candidate, { leafText: source });
  assert.equal(before.ok, false, "the unguarded answer fails the summarize contract");
  assert.equal(before.overLimit, true, "the unguarded answer is over half length");
  assert.ok(before.reused.length > 0, "the unguarded answer copies long source phrases");
  assert.deepEqual(before.missingFacts, [], "the unguarded answer still keeps every fact");
  const finalText = helpers.summarizeEnforceContract(candidate, { leafText: source });
  const finalCheck = helpers.summarizeCheck(finalText, { leafText: source });
  assert.equal(finalCheck.ok, true, "the fallback passes the guard: " + JSON.stringify(finalCheck));
  assert.ok(finalCheck.words <= finalCheck.limit, "the fallback stays within half length: " + finalCheck.words);
  assert.deepEqual(finalCheck.reused, [], "the fallback removes copied long phrases");
  assert.deepEqual(finalCheck.missingFacts, [], "the fallback keeps every fact: " + finalText);
  assert.match(finalText, /6\s*(?:percent|%)/i, "the fallback keeps the percent fact");
  assert.match(finalText, /January 15 2026|2026-01-15/, "the fallback keeps the date fact");
  const factList = helpers.summarizeFactList({ leafText: source });
  const factCheck = helpers.summarizeCheck(factList, { leafText: source });
  assert.equal(factCheck.ok, true, "the fact-list fallback passes the guard: " + JSON.stringify(factCheck));
  assert.ok(factCheck.words <= factCheck.limit, "the fact-list fallback stays within half length");
});

test("action_items keeps HIGH and LOW only where the note states that priority", () => {
  const start = bundle.indexOf("  function actionItemsSourceText(");
  const end = bundle.indexOf("  function shortText(", start);
  assert.ok(start > 0 && end > start, "action item priority helpers must exist");
  const helpers = new Function(bundle.slice(start, end) + "; return { normalizeActionItemPriorities, actionItemPriorityViolations }; ")();
  const source = "Priya must confirm the venue by Wednesday. The newsletter draft is urgent and must go out tomorrow. Order printed banners for the customer summit. The old post has low priority. The weekly digest has low priority.";
  const input = [
    ':::task{"title":"Priya confirms venue","dueDate":"2026-12-23","priority":"high"}:::',
    ':::task{"title":"Newsletter draft goes out","dueDate":"2026-12-24","priority":"normal"}:::',
    ':::task{"title":"Order printed banners","priority":"low"}:::',
    ':::task{"title":"Old post","priority":"normal"}:::',
    ':::task{"title":"Weekly digest","priority":"low"}:::',
    ':::task{"title":"Meeting notes","priority":"HIGH"}:::',
    ':::task{"title":"Design review","dueDate":"2026-12-28"}:::'
  ].join("\n");
  const out = helpers.normalizeActionItemPriorities(input, { leafText: source });
  const cards = [...out.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  const byTitle = Object.fromEntries(cards.map(c => [c.title, c.priority]));
  assert.equal(byTitle["Priya confirms venue"], "normal", "a deadline does not make a task high");
  assert.equal(byTitle["Newsletter draft goes out"], "high", "an urgent item is promoted from normal to high");
  assert.equal(byTitle["Order printed banners"], "normal", "a low guess without a stated priority becomes normal");
  assert.equal(byTitle["Old post"], "low", "a missed low priority is promoted");
  assert.equal(byTitle["Weekly digest"], "low", "an item stated low priority stays low");
  assert.equal(byTitle["Meeting notes"], "normal", "an uppercase guess without a stated priority becomes normal");
  assert.equal(byTitle["Design review"], "normal", "a card with no priority gets normal");
  const splitOut = helpers.normalizeActionItemPriorities(
    ':::task{"title":"Priya confirms venue","priority":"high"}:::\n:::task{"title":"Newsletter draft goes out","priority":"high"}:::',
    { leafText: "Priya must confirm the venue by Wednesday, and send the urgent newsletter draft tomorrow." }
  );
  const splitCards = [...splitOut.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  const splitByTitle = Object.fromEntries(splitCards.map(c => [c.title, c.priority]));
  assert.equal(splitByTitle["Priya confirms venue"], "normal", "an urgent item in another comma clause does not make this task high");
  assert.equal(splitByTitle["Newsletter draft goes out"], "high", "the task in the urgent clause stays high");
  const noPriorityOut = helpers.normalizeActionItemPriorities(
    ':::task{"title":"Confirm venue","priority":"high"}:::\n:::task{"title":"Review vendor contract","priority":"high"}:::\n:::task{"title":"Newsletter draft goes out","priority":"high"}:::',
    { leafText: "Critical path: confirm the venue by Wednesday and review the vendor contract by Thursday. The newsletter draft is urgent and goes out tomorrow." }
  );
  const noPriorityCards = [...noPriorityOut.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  const noPriorityByTitle = Object.fromEntries(noPriorityCards.map(c => [c.title, c.priority]));
  assert.equal(noPriorityByTitle["Confirm venue"], "normal", "critical path is not a priority statement");
  assert.equal(noPriorityByTitle["Review vendor contract"], "normal", "a task joined by and does not take a neighbour's urgent flag");
  assert.equal(noPriorityByTitle["Newsletter draft goes out"], "high", "the explicitly urgent item stays high");
  const unrelatedOut = helpers.normalizeActionItemPriorities(
    ':::task{"title":"Review vendor contract","priority":"high"}:::\n:::task{"title":"Confirm venue","priority":"high"}:::',
    { leafText: "This is not urgent: confirm the venue by Wednesday. The vendor contract review is due Thursday." }
  );
  const unrelatedCards = [...unrelatedOut.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  const unrelatedByTitle = Object.fromEntries(unrelatedCards.map(c => [c.title, c.priority]));
  assert.equal(unrelatedByTitle["Confirm venue"], "normal", "a negated urgent note does not raise a task");
  assert.equal(unrelatedByTitle["Review vendor contract"], "normal", "a deadline without a priority stays normal");
  const negatedHighOut = helpers.normalizeActionItemPriorities(
    ':::task{"title":"Send budget report","priority":"high"}:::\n:::task{"title":"Finish onboarding checklist","priority":"high"}:::',
    { leafText: "No task is urgent and no item is high priority. Send the budget report by Friday and finish the onboarding checklist by Friday." }
  );
  const negatedHighCards = [...negatedHighOut.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  negatedHighCards.forEach(c => assert.equal(c.priority, "normal", "a note that denies priority keeps tasks normal: " + c.title));
  const noPrioritySource = "Prepare the budget report by Friday. Schedule the team review for Monday. Update the vendor list.";
  const rawHigh = [
    ':::task{"title":"Prepare budget report","priority":"high"}:::',
    ':::task{"title":"Schedule team review","priority":"HIGH"}:::',
    ':::task{"title":"Update vendor list","priority":"low"}:::'
  ].join("\n");
  const violations = helpers.actionItemPriorityViolations(rawHigh, { leafText: noPrioritySource });
  assert.equal(violations.length, 3, "a guessed HIGH or LOW priority is a violation when the note gives none");
  const fixed = helpers.normalizeActionItemPriorities(rawHigh, { leafText: noPrioritySource });
  const fixedCards = [...fixed.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  fixedCards.forEach(c => assert.equal(c.priority, "normal", "a note with no priority wording forces every card to normal: " + c.title));
  const falsePositiveSource = "The top priority for the survey was cost. Review the cost report by Friday.";
  const falsePositiveOut = helpers.normalizeActionItemPriorities(':::task{"title":"Cost report","priority":"high"}:::', { leafText: falsePositiveSource });
  assert.equal(JSON.parse(falsePositiveOut.match(/:::task(\{[\s\S]*?\})\s*:::/)[1]).priority, "normal", "a survey priority does not make a two-word task high");
  const sharedWordsOut = helpers.normalizeActionItemPriorities(
    ':::task{"title":"Send budget report to finance","priority":"high"}:::\n:::task{"title":"Send vendor report to legal","priority":"high"}:::',
    { leafText: "Send the urgent budget report to finance before Friday. Send the vendor report to legal before Thursday." }
  );
  const sharedWordsCards = [...sharedWordsOut.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  const sharedWordsByTitle = Object.fromEntries(sharedWordsCards.map(c => [c.title, c.priority]));
  assert.equal(sharedWordsByTitle["Send budget report to finance"], "high", "the urgent task stays high");
  assert.equal(sharedWordsByTitle["Send vendor report to legal"], "normal", "shared action words do not copy urgent to another task");
  assert.match(ACTIONS.action_items.prompt, /same sentence names that item/i, "the prompt requires the priority statement to name the same task");
  assert.ok(bundle.includes('Do not write a briefing or daily summary.'), "action_items must tell weak fallback models not to write a briefing");
  assert.ok(bundle.includes('const priorityFixes = actionItemPriorityViolations(text, ctx);'), "action_items must check for guessed priorities");
  assert.ok(bundle.includes('const fixPrompt = `Your previous answer set'), "action_items must retry a guessed priority once");
  assert.ok(bundle.includes('taskCount(fixedText) >= originalCards'), "a priority retry must not drop task cards");
  assert.match(ACTIONS.action_items.prompt, /Do not infer priority from due dates or words like must, need, deadline, important or critical path/i, "the prompt must block priority guesses from ordinary words");
  assert.ok(bundle.includes('text = normalizeActionItemPriorities(text, ctx);'), "action_items must apply the priority rule to model output");
});

test("schedule and briefing guards keep date-only deadlines and overdue due dates", () => {
  const start = bundle.indexOf("  function actionItemsSourceText(");
  const end = bundle.indexOf("  function shortText(", start);
  const helpers = new Function(bundle.slice(start, end) + "; return { normalizeScheduleDeadlineCards, normalizeBriefingTaskDueDates };")();
  const source = "Design review on 24 December 2026 at 14:00 in Room 4B. Submit grant report by 2026-12-20. Renew analytics contract by 2026-12-31. File tax form by 15 January 2027.";
  const missing = '| Design review | 24 Dec 2026, 14:00 | Room 4B |\n\n:::event{"title":"Design review","start":"2026-12-24T14:00:00","end":"2026-12-24T15:00:00","category":"meetings","location":"Room 4B"}:::';
  const kept = helpers.normalizeScheduleDeadlineCards(missing, { leafText: source, leafTitle: "Notes" });
  const cards = [...kept.matchAll(/:::event(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  const byTitle = Object.fromEntries(cards.map(c => [c.title, c]));
  assert.equal(byTitle["Submit grant report"].start, "2026-12-20", "date-only overdue deadline is kept with its source date");
  assert.equal(byTitle["Submit grant report"].allDay, true);
  assert.equal("end" in byTitle["Submit grant report"], false, "date-only deadline has no invented end time");
  assert.equal(byTitle["Renew analytics contract"].start, "2026-12-31", "future date-only deadline is kept");
  assert.equal(byTitle["File tax form"].start, "2027-01-15", "year-crossing date-only deadline is kept");
  assert.equal(byTitle["Design review"].start, "2026-12-24T14:00:00", "timed event is left alone");
  const changed = helpers.normalizeScheduleDeadlineCards(':::event{"title":"Submit grant report","start":"2026-12-23","allDay":true,"category":"deadlines"}:::\n\n:::event{"title":"Renew analytics contract","start":"2026-12-31","allDay":true,"category":"deadlines"}:::\n\n:::event{"title":"File tax form","start":"2027-01-15","allDay":true,"category":"deadlines"}:::', { leafText: source });
  const changedCard = JSON.parse(changed.match(/:::event(\{[\s\S]*?\})\s*:::/)[1]);
  assert.equal(changedCard.start, "2026-12-20", "an overdue deadline card keeps its original source date");
  const briefing = '[!-- card --]\n:::task{"title":"Submit grant report","dueDate":"2026-12-23","priority":"high"}:::\n:::task{"title":"Renew analytics contract","dueDate":"2026-12-23","priority":"normal"}:::';
  const fixed = helpers.normalizeBriefingTaskDueDates(briefing, { todos: [{ title: "Submit grant report", dueDate: "2026-12-20" }, { title: "Renew analytics contract", dueDate: "2026-12-31" }] });
  const tasks = [...fixed.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  assert.equal(tasks[0].dueDate, "2026-12-20", "briefing card keeps the overdue due date from the task context");
  assert.equal(tasks[1].dueDate, "2026-12-31", "briefing card keeps the date-only due date from the task context");
  assert.ok(bundle.includes('if (actionId === "extract_schedules") {'), "extract_schedules must run the deadline guard");
  assert.ok(bundle.includes('text = normalizeScheduleDeadlineCards(text, ctx);'));
  assert.ok(bundle.includes('text = normalizeBriefingTaskDueDates(text, ctx);'), "briefing must restore context due dates before polish");
});

test("JSON skills rescue a Beam reply that has text before the JSON", () => {
  const start = bundle.indexOf("  function stripFence(text){");
  const end = bundle.indexOf("  function extractProviderText(data){", start);
  assert.ok(start > 0 && end > start, "parseStructured must exist");
  const parse = new Function(bundle.slice(start, end) + "; return parseStructured;")();
  const good = parse('{"title":"Deck","slides":[]}', "deck_json");
  assert.equal(good.title, "Deck");
  const withPreamble = parse('Here is your deck:\n{"title":"Deck","slides":[{"title":"One"}]}', "slide_json");
  assert.equal(withPreamble.title, "Deck", "text before the JSON no longer breaks the slide");
  assert.equal(withPreamble.slides[0].title, "One");
  const fenced = parse('```json\n{"kind":"bar","reason":"trend"}\n```', "chart_json");
  assert.equal(fenced.kind, "bar");
  assert.equal(parse('no json at all', "deck_json"), null);
  assert.equal(parse('{"title":"Deck"}', "text"), null, "text mode never parses JSON");
});

test("action_items retries once when a weak model returns no task cards", () => {
  assert.ok(bundle.includes('Return only task cards. Write one :::task'), "a zero-card answer triggers a cards-only retry");
  assert.ok(bundle.includes('if ((cardsText.match(/:::task\\s*\\{/gi) || []).length) text = cardsText;'), "the retry is kept only when it produces cards");
  assert.ok(bundle.includes('Set every priority to \\"normal\\".'), "the cards-only retry forces normal priority");
});

test("briefing and workflow cards keep priority only with source wording", () => {
  const start = bundle.indexOf("  function actionItemsSourceText(");
  const end = bundle.indexOf("  function shortText(", start);
  assert.ok(start > 0 && end > start, "priority helpers must exist");
  const helpers = new Function(bundle.slice(start, end) + "; return { normalizeActionItemPriorities, normalizeWorkflowTaskPriorities }; ")();
  const source = "The budget report to finance is urgent, high priority. Send vendor report to legal by Friday. Review copy with legal. Archive old invoices with low priority.";
  const briefing = [
    ':::task{"title":"Budget report to finance","priority":"normal"}:::',
    ':::task{"title":"Send vendor report to legal","priority":"high"}:::',
    ':::task{"title":"Archive old invoices","priority":"low"}:::'
  ].join("\n");
  const briefingOut = helpers.normalizeActionItemPriorities(briefing, { leafText: source });
  const briefingCards = [...briefingOut.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  const briefingByTitle = Object.fromEntries(briefingCards.map(c => [c.title, c.priority]));
  assert.equal(briefingByTitle["Budget report to finance"], "high", "briefing promotes the urgent item");
  assert.equal(briefingByTitle["Send vendor report to legal"], "normal", "briefing demotes a guessed HIGH");
  assert.equal(briefingByTitle["Archive old invoices"], "low", "briefing keeps a stated LOW");
  const workflowCard = ':::workflow' + JSON.stringify({
    project: { name: "Autumn launch", step: "Draft copy", progress: 0 },
    tasks: [
      { title: "Review copy with legal", priority: "high" },
      { title: "Budget report to finance", priority: "normal" },
      { title: "Archive old invoices", priority: "low" },
      { title: "Book studio review", priority: "low" }
    ],
    event: null,
    leaf: null
  }) + ':::';
  const normalizedWorkflow = helpers.normalizeWorkflowTaskPriorities(workflowCard, { leafText: source });
  const workflowJson = JSON.parse(normalizedWorkflow.match(/:::workflow(\{[\s\S]*?\})\s*:::/)[1]);
  const workflowByTitle = Object.fromEntries(workflowJson.tasks.map(t => [t.title, t.priority]));
  assert.equal(workflowByTitle["Review copy with legal"], "normal", "workflow bundle demotes a guessed HIGH");
  assert.equal(workflowByTitle["Budget report to finance"], "high", "workflow bundle promotes the urgent item");
  assert.equal(workflowByTitle["Archive old invoices"], "low", "workflow bundle keeps a stated LOW");
  assert.equal(workflowByTitle["Book studio review"], "normal", "workflow bundle demotes a guessed LOW");
  assert.ok(bundle.includes('if (actionId === "briefing" || workflowOutput) {'), "briefing and workflow run the priority guard");
  assert.ok(bundle.includes("text = normalizeWorkflowTaskPriorities(text, ctx);"), "workflow bundle tasks run the priority guard");
});

test("workflow tasks keep only due dates from the source clause", () => {
  const start = bundle.indexOf("  function actionItemsSourceText(");
  const end = bundle.indexOf("  function shortText(", start);
  assert.ok(start > 0 && end > start, "workflow due-date helpers must exist");
  const helpers = new Function(bundle.slice(start, end) + "; return { normalizeWorkflowTaskDueDates }; ")();
  const source = "On 15 November 2026 at 10:00 we hold the launch review with Anna in Room 4B. The budget report to finance is urgent, high priority. Send vendor report to legal by Friday. Review copy with legal. Book studio review for March 3 at 10:00 with Anna. Archive old invoices with low priority. Draft the newsletter intro.";
  const taskCard = ':::task{"title":"Review copy with legal","dueDate":"2026-12-28","priority":"normal"}:::';
  const workflowCard = ':::workflow' + JSON.stringify({
    project: { name: "Autumn launch", step: "Draft copy", progress: 0 },
    tasks: [
      { title: "Budget report to finance", dueDate: "2026-12-25", priority: "high" },
      { title: "Send vendor report to legal", dueDate: "2026-12-25", priority: "normal" },
      { title: "Book studio review with Anna", dueDate: "2027-03-02", priority: "normal" },
      { title: "Send launch email", dueDate: "2026-12-25", priority: "normal" },
      { title: "Archive old invoices", dueDate: "2027-01-05", priority: "low" },
      { title: "Draft the newsletter intro", dueDate: "2026-12-28", priority: "normal" }
    ],
    event: null,
    leaf: null
  }) + ':::';
  const out = helpers.normalizeWorkflowTaskDueDates(taskCard + "\n" + workflowCard, { leafText: source }, "2026-12-24");
  const card = JSON.parse(out.match(/:::task(\{[\s\S]*?\})\s*:::/)[1]);
  assert.equal(card.dueDate, "", "an undated task card loses the guessed due date");
  const bundleJson = JSON.parse(out.match(/:::workflow(\{[\s\S]*?\})\s*:::/)[1]);
  const byTitle = Object.fromEntries(bundleJson.tasks.map(t => [t.title, t.dueDate]));
  assert.equal(byTitle["Budget report to finance"], "", "a priority-only task stays undated");
  assert.equal(byTitle["Send vendor report to legal"], "2026-12-25", "a relative Friday date resolves against today");
  assert.equal(byTitle["Book studio review with Anna"], "2027-03-03", "a month and day resolve to the next matching date");
  assert.equal(byTitle["Send launch email"], "", "a shared word with a dated clause does not give a date");
  assert.equal(byTitle["Archive old invoices"], "", "a low-priority task with no date stays undated");
  assert.equal(byTitle["Draft the newsletter intro"], "", "an undated task gets no guessed date");
  assert.ok(bundle.includes("text = normalizeWorkflowTaskDueDates(text, ctx);"), "workflow output must run the due-date guard");
  assert.ok(bundle.includes("Leave each task's dueDate empty when the source gives no date"), "the workflow prompt must forbid invented dates");
});

test("the everyday rewrite skills keep the language and the facts", () => {
  ["rewrite", "shorten", "summarize"].forEach((key) => {
    assert.match(ACTIONS[key].prompt, /language/i, key + " must keep the original language");
    assert.match(ACTIONS[key].prompt, /Return only/, key + " must return only the result");
  });
  assert.match(ACTIONS.shorten.prompt, /number, name, date/i, "shorten must keep figures and names");
});
