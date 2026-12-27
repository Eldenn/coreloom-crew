export type Repository = {
  id: string
  /** With its owner, such as `Eldenn/coreloom-crew`. */
  name: string
  url: string
  description: string | null
  private: boolean
}

export type Issue = {
  number: number
  url: string
  title: string
  description: string | null
  open: boolean
  /** Closed because nobody will do it. */
  dropped: boolean
}

export type IssueChanges = Partial<Pick<Issue, 'title' | 'description' | 'open' | 'dropped'>>

/** What Crew asks of a place where issues live. Each call throws a `Refusal` when it fails. */
export interface PlatformClient {
  /** The name of the account the token belongs to. */
  login(): Promise<string>
  repositories(): Promise<Repository[]>
  /** Also gives the time over there: this machine may be late. */
  repository(name: string): Promise<{ repository: Repository; readAt: Date }>
  /** From the first one created, by pages. With `since`, only the ones that changed after. */
  issues(repository: string, since: Date | null): AsyncGenerator<Issue[]>
  createIssue(repository: string, issue: Pick<Issue, 'title' | 'description'>): Promise<Issue>
  updateIssue(repository: string, number: number, changes: IssueChanges): Promise<Issue>
}
