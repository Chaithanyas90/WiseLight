# Beginner spec for the Common Foundation lessons

Audience: a person who has never written code. The 42 lessons exist. You only write a small JSON spec per day;
a script applies it to the HTML. Do not edit any HTML or other file. Read `WiseLight_Standard` rules below.

Get each day's text with:  python3 tools/foundation_beginner/outline.py <day> [<day> ...]   (run from the site root, one or two days per call)
Read an earlier day the same way when you need to confirm it teaches something.

Write `tools/foundation_beginner/specs/day-NN.json`:

{
 "before": [ {"text": "You can save a file and open it in a browser", "day": 3} ],   // 2 to 4 bullets; "day" = the EARLIER foundation day that teaches it (open it and confirm).
                                                   // Use "page": "start-here" instead of "day" for computer basics (files, folders, installing, typing a command). Day 1: one bullet with no link, "Nothing. This is the starting point." plus one start-here bullet.
 "recap": "Yesterday: one plain sentence about the previous day.",                      // null for day 1
 "plain": [ {"section": 0, "text": "..."} ],      // 1 to 3 short "In plain words" boxes: everyday-language explanation (max 60 words) at the start of the sections a non-coder would find hardest. Accurate, no new facts beyond the lesson. HTML allowed: <code>, <strong>.
 "later": [ {"section": 1, "text": "<code>fetch</code> and <code>await</code> are taught on Days 24 and 25. For now ..."} ],   // only when a tool or term is used before it is taught; otherwise []
 "collapse": [ {"elements": ["2.3","2.4"], "label": "Go deeper: ... (optional)"} ],   // theory elements to hide in a collapsed block, ids from the outline
 "whys": ["...", "..."],            // one or two sentences each: WHY the given solution to Exercise 1 and Exercise 2 works
 "hint3": "..."                     // hint for Exercise 3, only if Exercise 3 has no "Hint:" text already
}

Rules
- Short sentences, plain words, second person. Never invent facts.
- collapse: the Learn tab must end at or under 2150 words (current count is printed; your added boxes count too).
  Collapse internals, edge cases, history, secondary reference tables, or a ul.wl-points / ol list that only repeats the paragraphs.
  NEVER collapse anything a quiz question, an exercise (any of 1 to 3), or a later lesson depends on. If the repeated form carries a unique fact that is needed, keep it open and collapse the other form.
  Never collapse a whole section (keep at least the first paragraph of each), the Key terms list, or a `wl-recap`.
  elements in one group must be consecutive siblings in the same section.
- If an exercise or solution in the outline looks factually wrong, do not fix it; report it in your final message.
- Final message: days done, their new estimated Learn counts, and any problems found. Keep it short.
