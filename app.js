// Task Tracker CLI
// Usage: node task-cli.js <command> [arguments]
// No external libraries: only Node's built-in "fs" and "path" modules.

const fs = require("fs");
const path = require("path");

// ---------------------------------------------------------------
// 1. CONFIG
// ---------------------------------------------------------------

// The spec says: store tasks in a JSON file in the current directory.
// process.cwd() = the folder you ran the command from.
const FILE_PATH = path.join(process.cwd(), "tasks.json");

// The only three allowed status values (exact strings matter,
// because "list todo" filters by comparing against these).
const STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in-progress",
  DONE: "done",
};

// ---------------------------------------------------------------
// 2. FILE LAYER: the only two functions that touch the file
// ---------------------------------------------------------------

// Returns an array of tasks. Creates the file if it doesn't exist.
function loadTasks() {
  // Requirement: "The JSON file should be created if it does not exist."
  if (!fs.existsSync(FILE_PATH)) {
    fs.writeFileSync(FILE_PATH, "[]"); // start with an empty array
    return [];
  }

  const text = fs.readFileSync(FILE_PATH, "utf-8"); // file content as a string

  // Edge case: file exists but is empty
  if (text.trim() === "") return [];

  // JSON.parse turns the text into a real JavaScript array.
  // It throws if the JSON is broken, so we catch it and exit cleanly.
  try {
    return JSON.parse(text);
  } catch (error) {
    console.error("Error: tasks.json is corrupted and could not be read.");
    process.exit(1); // stop the program with an error code
  }
}

// Takes an array of tasks and writes it to the file.
function saveTasks(tasks) {
  // JSON.stringify turns data back into text.
  // (tasks, null, 2) means "pretty print with 2-space indentation"
  // so the file is readable when you open it.
  fs.writeFileSync(FILE_PATH, JSON.stringify(tasks, null, 2));
}

// ---------------------------------------------------------------
// 3. HELPERS
// ---------------------------------------------------------------

// New ID = highest existing ID + 1.
// We don't use tasks.length + 1, because after deleting a task
// that could create a duplicate ID.
function getNextId(tasks) {
  if (tasks.length === 0) return 1;
  return Math.max(...tasks.map((task) => task.id)) + 1;
}

// Turns the text from the terminal ("3") into a real number (3).
// Returns null if it isn't a valid whole number.
function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) ? id : null;
}

// Full date and time in ISO format, e.g. "2026-12-15T10:04:00.000Z"
function now() {
  return new Date().toISOString();
}

// Prints an error and stops the program.
function fail(message) {
  console.error("Error: " + message);
  process.exit(1);
}

// Finds a task by the ID the user typed. Stops with an error if the
// ID is invalid or missing. Returns the task object itself, so
// changing it changes the array that we then save.
function findTaskOrFail(tasks, idText) {
  const id = parseId(idText);
  if (id === null) fail("Please provide a valid numeric task ID.");

  const task = tasks.find((t) => t.id === id);
  if (!task) fail(`No task found with ID ${id}.`);

  return task;
}

// ---------------------------------------------------------------
// 4. COMMANDS: one function per feature
// ---------------------------------------------------------------

// node task-cli.js add "Buy groceries"
function addTask(description) {
  if (!description || description.trim() === "") {
    fail('Please provide a description. Example: add "Buy groceries"');
  }

  const tasks = loadTasks(); // 1. read
  const task = {
    id: getNextId(tasks),
    description: description.trim(),
    status: STATUS.TODO, // every new task starts as "todo"
    createdAt: now(),
    updatedAt: now(),
  };

  tasks.push(task); // 2. change
  saveTasks(tasks); // 3. write

  console.log(`Task added successfully (ID: ${task.id})`);
}

// node task-cli.js update 1 "Buy groceries and cook dinner"
function updateTask(idText, description) {
  if (!description || description.trim() === "") {
    fail('Please provide a new description. Example: update 1 "New text"');
  }

  const tasks = loadTasks();
  const task = findTaskOrFail(tasks, idText);

  task.description = description.trim();
  task.updatedAt = now(); // updatedAt must change on every update

  saveTasks(tasks);
  console.log(`Task ${task.id} updated successfully.`);
}

// node task-cli.js delete 1
function deleteTask(idText) {
  const tasks = loadTasks();
  const task = findTaskOrFail(tasks, idText); // makes sure it exists

  // filter keeps every task EXCEPT the one with this ID
  const remaining = tasks.filter((t) => t.id !== task.id);

  saveTasks(remaining);
  console.log(`Task ${task.id} deleted successfully.`);
}

// node task-cli.js mark-in-progress 1
// node task-cli.js mark-done 1
// One function handles both, because only the status value differs.
function markTask(idText, newStatus) {
  const tasks = loadTasks();
  const task = findTaskOrFail(tasks, idText);

  task.status = newStatus;
  task.updatedAt = now();

  saveTasks(tasks);
  console.log(`Task ${task.id} marked as ${newStatus}.`);
}

// node task-cli.js list            (all)
// node task-cli.js list done       (filtered)
function listTasks(filter) {
  // Validate the filter first, if one was given
  const validFilters = Object.values(STATUS);
  if (filter && !validFilters.includes(filter)) {
    fail(`Unknown filter "${filter}". Use: ${validFilters.join(", ")}`);
  }

  const tasks = loadTasks();

  // No filter = show everything, otherwise only matching status
  const toShow = filter ? tasks.filter((t) => t.status === filter) : tasks;

  if (toShow.length === 0) {
    console.log("No tasks found.");
    return;
  }

  for (const task of toShow) {
    console.log(`[${task.id}] ${task.description}`);
    console.log(`     status: ${task.status}`);
    console.log(`     created: ${task.createdAt}`);
    console.log(`     updated: ${task.updatedAt}`);
  }
}

// ---------------------------------------------------------------
// 5. ENTRY POINT: read the terminal input and pick the command
// ---------------------------------------------------------------

// argv[0] = node, argv[1] = this file, so real input starts at index 2.
// "command" = first word, "rest" = everything after it.
const [command, ...rest] = process.argv.slice(2);

switch (command) {
  case "add":
    addTask(rest[0]);
    break;
  case "update":
    updateTask(rest[0], rest[1]);
    break;
  case "delete":
    deleteTask(rest[0]);
    break;
  case "mark-in-progress":
    markTask(rest[0], STATUS.IN_PROGRESS);
    break;
  case "mark-done":
    markTask(rest[0], STATUS.DONE);
    break;
  case "list":
    listTasks(rest[0]); // rest[0] is undefined when no filter is given
    break;
  default:
    console.log("Usage:");
    console.log('  node task-cli.js add "description"');
    console.log('  node task-cli.js update <id> "new description"');
    console.log("  node task-cli.js delete <id>");
    console.log("  node task-cli.js mark-in-progress <id>");
    console.log("  node task-cli.js mark-done <id>");
    console.log("  node task-cli.js list [todo|in-progress|done]");
    break;
}