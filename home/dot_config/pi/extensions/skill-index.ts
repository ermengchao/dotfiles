import { basename, dirname } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

// Keep the skill registry intact. Only shorten the index sent with the local provider.
export default function (pi: ExtensionAPI) {
  pi.on("before_agent_start", (event, ctx) => {
    if (ctx.model?.provider !== "local") return;

    const { sections, skills } = event.systemPromptOptions;
    if (sections.skills || !event.systemPrompt.includes("<available_skills>")) return;

    const groups = new Map<string, string[]>();
    for (const skill of skills) {
      if (skill.disableModelInvocation) continue;
      const folder = dirname(skill.filePath);
      const root = dirname(folder);
      const relative = basename(folder) + "/" + basename(skill.filePath);
      const path = relative.endsWith("/SKILL.md") ? basename(folder) : relative;
      const label = path === skill.name ? path : skill.name + " = " + path;
      const text = skill.description.replace(/\s+/g, " ").trim();
      const hint = text.length <= 72 ? text : text.slice(0, 72).replace(/\s+\S*$/, "") + "…";
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root)!.push(label + " | " + hint);
    }
    if (!groups.size) return;

    const lines = [
      "For a requested or relevant skill, read its full file before use. Hints are abbreviated.",
      "Under each root: name [= folder] | hint. Default folder is the name. Read ROOT/folder/SKILL.md.",
      "If a .md file is listed, use that path under ROOT. Resolve references relative to the skill file.",
    ];
    for (const [root, entries] of groups) lines.push("ROOT " + root, ...entries);
    sections.skills = lines.join("\n").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  });
}
