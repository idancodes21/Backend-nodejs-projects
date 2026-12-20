const fs = require("fs");
const path = require("path");
const { parseArgs } = require("util");

const FILE_PATH = path.join(process.cwd(), "expense.json");
const CURRENCY = "$";

function fail(message) {
  console.error("Error: " + message);
  process.exit(1);
}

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

// Convert text to a positive number, or stop with an error.
function parseAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    fail("Amount must be a number greater than 0.");
  }
  return amount;
}

function now() {
  return new Date().toISOString();
}

// "2026-12-19T23:30:00.000Z" -> "2026-12-20" (in the user's local time)
function formatDate(isoString) {
  const date = new Date(isoString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function sumAmounts(expenses) {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  return Math.round(total * 100) / 100; 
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

  const value = parseAmount(amount);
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
  if (description === undefined && amount === undefined) {
    fail("Provide --description and/or --amount to update.");
  }

  if (description !== undefined && description.trim() === "") {
    fail("Description cannot be empty.");
  }

  const newAmount = amount !== undefined ? parseAmount(amount) : undefined;

  const expenses = loadExpenses();
  const expense = findExpenseOrFail(expenses, idText);

  if (description !== undefined) expense.description = description.trim();
  if (newAmount !== undefined) expense.amount = newAmount;
  expense.updatedAt = now();

  saveExpenses(expenses);
  console.log(`Expense ${expense.id} updated successfully.`);
}

function deleteExpense(idText) {
  const expenses = loadExpenses();
  const expense = findExpenseOrFail(expenses, idText);

  const remaining = expenses.filter((e) => e.id !== expense.id);

  saveExpenses(remaining);
  console.log(`Expense ${expense.id} deleted successfully.`);
}

function listExpenses() {
  const expenses = loadExpenses();

  if (expenses.length === 0) {
    console.log("No expenses found.");
    return;
  }

  const idWidth = 5;
  const dateWidth = 12;
  const descWidth =
    Math.max("Description".length, ...expenses.map((e) => e.description.length)) + 2;

  console.log(
    "ID".padEnd(idWidth) +
      "Date".padEnd(dateWidth) +
      "Description".padEnd(descWidth) +
      "Amount",
  );

  expenses.forEach((expense) => {
    console.log(
      String(expense.id).padEnd(idWidth) +
        formatDate(expense.createdAt).padEnd(dateWidth) +
        expense.description.padEnd(descWidth) +
        `${CURRENCY}${expense.amount}`,
    );
  });
}

function summarizeExpenses(monthText) {
  const expenses = loadExpenses();

  // No month given: total of everything.
  if (monthText === undefined) {
    console.log(`Total expenses: ${CURRENCY}${sumAmounts(expenses)}`);
    return;
  }

  const month = Number(monthText);
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    fail("Month must be a number from 1 to 12.");
  }

  const year = new Date().getFullYear();

  const monthExpenses = expenses.filter((expense) => {
    const date = new Date(expense.createdAt);
    return date.getFullYear() === year && date.getMonth() === month - 1;
  });

  const monthName = new Date(year, month - 1).toLocaleString("en-US", {
    month: "long",
  });

  console.log(
    `Total expenses for ${monthName}: ${CURRENCY}${sumAmounts(monthExpenses)}`,
  );
}

function main() {
  const { command, options } = parseArguments(process.argv);

  switch (command) {
    case "add":
      addExpense(options.description, options.amount);
      break;

    case "update":
      updateExpense(options.id, options.description, options.amount);
      break;

    case "delete":
      deleteExpense(options.id);
      break;

    case "list":
      listExpenses();
      break;

    case "summary":
      summarizeExpenses(options.month);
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