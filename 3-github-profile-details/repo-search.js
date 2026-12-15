const keyword = process.argv[2];

function printError(message) {
  console.error(`error: ${message}`);
  process.exitCode = 1;
}

async function searchRepositories(query) {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=5`;

  let response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'github-repo-search-cli',
      },
    });
  } catch {
    printError('could not reach GitHub');
    return null;
  }

  if (!response.ok) {
    printError(`GitHub API request failed with status ${response.status}`);
    return null;
  }

  const data = await response.json();
  if (!Array.isArray(data.items) || data.items.length === 0) {
    printError(`no repositories found for "${query}"`);
    return null;
  }

  return data.items.slice(0, 5);
}

function displayRepositories(repos) {
  repos.forEach((repo, index) => {
    console.log(`${index + 1}. ${repo.name ?? 'N/A'}`);
    console.log(`   Description: ${repo.description ?? 'No description provided'}`);
    console.log(`   Stars: ${repo.stargazers_count ?? 0}`);
    console.log(`   Language: ${repo.language ?? 'Not specified'}`);
    console.log(`   URL: ${repo.html_url ?? 'N/A'}`);
  });
}

async function main() {
  if (!keyword || !keyword.trim()) {
    printError('missing search keyword (usage: node cli.js <keyword>)');
    return;
  }

  const repos = await searchRepositories(keyword.trim());
  if (repos) {
    displayRepositories(repos);
  }
}

main();