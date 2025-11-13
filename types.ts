export enum Tone {
  Professional = 'Professional',
  Witty = 'Witty',
  Urgent = 'Urgent',
}

export enum Platform {
  LinkedIn = 'LinkedIn',
  Twitter = 'Twitter/X',
  Instagram = 'Instagram',
}

export enum OutputType {
  SocialPosts = 'Social Posts',
  Script = 'Script',
}

export interface Post {
  text: string;
  imagePrompt: string;
}

export interface GeneratedPosts {
  linkedin: Post;
  twitter: Post;
  instagram: Post;
}

export interface Script {
  title: string;
  scriptContent: string;
  imagePrompt: string;
}

export interface GeneratedContent {
  platform: Platform;
  text: string;
  imageUrl: string;
}

export interface GeneratedScriptContent {
  title: string;
  scriptContent: string;
  imageUrl: string;
}

export type AspectRatio = '4:3' | '16:9' | '3:4';