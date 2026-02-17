(˶˃ ᵕ ˂˶)

**t** is a local CLI for todo lists
data stored in `~/.todo-cli/todos.json`

## install

```bash
bun install
```

**global install** (run `t` from anywhere):

```bash
cd /path/to/todo-cli
bun link --global
```

then: `t n "call mom"`, `t ls`, etc

## usage

**CLI commands**:

| command | description |
|--------|-------------|
| `n "text"` | add to now |
| `l "text"` | add to later |
| `ls [mode]` | list active (mode: now, n, later, l) |
| `lsn` | list now |
| `lsl` | list later |
| `d [mode]` | done mode: pick to archive |
| `a` | list archived |
| `c` |dDelete all archived |

## examples

```bash
t n "buy milk"
t l "plan vacation"
t ls
t lsn
t lsl
t d
t a
t c
```

**interactive mode**

```bash
t
```


