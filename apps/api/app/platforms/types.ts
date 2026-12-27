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
  /** How many there are. */
  comments: number
}

export type ChangedIssue = Pick<Issue, 'number' | 'comments'>

export type CommentRef = { issue: number; id: string }

export type Comment = CommentRef & {
  url: string
  /** The name of an account, or null once it is deleted. */
  author: string | null
  text: string
  createdAt: Date
  editedAt: Date | null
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
  /** The ones written or edited after `since`. `changed` are the issues that changed after it. */
  comments(
    repository: RepositoryRef,
    since: Date | null,
    changed: ChangedIssue[],
  ): AsyncGenerator<Comment[]>
  /** All those of an issue. */
  issueComments(repository: RepositoryRef, issue: number): Promise<Comment[]>
  createComment(repository: RepositoryRef, issue: number, text: string): Promise<Comment>
  /** Null when it is no longer there. */
  updateComment(
    repository: RepositoryRef,
    comment: CommentRef,
    text: string,
  ): Promise<Comment | null>
  /** Does nothing when it is no longer there. */
  deleteComment(repository: RepositoryRef, comment: CommentRef): Promise<void>
}
