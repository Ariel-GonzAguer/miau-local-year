export interface CommitRecord {
  repo: string;
  hash: string;
  author: string;
  timestamp: number;
  subject: string;
  additions: number;
  deletions: number;
  files: string[];
  fileAdds: Array<[string, number]>;
}

export interface CountItem {
  name: string;
  count: number;
}

export interface LineItem {
  name: string;
  lines: number;
}

export interface CommitBrief {
  repo: string;
  hash: string;
  author: string;
  date: string;
  subject: string;
}

export interface BusiestDay {
  date: string;
  commits: number;
}

export interface BusiestHour {
  hour: number;
  commits: number;
}

export interface RepoSummary {
  name: string;
  path: string;
  commits: number;
  additions: number;
  deletions: number;
  authors: CountItem[];
  files: CountItem[];
  languages: LineItem[];
  commit_types: CountItem[];
  first: CommitBrief;
  last: CommitBrief;
  busiest_day: BusiestDay;
  busiest_hour: BusiestHour;
}

export interface Award {
  title: string;
  value: string;
  detail: string;
}

export interface LongestStreak {
  start: string | null;
  end: string | null;
  days: number;
}

export interface WrappedReport {
  year: number;
  generated_at: string;
  totals: {
    repos: number;
    commits: number;
    additions: number;
    deletions: number;
    authors: number;
    active_days: number;
  };
  repos: RepoSummary[];
  top_files: CountItem[];
  languages: LineItem[];
  commit_types: CountItem[];
  authors: CountItem[];
  busiest_day: BusiestDay;
  busiest_hour: BusiestHour;
  longest_streak: LongestStreak;
  awards: Award[];
}

export interface InternalSummary {
  commits: number;
  additions: number;
  deletions: number;
  authors: CountItem[];
  files: CountItem[];
  languages: LineItem[];
  commit_types: CountItem[];
  first: CommitBrief;
  last: CommitBrief;
  busiest_day: BusiestDay;
  busiest_hour: BusiestHour;
}
