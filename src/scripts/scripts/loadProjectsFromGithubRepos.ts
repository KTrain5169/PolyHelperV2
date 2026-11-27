import BaseScript from '../private/BaseScript.ts';
import ScriptMetadata from '../private/metadata/ScriptMetadata.ts';
import { getOrganizationRepositories } from '../../utils/githubUtils.ts';

class LoadProjectsFromGithubReposScript extends BaseScript {
  private readonly source = 'Polyfrost Repo';
  override readonly metadata = new ScriptMetadata('loadProjectsFromGithubRepos');

  override async execute(): Promise<void> {
    const repos = await getOrganizationRepositories().then((repos) =>
      repos
        .filter((repo) => !repo.archived && !repo.fork && !repo.private)
        .sort((a, b) => new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime())
    );
    for (const repo of repos) {
      if (this.scripts.application.database.getProjectByName(repo.name)) continue;
      this.scripts.application.database.insertProject({
        name: repo.name,
        source: this.source,
        sourceUrl: repo.html_url,
        modrinthId: null,
        notes: null
      });
    }
  }
}

export default LoadProjectsFromGithubReposScript;
