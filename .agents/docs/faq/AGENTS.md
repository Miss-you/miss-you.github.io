# Agent FAQ modules

Each file here covers one tool or area. [The index](../faq.md) lists the modules. These files are split by module so that parallel sessions edit different files; keep edits inside the module you are working on.

- Search by symptom first, for example `grep -rn 'PERMISSION_DENIED' .agents/docs/faq/`. If a `## 常见问题` entry matches, bump its 次数 and add the PR or Issue in the parentheses; if a `## 错题` entry matches, add the new case to it. Do not add a duplicate.
- Put environment and tool symptoms under `## 常见问题` with the fields 现象, 原因, 处理, 次数, 详情. Put judgment or process mistakes under `## 错题` with the fields 发生了什么, 为什么会错, 现在的规则 or 现在的做法, and 还没覆盖 when a gap remains. Every module keeps both sections; an empty section says `暂无。` until its first entry replaces that line. Write entries in Chinese and copy the format of an existing entry in the same section.
- Append a new entry at the end of its section. Put `<a id="<slug>"></a>` on the line before its `###` heading. Use a lowercase, hyphenated English slug that is unique within the file, and never rename it after it lands. The heading text may change later.
- Do not use global numbers or renumber entries. Do not edit the index or other modules when adding an entry. Link to an entry in the same file as `#<slug>` and to another module as `<module>.md#<slug>`.
- If no module fits, create `<module>.md` with a lowercase, hyphenated name for the tool or business area, copy an existing module's opening line and two sections, and add one row to the index's module table.
- When an entry reaches **3** occurrences, distill its fix into a script, a skill step, or an `AGENTS.md` rule, then add `- **已提炼**：写进 …（PR）` to that entry.
- Link to sources: PRs, Issues, and primary documents. Keep full rules in the primary document and summarize them here.
- After editing, check that relative links and `#slug` anchors resolve.
