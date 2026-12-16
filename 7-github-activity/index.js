// Read the username from the command line and validate that it exists.
function getUsername(args) {
  const username = args[2];

  if (!username) {
    console.error("Usage: github-activity <username>");
    process.exit(1);
  }

  return username;
}

// Call the GitHub API and return the parsed JSON.
async function fetchEvents(username) {
  const url = `https://api.github.com/users/${username}/events`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  const data = await response.json();
  return data;
}

const username = getUsername(process.argv);

fetchEvents(username).then((events) => {
  console.log(events);
});