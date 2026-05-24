interface GitHubRepoData {
  stars: number
  forks: number
  lastUpdated: Date
}

export async function fetchGitHubRepoStats(
  githubUrl: string
): Promise<GitHubRepoData | null> {
  const match = githubUrl.match(/github\.com\/([^/]+)\/([^/]+)/)
  if (!match) return null

  const [, owner, repo] = match
  const cleanRepo = repo.replace(/\.git$/, "")

  const token = process.env.GITHUB_TOKEN
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  try {
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${cleanRepo}`,
      { headers, next: { revalidate: 3600 } }
    )
    if (!response.ok) return null

    const data = await response.json()
    return {
      stars: data.stargazers_count ?? 0,
      forks: data.forks_count ?? 0,
      lastUpdated: new Date(data.pushed_at || data.updated_at),
    }
  } catch {
    return null
  }
}
