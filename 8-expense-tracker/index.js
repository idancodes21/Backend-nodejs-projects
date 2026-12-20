const fs = require("fs");
const path = require("path");

const { parseArgs } = require("util");

function parseArguments(argv) {
  try {
    const { values, positionals } = parseArgs({
      args: argv.slice(2),
      options: {
        description: { type: "string" },
        amount: { type: "string" },
        id: { type: "string" },
        month: { type: "string" },
      },
      allowPositionals: true,
    });

    return { command: positionals[0], options: values };
  } catch (error) {
    fail(error.message);
  }
}

const FILE_PATH = path.join(process.cwd(), "expense.json");

function fail(message) {
  console.error("Error: " + message);
  process.exit(1);
}

function loadExpenses() {
  if (!fs.existsSync(FILE_PATH)) {
    fs.writeFileSync(FILE_PATH, "[]");
    return [];
  }

  const text = fs.readFileSync(FILE_PATH, "utf-8");
  if (text.trim() === "") return [];

  try {
    return JSON.parse(text);
  } catch (error) {
    fail("expense.json is corrupted and could not be read.");
  }
}

function saveExpenses(expenses) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(expenses, null, 2));
}

function getNextId(expenses) {
  if (expenses.length === 0) return 1;
  return Math.max(...expenses.map((expense) => expense.id)) + 1;
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) ? id : null;
}

function now() {
  return new Date().toISOString();
}

function findExpenseOrFail(expenses, idText) {
  const id = parseId(idText);
  if (id === null) fail("Please provide a valid numeric expense ID.");

  const expense = expenses.find((e) => e.id === id);
  if (!expense) fail(`No expense found with ID ${id}.`);

  return expense;
}

function addExpense(description, amount) {
  if (!description || description.trim() === "") {
    fail('Please provide a description. Example: --description "School fees"');
  }

  const value = Number(amount);
  if (Number.isNaN(value) || value <= 0) {
    fail("Amount must be a number greater than 0.");
  }

  const expenses = loadExpenses();

  const expense = {
    id: getNextId(expenses),
    description: description.trim(),
    amount: value,
    createdAt: now(),
    updatedAt: now(),
  };

  expenses.push(expense);
  saveExpenses(expenses);
  console.log(`Expense added successfully (ID: ${expense.id})`);
}

function updateExpense(idText, description, amount) {
    if (!description || description.trim() === "") {
        fail('Please provide a new description. Example: update 1 "New Expense"')
    }

      const value = Number(amount);
      if (Number.isNaN(value) || value <= 0) {
      fail("Amount must be a number greater than 0.");
     }

    const expenses = loadExpenses();
    const expense = findExpenseOrFail(expenses, idText);

    expense.description = description.trim();
    expense.updatedAt = now();

    saveExpenses(expenses);
    console.log(`Expense ${expense.id} updated successfully.`)
}

function deleteExpense(idText) {
    const expenses = loadExpenses();
    const expense = findExpenseOrFail(expenses, idText);

    const remaining = expenses.filter((e) => e.id !== expense.id);

    saveExpenses(remaining);
    console.log(`Expense ${expense.id} deleted successfully.`);
}

function main() {
  const { command, options } = parseArguments(process.argv);

  switch (command) {
    case "add":
      addExpense(options.description, options.amount);
      break;

    case "update":
      updateExpense(options.id, options.description);
      break;

    case "delete":
      deleteExpense(options.id);
      break;

    default:
      fail(
        command
          ? `Unknown command "${command}".`
          : "No command given. Available: add, update, delete, list, summary",
      );
  }
}

main();

// List expense
