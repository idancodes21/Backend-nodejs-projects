function getUsername(args) {
  const username = args[2];

  if (!username) {
    console.error("Usage: github-activity <username>");
    process.exit(1);
  }

  return username;
}

const username = getUsername(process.argv);
console.log(username);