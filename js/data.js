// Load independent resources in parallel. Keep the rest of the portfolio
// available even if an individual JSON file fails to load.
async function read(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${response.status} ${path}`);
  return response.json();
}

export async function loadContent() {
  const manifest = await read('content/content_manifest.json');
  const results = await Promise.allSettled([
    ...manifest.projects.map(file => read('content/' + file)),
    ...manifest.cases.map(file => read('content/' + file)),
    read('content/skills.json'),
    read('content/' + manifest.posts)
  ]);
  const count = manifest.projects.length;
  const values = results.map(result => result.value);
  return {
    projects: values.slice(0, count).filter(Boolean),
    cases: values.slice(count, -2).filter(Boolean),
    skills: values.at(-2) || [],
    posts: values.at(-1) || [],
    incomplete: results.some(result => result.status === 'rejected')
  };
}
