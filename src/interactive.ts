import { select, input, confirm, checkbox } from "@inquirer/prompts";
import type { TodoManager } from "./todo-manager";
import type { Todo } from "./todo-manager";

const dim = (text: string) => `\x1b[2m${text}\x1b[22m`;

function formatTodos(todos: Todo[]) {
  if (todos.length === 0) return dim("(none)");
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

export async function runInteractive(manager: TodoManager): Promise<void> {
  const choices = [
    { name: "list", value: "list" },
    { name: "add", value: "add" },
    { name: "done", value: "done" },
    { name: "archive", value: "archive" },
    { name: "clean", value: "clean" },
    { name: "exit", value: "exit" },
  ];

  while (true) {
    const action = await select({
      message: "",
      choices,
    });

    if (action === "exit") break;

    switch (action) {
      case "list": {
        const todos = manager.listActive();
        console.log(formatTodos(todos));
        console.log();
        break;
      }
      case "add": {
        const text = await input({ message: "text" });
        const modeInput =
          (await input({ message: "now or later?", default: "now" })) ||
          "now";
        const mode = modeInput.toLowerCase().startsWith("l") ? "later" : "now";
        manager.add(text, mode);
        console.log(text.toLowerCase(), dim(`(${mode})`));
        console.log();
        break;
      }
      case "done": {
        const todos = manager.listActive();
        if (todos.length === 0) {
          console.log(dim("(none)"));
          console.log();
          break;
        }
        let ids: string[] = [];
        try {
          ids = await checkbox({
            message: "",
            choices: todos.map((t) => ({ name: t.text, value: t.id })),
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
            const remaining = manager.listActive().length;
            console.log(`${remaining} remaining`);
            console.log();
            break;
          }
          throw e;
        }
        for (const id of ids) manager.archive(id);
        console.log(ids.length);
        console.log();
        break;
      }
      case "archive": {
        const todos = manager.listArchived();
        console.log(formatTodos(todos));
        console.log();
        break;
      }
      case "clean": {
        const ok = await confirm({ message: "clean?", default: false });
        if (ok) {
          const n = manager.deleteArchived();
          console.log(n);
        }
        console.log();
        break;
      }
    }
  }
}
