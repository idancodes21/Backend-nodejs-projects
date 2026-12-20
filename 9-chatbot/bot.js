import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

let username = process.argv[2]?.trim() || 'friend';
const history = [];
const MAX_HISTORY = 20;

function timeGreeting(name) {
  const hour = new Date().getHours();
  if (hour < 12) return `Good morning, ${name}!`;
  if (hour < 17) return `Good afternoon, ${name}!`;
  return `Good evening, ${name}!`;
}

function pushHistory(role, content) {
  history.push({ role, content });
  if (history.length > MAX_HISTORY) {
    history.splice(0, history.length - MAX_HISTORY);
  }
}

async function saveSession() {
  const safeName = username.replace(/[^a-z0-9_-]/gi, '_') || 'user';
  const filePath = path.join('sessions', `${safeName}.json`);
  await fs.mkdir('sessions', { recursive: true });
  await fs.writeFile(
    filePath,
    JSON.stringify({ username, savedAt: new Date().toISOString(), history }, null, 2)
  );
  return filePath;
}

async function handleCommand(raw) {
  const [cmd, ...rest] = raw.trim().split(/\s+/);
  const arg = rest.join(' ').trim();

  switch (cmd.toLowerCase()) {
    case '/help':
      return 'Commands: /help, /time, /name <newName>, /history, /save, /clear, /exit';
    case '/time':
      return timeGreeting(username);
    case '/name':
      if (!arg) return 'Usage: /name <newName>';
      username = arg;
      return `Updated your name to ${username}.`;
    case '/history':
      return history.length
        ? history.map((m, i) => `${i + 1}. [${m.role}] ${m.content}`).join('\n')
        : 'No messages yet.';
    case '/save': {
      const file = await saveSession();
      return `Saved session to ${file}`;
    }
    case '/clear':
      history.length = 0;
      return 'Conversation history cleared.';
    default:
      return null; // Not a command
  }
}

async function generateReply(message) {
  const clean = message.toLowerCase();

  if (clean.includes('hi') || clean.includes('hello')) {
    return `${timeGreeting(username)} How can I help?`;
  }
  if (clean.includes('who am i')) {
    return `You're ${username}, and we've exchanged ${history.length} messages so far.`;
  }
  if (clean.endsWith('?')) {
    return `Good question, ${username}—I don't have a model wired up yet, so I'm still running on rules.`;
  }
  return `Noted (${history.length + 1} turns in memory): "${message}"`;
}

const rl = readline.createInterface({ input, output });
console.log(`${timeGreeting(username)} Type /help for commands or /exit to quit.`);

try {
  while (true) {
    const inputLine = await rl.question('> ');
    const trimmed = inputLine.trim();
    if (!trimmed) continue;

    if (trimmed.toLowerCase() === '/exit') {
      await saveSession();
      console.log('Session saved. Bye!');
      break;
    }

    if (trimmed.startsWith('/')) {
      const cmdOutput = await handleCommand(trimmed);
      console.log(cmdOutput ?? `Unknown command: ${trimmed}. Try /help.`);
      continue;
    }

    pushHistory('user', trimmed);
    const reply = await generateReply(trimmed);
    pushHistory('assistant', reply);
    console.log(reply);
  }
} finally {
  rl.close();
}
