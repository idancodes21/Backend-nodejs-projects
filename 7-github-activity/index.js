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

  let response;

  try {
    response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
  } catch (error) {
    throw new Error(
      "Network error. Check your internet connection and try again.",
    );
  }

  if (response.status === 404) {
    throw new Error("User not found!");
  }

  if (response.status === 403 || response.status === 429) {
   throw new Error("GitHub API rate limit reached. Please wait a while and try again.");
  }

  if (!response.ok) {
   throw new Error(`GitHub API error (status ${response.status}). Try again later.`);
  }

  return await response.json();
}

const username = getUsername(process.argv);

fetchEvents(username)
  .then((events) => {
    console.log(events);
  })
  .catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
