const fs = require("fs")
const path = require('path')

const FILE_PATH = path.join(process.cwd(), "task.json")

const STATUS = {
    TODO: "todo",
    IN_PROGRESS: "in-progress",
    DONE: "done"
}

function loadTasks() {
    if (!fs.existsSync(FILE_PATH)) {
        fs.writeFileSync(FILE_PATH, "[]");
        return;
    }
    const text = fs.readFileSync(FILE_PATH, "utf-8");
    if (text.trim() === "") return [];
    try {
        return JSON.parse(text)
    } catch (error) {
        console.log("Error: task.json is corrupted and could not be read.")
        process.exit(1);
    }
}

function saveTasks(tasks) {
    fs.writeFileSync(FILE_PATH, JSON.stringify(tasks, null, 2));
}

function getNextId(tasks) {
    if (tasks.length === 0) return 1;
    return Math.max(...tasks.map((tasks) => tasks.id)) + 1;
}

function parseId(value) {
    const id = Number(value);
    return Number.isInteger(id) ? id : null
}

function now() {
    return new Date().toString();
}

function fail(message) {
  console.error("Error: " + message);
  process.exit(1);
}

function findTaskOrFail(tasks, idText) {
  const id = parseId(idText);
  if (id === null) fail("Please provide a valid numeric task ID.");

  const task = tasks.find((t) => t.id === id);
  if (!task) fail(`No task found with ID ${id}.`);

  return task;
}

function addTask(description) {
  if (!description || description.trim() === "") {
    fail('Please provide a description. Example: add "Buy groceries"');
  }

  const tasks = loadTasks(); 
  const task = {
    id: getNextId(tasks),
    description: description.trim(),
    status: STATUS.TODO, 
    createdAt: now(),
    updatedAt: now(),
  };

  tasks.push(task); 
  saveTasks(tasks); 

  console.log(`Task added successfully (ID: ${task.id})`);
}

function updateTask(idText, description) {
  if (!description || description.trim() === "") {
    fail('Please provide a new description. Example: update 1 "New text"');
  }

  const tasks = loadTasks();
  const task = findTaskOrFail(tasks, idText);

  task.description = description.trim();
  task.updatedAt = now(); 

  saveTasks(tasks);
  console.log(`Task ${task.id} updated successfully.`);
}

// node task-cli.js delete 1
function deleteTask(idText) {
  const tasks = loadTasks();
  const task = findTaskOrFail(tasks, idText); 

    // filter keeps every task EXCEPT the one with this ID
  const remaining = tasks.filter((t) => t.id !== task.id);

  saveTasks(remaining);
  console.log(`Task ${task.id} deleted successfully.`);
}

function markTask(idText, newStatus) {
  const tasks = loadTasks();
  const task = findTaskOrFail(tasks, idText);

  task.status = newStatus;
  task.updatedAt = now();

  saveTasks(tasks);
  console.log(`Task ${task.id} marked as ${newStatus}.`);
}

function listTasks(filter) {
  const validFilters = Object.values(STATUS);
  if (filter && !validFilters.includes(filter)) {
    fail(`Unknown filter "${filter}". Use: ${validFilters.join(", ")}`);
  }

  const tasks = loadTasks();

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
    listTasks(rest[0]); 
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