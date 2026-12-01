# Shutterpath platform (in progress)

The full photography learning platform. The static app at the repository root is the earlier version and still works on its own.

| Part | State |
|---|---|
| [Architecture and roadmap](docs/ARCHITECTURE.md) | Written |
| [Learning plan](docs/LEARNING_PLAN.md) | Outline of 44 lessons and 16 assignments; lesson text not written |
| [Web research notes](docs/RESEARCH.md) | First pass |
| [Book coverage map](curriculum/COVERAGE.md) | Page references found by keyword search |
| Personal planner (`src/planner.ts`) | 12 tests pass |
| Database and permissions (`supabase/`) | 57 checks pass on local PostgreSQL with Supabase parts stubbed |
| Web app, studio, quizzes, uploads, AI mentor, instructor and admin screens | **Not built** |

## Run the tests

```bash
node --experimental-strip-types --test src/planner.test.ts   # Node 22
./supabase/tests/run.sh                                      # PostgreSQL 15+ binaries; not as root
```

## Sources

The curriculum was mapped against 14 photography books and guides (titles in `curriculum/books.json`). The books and their text are not in this repository. To rebuild the map, put each book's extracted text in one folder, list the file names in `curriculum/books.local.json` as `{ "bookId": "name-without-.txt" }`, and run `node curriculum/build-coverage.mjs <folder>`.
