export type User = {
  id: number;
  email: string;
  name: string;
  avatarColor: string;
};

export type Topic = {
  id: number;
  slug: string;
  name: string;
  description: string;
  accent: string;
  icon: string;
  postCount: number;
};

export type PostTopic = {
  slug: string;
  name: string;
  accent: string;
};

export type PublicationRef = {
  id: number;
  slug: string;
  name: string;
  logoText: string;
  accent: string;
  companyName: string;
  companySlug: string;
  faviconUrl: string | null;
  faviconFallbackUrl: string | null;
};

export type PublicationKind = "company" | "person" | "lab" | "journal";

export type Publication = PublicationRef & {
  kind: PublicationKind;
  tagline: string;
  description: string;
  homepageUrl: string;
  postCount: number;
  followerCount: number;
  latestPostAt: string | null;
  isFollowing: boolean;
  topTopics?: PostTopic[];
  faviconUrl: string | null;
  faviconFallbackUrl: string | null;
};

export type Company = {
  id: number;
  slug: string;
  name: string;
  websiteUrl: string;
  description: string;
  accent: string;
  publications: Publication[];
  postCount: number;
};

export type PostCardData = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  author: string | null;
  sourceUrl: string;
  canonicalUrl: string;
  imageUrl: string | null;
  publishedAt: string;
  readingMinutes: number | null;
  hnPoints: number;
  hnComments: number;
  hnStoryUrl: string | null;
  score: number;
  publication: PublicationRef;
  topics: PostTopic[];
  isFavorited: boolean;
  isFollowingPublication: boolean;
};

export type PostDetailData = PostCardData & {
  wordCount: number | null;
  hnStoryId: string | null;
  hnSubmittedAt: string | null;
  publicationDetails: Publication;
  related: PostCardData[];
};

export type FeedSort = "latest" | "popular" | "following" | "favorites" | "foryou";

export type PopularWindow = "today" | "week" | "month" | "year" | "all";

export type FeedFilters = {
  sort?: FeedSort;
  topic?: string;
  publication?: string;
  company?: string;
  window?: PopularWindow;
  q?: string;
  page?: number;
  limit?: number;
};

export type FeedResult = {
  posts: PostCardData[];
  total: number;
  page: number;
  hasMore: boolean;
};

export type FeedScope =
  | { kind: "all" }
  | { kind: "topic"; slug: string }
  | { kind: "publication"; slug: string }
  | { kind: "company"; slug: string };

export type PublicationDirectoryItem = Publication & {
  postCount: number;
  followerCount: number;
  isFollowing: boolean;
  topTopics: PostTopic[];
};

export type RisingPublication = PublicationRef & {
  topicPostCount: number;
  hnScore: number;
  isFollowing: boolean;
};

export type SiteStats = {
  publications: number;
  companies: number;
  posts: number;
  topics: number;
  discussedPosts: number;
};
