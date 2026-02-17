import { nanoid } from "nanoid";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import { z } from "zod";

export type Mode = "now" | "later";

const TodoSchema = z.object({
  id: z.string(),
  text: z.string(),
  mode: z.enum(["now", "later"]),
  isArchived: z.boolean(),
  createdAt: z.number(),
});

export type Todo = z.infer<typeof TodoSchema>;

const DataSchema = z.object({
  todos: z.array(TodoSchema),
});

type Data = z.infer<typeof DataSchema>;

const DATA_DIR = join(
  process.env.HOME ?? process.env.USERPROFILE ?? ".",
  ".todo-cli",
);
const DATA_FILE = join(DATA_DIR, "todos.json");

function load(): Data {
  if (!existsSync(DATA_FILE)) {
    return { todos: [] };
  }
  const raw = readFileSync(DATA_FILE, "utf-8");
  const parsed = JSON.parse(raw) as unknown;
  const data = parsed as { todos: unknown[] };
  // migrate old category -> mode
  if (data?.todos) {
    for (const t of data.todos as Record<string, unknown>[]) {
      if ("category" in t && !("mode" in t)) {
        const cat = String(t.category).toLowerCase();
        (t as Record<string, string>).mode =
          cat === "later" ? "later" : "now";
        delete t.category;
      }
    }
  }
  return DataSchema.parse(data);
}

function save(data: Data): void {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
}

function sortByModeThenDate(todos: Todo[]): Todo[] {
  return [...todos].sort((a, b) => {
    if (a.mode !== b.mode) return a.mode === "now" ? -1 : 1;
    return a.createdAt - b.createdAt;
  });
}

export class TodoManager {
  add(text: string, mode: Mode): Todo {
    const data = load();
    const todo: Todo = {
      id: nanoid(8),
      text: text.toLowerCase(),
      mode,
      isArchived: false,
      createdAt: Date.now(),
    };
    data.todos.push(todo);
    save(data);
    return todo;
  }

  listActive(mode?: Mode): Todo[] {
    const data = load();
    let todos = data.todos.filter((t) => !t.isArchived);
    if (mode) todos = todos.filter((t) => t.mode === mode);
    return sortByModeThenDate(todos);
  }

  listArchived(): Todo[] {
    const data = load();
    return sortByModeThenDate(data.todos.filter((t) => t.isArchived));
  }

  archive(id: string): Todo | null {
    const data = load();
    const todo = data.todos.find((t) => t.id === id);
    if (!todo) return null;
    todo.isArchived = true;
    save(data);
    return todo;
  }

  deleteArchived(): number {
    const data = load();
    const before = data.todos.length;
    data.todos = data.todos.filter((t) => !t.isArchived);
    const removed = before - data.todos.length;
    save(data);
    return removed;
  }
}
