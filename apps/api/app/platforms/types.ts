export type Repository = {
  id: string
  /** With its owner or its groups, such as `Eldenn/coreloom-crew`. */
  name: string
  url: string
  description: string | null
  private: boolean
}

/** GitHub finds a repository by its name, GitLab by its id. */
export type RepositoryRef = Pick<Repository, 'id' | 'name'>

export type Issue = {
  number: number
  url: string
  title: string
  description: string | null
  labels: string[]
  open: boolean
  /** Closed because nobody will do it. GitLab does not say. */
  dropped: boolean
}

export type IssueChanges = Partial<
  Pick<Issue, 'title' | 'description' | 'labels' | 'open' | 'dropped'>
>

/** What Crew asks of a place where issues live. Each call throws a `Refusal` when it fails. */
export interface PlatformClient {
  /** The name of the account the token belongs to. */
  login(): Promise<string>
  repositories(): Promise<Repository[]>
  /** Also gives the time over there: this machine may be late. */
  repository(ref: RepositoryRef): Promise<{ repository: Repository; readAt: Date }>
  /** From the first one created, by pages. With `since`, only the ones that changed after. */
  issues(repository: RepositoryRef, since: Date | null): AsyncGenerator<Issue[]>
  createIssue(
    repository: RepositoryRef,
    issue: Pick<Issue, 'title' | 'description' | 'labels'>,
  ): Promise<Issue>
  updateIssue(repository: RepositoryRef, number: number, changes: IssueChanges): Promise<Issue>
}
