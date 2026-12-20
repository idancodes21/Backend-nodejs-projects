import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const username = process.argv[2]?.trim() || 'friend';
const rl = readline.createInterface({ input, output });

async function reply(message) {
  const clean = message.trim().toLowerCase();
  if (clean.includes('hi') || clean.includes('hello')) {
    return `Hey ${username}! What are we building?`;
  }
  return `You said: "${message}"`;
}

console.log(`Chat started for ${username}. Type "exit" to quit.`);

while (true) {
  const message = await rl.question('> ');
  if (message.trim().toLowerCase() === 'exit') break;
  console.log(await reply(message));
}

rl.close();
