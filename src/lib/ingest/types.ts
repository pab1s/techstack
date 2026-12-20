export type SnapshotPost = {
  publicationSlug: string;
  title: string;
  excerpt: string;
  author: string | null;
  sourceUrl: string;
  canonicalUrl: string;
  imageUrl: string | null;
  publishedAt: string;
  readingMinutes: number | null;
  wordCount: number | null;
  hnPoints: number;
  hnComments: number;
  hnStoryId: string | null;
  hnStoryUrl: string | null;
  hnSubmittedAt: string | null;
  score: number;
  topics: string[];
};

export type SnapshotFile = {
  generatedAt: string;
  posts: SnapshotPost[];
};

export type CandidatePost = SnapshotPost & {
  categories: string[];
  origin: "feed" | "adapter" | "historical";
};
