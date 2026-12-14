# renovate-gitlab-selfhosted

Run [Renovate](https://docs.renovatebot.com/) on a self-hosted GitLab from a single CI project. One pipeline scans every repository in your groups and opens merge requests for outdated dependencies and known vulnerabilities (CVE/GHSA).

GitHub has Dependabot built in. GitLab Free and self-hosted instances don't, so this repository is the setup I use instead.

## What you get

- Regular updates once a week, before 06:00 on Monday.
- Security updates at any time, labelled `security`, using GitHub advisories and [OSV](https://osv.dev/).
- Grouped non-major updates per ecosystem (Go, npm, Python), so one repository gets one MR instead of twenty.
- Major updates wait for approval on the Dependency Dashboard issue.
- No automerge. A developer reviews and merges every MR.
- At most 5 open MRs per repository and 10 new MRs per hour.

## Files

| File | Purpose |
|---|---|
| `renovate/config.js` | Bot settings: GitLab endpoint, which groups to scan, commit author. |
| `renovate/default.json` | Shared update rules every scanned repository inherits. |
| `examples/renovate.json` | Optional per-repository file to override or extend the shared rules. |
| `.gitlab-ci.yml` | Config validation, the Renovate job, and an opt-in Docker cleanup job. |

## Setup

1. **Create a bot user** in GitLab, for example `renovate-bot`, and give it the **Developer** role on the groups it should scan. If your Go modules import private modules from other groups, it needs at least Reporter there too.
2. **Create a personal access token** for the bot with the scopes `api`, `read_user` and `write_repository`.
3. **Create a project** for this repository in GitLab and push these files to it.
4. **Add CI/CD variables** under *Settings > CI/CD > Variables*:

   | Variable | Value | Notes |
   |---|---|---|
   | `RENOVATE_TOKEN` | the bot token | Masked. If Protected, run the pipeline from a protected branch. |
   | `RENOVATE_GITHUB_COM_TOKEN` | a read-only GitHub token | Optional, but without it Renovate cannot fetch release notes and hits github.com rate limits quickly. |

5. **Edit `renovate/config.js`:** set `autodiscoverFilter` to your groups and `gitAuthor` to the bot's name and a valid email.
6. **Add a pipeline schedule** under *Build > Pipeline schedules*, for example `0 1 * * 1` (every Monday 01:00) on the default branch.
7. **Run it once by hand:** *Build > Pipelines > Run pipeline*. The job log shows `Autodiscovered N repositories`, then one block per repository.

If your runners only take tagged jobs, add `tags:` to the jobs in `.gitlab-ci.yml`.

## Scope and opting out

`autodiscoverFilter` decides which repositories are scanned. Start with one group, check the MRs and pipelines it produces, then widen it:

```js
autodiscoverFilter: ['my-group/backend/**', 'my-group/tools/**', '!my-group/archive/**'],
```

A repository that should be left alone adds `renovate.json` at its root:

```json
{ "enabled": false }
```

Because `inheritConfig` is on, repositories need no file at all to use the shared rules. Add `examples/renovate.json` to a repository only when it needs something different.

## Tips

- **One run at a time.** A run over a hundred repositories can take hours. `resource_group: renovate` stops two runs from overlapping, and `timeout: 3h` keeps a stuck run from blocking the runner forever.
- **Watch the runner disk.** Renovate clones every repository and pulls dependencies, and Docker images pile up on the runner host. `RENOVATE_BASE_DIR` points at `/tmp` so clones are thrown away with the job container.
- **Docker cleanup job.** If the runner host fills up, run the pipeline with the variable `DOCKER_PRUNE=true`. The `runner-docker-prune` job removes stopped containers, unused images and build cache through the Docker socket, and prints the space before and after. It never touches volumes. It only works when the runner mounts `/var/run/docker.sock`, and it cleans the **whole host**, not just this project's images.
- **Merge order.** If a dependency needs a newer language version (for example a Go module that requires Go 1.26), merge the `golang` image MR first. Otherwise the dependency MR fails to build.
- **Don't close stale MRs.** Rebase or retry them from the MR page, or resolve the conflict and merge. A closed MR is not reopened for the same version.

## Validate locally

```sh
npx --yes --package renovate -- renovate-config-validator renovate/config.js
npx --yes --package renovate -- renovate-config-validator renovate/default.json examples/renovate.json
```
