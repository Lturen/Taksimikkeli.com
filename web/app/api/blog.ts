import { apiFetch, multipart, query } from "./client";
import type { BlogPost, Language, Page } from "./types";

/** Blogin hallinta (006). */

export interface BlogPostInput {
  title: string;
  content: string;
  language: Language;
  showAuthorName: boolean;
  imageAlt?: string;
  removeImage?: boolean;
}

export const listBlogPosts = (page: string | null) =>
  apiFetch<Page<BlogPost>>(`/api/blog-posts${query({ page })}`);

export const createBlogPost = (input: BlogPostInput, image: File | null) =>
  apiFetch<BlogPost>("/api/blog-posts", { method: "POST", body: multipart(input, image) });

export const updateBlogPost = (id: string, input: BlogPostInput, image: File | null) =>
  apiFetch<BlogPost>(`/api/blog-posts/${id}`, { method: "PUT", body: multipart(input, image) });

export const deleteBlogPost = (id: string) =>
  apiFetch<void>(`/api/blog-posts/${id}`, { method: "DELETE" });
