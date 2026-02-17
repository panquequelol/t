#!/usr/bin/env bun
import { cac } from "cac";
import { checkbox } from "@inquirer/prompts";
import { TodoManager } from "./todo-manager";
import { runInteractive } from "./interactive";

const cli = cac("t");
const manager = new TodoManager();
const dim = (text: string) => `\x1b[2m${text}\x1b[22m`;

function formatTodos(
  todos: { text: string; mode: string }[],
  filterMode?: string,
) {
  if (todos.length === 0) return dim("(none)");
  if (filterMode) {
    return todos.map((t) => `- ${t.text}`).join("\n");
  }
  let lastMode = "";
  const lines: string[] = [];
  for (const t of todos) {
    if (t.mode !== lastMode) {
      lines.push(`\n${dim(`[${t.mode}]`)}`);
      lastMode = t.mode;
    }
    lines.push(`- ${t.text}`);
  }
  return lines.join("\n").trim();
}

function parseMode(s: string): "now" | "later" | null {
  const m = s.toLowerCase();
  if (m === "now" || m === "n") return "now";
  if (m === "later" || m === "l") return "later";
  return null;
}

cli
  .command("[...]", "interactive mode (default)")
  .action(() => runInteractive(manager));

cli
  .command("n [text]", "add todo to now")
  .action((text?: string) => {
    if (!text?.trim()) {
      console.log('to add to now, enter a string, eg: n "call mom"');
      return;
    }
    manager.add(text, "now");
    console.log(text.toLowerCase(), dim("(now)"));
  });

cli
  .command("l [text]", "add todo to later")
  .action((text?: string) => {
    if (!text?.trim()) {
      console.log('to add to later, enter a string, eg: l "call mom"');
      return;
    }
    manager.add(text, "later");
    console.log(text.toLowerCase(), dim("(later)"));
  });

cli
  .command("ls [mode]", "list active todos (mode: now|n, later|l)")
  .action((mode?: string) => {
    const m = mode ? parseMode(mode) : undefined;
    const modeFilter = m ?? undefined;
    const todos = manager.listActive(modeFilter);
    console.log(formatTodos(todos, modeFilter));
  });

cli.command("lsn", "list now todos").action(() => {
  const todos = manager.listActive("now");
  console.log(formatTodos(todos, "now"));
});

cli.command("lsl", "list later todos").action(() => {
  const todos = manager.listActive("later");
  console.log(formatTodos(todos, "later"));
});

cli
  .command("d [mode]", "done mode: pick todos to archive")
  .action(async (mode?: string) => {
    const m = mode ? parseMode(mode) : undefined;
    const modeFilter = m ?? undefined;
    const todos = manager.listActive(modeFilter);
    if (todos.length === 0) {
      console.log(dim("(none)"));
      return;
    }
    let ids: string[] = [];
    try {
      ids = await checkbox({
        message: "",
        choices: todos.map((t) => ({
          name: t.text,
          value: t.id,
        })),
        theme: {
          prefix: "",
          style: {
            highlight: (text: string) => text,
            message: (text: string) => text,
          },
        },
      });
    } catch (e) {
      if (e instanceof Error && e.name === "ExitPromptError") {
        const remaining = manager.listActive(modeFilter).length;
        console.log(`${remaining} remaining`);
        return;
      }
      throw e;
    }
    for (const id of ids) manager.archive(id);
    console.log(ids.length);
  });

cli.command("h", "show this help message").action(() => {
  console.log(`Usage: ${dim("t")} [command] [options]

${dim("Commands:")}
  ${dim("n")}     <text>             add to now
  ${dim("l")}     <text>             add to later
  ${dim("ls")}    [now|n|later|l]    list active todos
  ${dim("lsn")}                      list now
  ${dim("lsl")}                      list later
  ${dim("d")}     [now|n|later|l]     done mode: pick to archive
  ${dim("a")}                         list archived
  ${dim("c")}                         delete all archived
  ${dim("(no cmd)")}                 interactive mode (default)

${dim("Options:")}
  ${dim("--help, -h")}               show this help message`);
});

cli.command("a", "list archived todos").action(() => {
  const todos = manager.listArchived();
  console.log(formatTodos(todos));
});

cli.command("c", "delete all archived").action(() => {
  const n = manager.deleteArchived();
  console.log(n);
});

cli.parse();
