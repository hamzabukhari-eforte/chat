/**
 * Facebook / Instagram page posts inbox.
 *
 * Facebook:
 * POST `/SES/SocialMedia/facebook/getQueueNAssignedPosts`
 * POST `/SES/SocialMedia/facebook/loadCommentsByPostId` with `{ postIndex }`
 * POST `/SES/SocialMedia/facebook/loadRepliesByCommentId` with `{ commentIndex }`
 *
 * Instagram:
 * POST `/SES/SocialMedia/instagram/getQueueNAssignedPosts`
 * POST `/SES/SocialMedia/instagram/loadCommentsByPostId` with `{ postIndex }`
 * POST `/SES/SocialMedia/instagram/loadRepliesByCommentId` with `{ commentIndex }`
 *
 * Auth uses session cookies (`credentials: "include"`).
 */

import {
  getSesApiOrigin,
  SES_API_FETCH_CREDENTIALS,
} from "@/lib/agent/sesApiOrigin";
import { getSesMediaOrigin } from "@/lib/chat/sesMedia";
import { parseSesDateTimeToDate } from "@/lib/chat/sesMessageTime";
import type {
  FacebookComment,
  FacebookCommentAgentReply,
  FacebookPost,
  FacebookThreadReply,
} from "@/lib/facebook/types";

export type SocialPostsChannel = "facebook" | "instagram";

const DEFAULT_FACEBOOK_QUEUE_POSTS_PATH =
  "/SES/SocialMedia/facebook/getQueueNAssignedPosts";
const DEFAULT_FACEBOOK_LOAD_COMMENTS_PATH =
  "/SES/SocialMedia/facebook/loadCommentsByPostId";
const DEFAULT_FACEBOOK_LOAD_REPLIES_PATH =
  "/SES/SocialMedia/facebook/loadRepliesByCommentId";
const DEFAULT_INSTAGRAM_QUEUE_POSTS_PATH =
  "/SES/SocialMedia/instagram/getQueueNAssignedPosts";
const DEFAULT_INSTAGRAM_LOAD_COMMENTS_PATH =
  "/SES/SocialMedia/instagram/loadCommentsByPostId";
const DEFAULT_INSTAGRAM_LOAD_REPLIES_PATH =
  "/SES/SocialMedia/instagram/loadRepliesByCommentId";

function readEnv(key: string): string | undefined {
  if (typeof process === "undefined") return undefined;
  const value = process.env[key]?.trim();
  return value || undefined;
}

function resolveUrl(envKey: string, defaultPath: string): string {
  const fromEnv = readEnv(envKey);
  return (fromEnv ?? `${getSesApiOrigin()}${defaultPath}`).replace(/\/$/, "");
}

export function getFacebookQueuePostsUrl(): string {
  return resolveUrl(
    "NEXT_PUBLIC_FACEBOOK_QUEUE_POSTS_URL",
    DEFAULT_FACEBOOK_QUEUE_POSTS_PATH,
  );
}

export function getInstagramQueuePostsUrl(): string {
  return resolveUrl(
    "NEXT_PUBLIC_INSTAGRAM_QUEUE_POSTS_URL",
    DEFAULT_INSTAGRAM_QUEUE_POSTS_PATH,
  );
}

export function getQueuePostsUrl(channel: SocialPostsChannel): string {
  return channel === "instagram"
    ? getInstagramQueuePostsUrl()
    : getFacebookQueuePostsUrl();
}

export function getFacebookLoadCommentsUrl(): string {
  return resolveUrl(
    "NEXT_PUBLIC_FACEBOOK_LOAD_COMMENTS_URL",
    DEFAULT_FACEBOOK_LOAD_COMMENTS_PATH,
  );
}

export function getInstagramLoadCommentsUrl(): string {
  return resolveUrl(
    "NEXT_PUBLIC_INSTAGRAM_LOAD_COMMENTS_URL",
    DEFAULT_INSTAGRAM_LOAD_COMMENTS_PATH,
  );
}

export function getLoadCommentsUrl(channel: SocialPostsChannel): string {
  return channel === "instagram"
    ? getInstagramLoadCommentsUrl()
    : getFacebookLoadCommentsUrl();
}

export function getFacebookLoadRepliesUrl(): string {
  return resolveUrl(
    "NEXT_PUBLIC_FACEBOOK_LOAD_REPLIES_URL",
    DEFAULT_FACEBOOK_LOAD_REPLIES_PATH,
  );
}

export function getInstagramLoadRepliesUrl(): string {
  return resolveUrl(
    "NEXT_PUBLIC_INSTAGRAM_LOAD_REPLIES_URL",
    DEFAULT_INSTAGRAM_LOAD_REPLIES_PATH,
  );
}

export function getLoadRepliesUrl(channel: SocialPostsChannel): string {
  return channel === "instagram"
    ? getInstagramLoadRepliesUrl()
    : getFacebookLoadRepliesUrl();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function pickString(...candidates: unknown[]): string | undefined {
  for (const candidate of candidates) {
    if (candidate === undefined || candidate === null) continue;
    if (typeof candidate === "object") continue;
    const text = String(candidate).trim();
    if (!text || text === "-" || text.toLowerCase() === "null") continue;
    return text;
  }
  return undefined;
}

function pickCount(...candidates: unknown[]): number {
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate.length;
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return Math.max(0, Math.trunc(candidate));
    }
    if (typeof candidate === "string" && candidate.trim()) {
      const n = Number(candidate.trim());
      if (Number.isFinite(n)) return Math.max(0, Math.trunc(n));
    }
  }
  return 0;
}

function resolveMediaUrl(raw: string | undefined): string {
  const value = raw?.trim() ?? "";
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  const path = value.startsWith("/") ? value : `/${value}`;
  return `${getSesMediaOrigin()}${path}`;
}

function toIso(raw: string | undefined): string {
  if (!raw) return new Date().toISOString();
  return parseSesDateTimeToDate(raw)?.toISOString() ?? new Date().toISOString();
}

function collectRows(json: unknown, keys: string[]): Record<string, unknown>[] {
  const buckets: unknown[] = [json];
  if (isRecord(json)) {
    for (const key of ["data", "result", "payload", "response"]) {
      if (json[key] != null) buckets.push(json[key]);
    }
  }

  const rows: Record<string, unknown>[] = [];
  const seen = new Set<unknown>();
  const pushAll = (list: unknown[]) => {
    if (seen.has(list)) return;
    seen.add(list);
    for (const item of list) {
      if (isRecord(item)) rows.push(item);
    }
  };

  for (const bucket of buckets) {
    if (Array.isArray(bucket)) {
      pushAll(bucket);
      continue;
    }
    if (!isRecord(bucket)) continue;
    for (const key of keys) {
      const value = bucket[key];
      if (Array.isArray(value)) pushAll(value);
    }
  }
  return rows;
}

function postTypeLabel(raw: unknown): string {
  const type = pickString(raw)?.toLowerCase();
  if (type === "photo" || type === "image") return "Photo";
  if (type === "video") return "Video";
  if (type === "album") return "Album";
  return "";
}

function mapPost(row: Record<string, unknown>, index: number): FacebookPost | null {
  const postIndex =
    row.postIndex ?? row.PostIndex ?? row.post_index ?? row.index ?? row.id;
  // Prefer SES `postIndex` for id (used by comments APIs); keep postId as fallback.
  const id =
    pickString(postIndex, row.postId, row.post_id, row.id) ?? String(index);
  if (!id) return null;

  return {
    id,
    postIndex: typeof postIndex === "number" || typeof postIndex === "string"
      ? postIndex
      : id,
    imageUrl: resolveMediaUrl(
      pickString(
        row.imageURL,
        row.imageUrl,
        row.image,
        row.mediaUrl,
        row.media,
        row.picture,
        row.photo,
        row.postImage,
        row.fullPicture,
        row.attachment,
      ),
    ),
    caption:
      pickString(
        row.caption,
        row.message,
        row.postMessage,
        row.postText,
        row.text,
        row.description,
        row.content,
      ) ?? postTypeLabel(row.postType),
    likes: pickCount(row.likesCount, row.likes, row.likeCount, row.reactions),
    comments: pickCount(
      row.commentCounts,
      row.commentsCount,
      row.commentCount,
      row.comments,
      row.totalComments,
    ),
    shares: pickCount(row.sharesCount, row.shares, row.shareCount),
    createdAt: toIso(
      pickString(
        row.postCreatedat,
        row.postCreatedAt,
        row.createdAt,
        row.postTime,
        row.messageTime,
        row.createdTime,
        row.created_time,
        row.time,
        row.date,
      ),
    ),
  };
}

function mapAgent(
  raw: unknown,
  nameFallback?: unknown,
): FacebookCommentAgentReply | null {
  if (typeof raw === "string") {
    const name = raw.trim();
    if (!name) return null;
    return { agentId: name, agentName: name };
  }
  if (!isRecord(raw)) {
    const name = pickString(nameFallback);
    if (!name) return null;
    return { agentId: name, agentName: name };
  }
  const agentName = pickString(
    raw.agentName,
    raw.userName,
    raw.name,
    nameFallback,
  );
  const agentId = pickString(raw.agentId, raw.userId, raw.id, agentName);
  if (!agentId && !agentName) return null;
  return {
    agentId: agentId ?? agentName!,
    agentName: agentName ?? agentId!,
  };
}

function replyAuthorName(row: Record<string, unknown>): string {
  const named = pickString(
    row.replierName,
    row.commenterName,
    row.authorName,
    row.userName,
    row.name,
    row.fromName,
  );
  if (named) return named;
  const from = pickString(row.replyFrom, row.commentFrom)?.toLowerCase();
  if (from === "admin") return "Admin";
  if (from === "user") return "Customer";
  return pickString(row.replyFrom, row.commentFrom) ?? "Customer";
}

function mapThreadReply(
  row: Record<string, unknown>,
  index: number,
): FacebookThreadReply | null {
  // SES `loadRepliesByCommentId` rows under `PostComments`:
  // `{ replyId, replyIndex, reply, replyFrom, replierName, likesCount, replyCreatedat }`
  const id =
    pickString(
      row.replyId,
      row.commentId,
      row.replyIndex,
      row.commentIndex,
      row.msgIndex,
      row.id,
    ) ?? `reply-${index}`;
  const from = pickString(row.replyFrom, row.commentFrom)?.toLowerCase();
  const authorName = replyAuthorName(row);
  const isFromAgent =
    row.isFromAgent === true ||
    row.fromAgent === true ||
    row.isAgent === true ||
    from === "admin" ||
    (typeof row.senderRole === "string" &&
      row.senderRole.toLowerCase() === "agent");

  return {
    id,
    inReplyToId: pickString(row.inReplyToId, row.parentId, row.replyToId) ?? null,
    inReplyToAuthorName: pickString(row.inReplyToAuthorName, row.replyToName),
    inReplyToText: pickString(row.inReplyToText, row.replyToText),
    authorName,
    authorAvatarUrl: resolveMediaUrl(
      pickString(row.authorAvatarUrl, row.profilePic, row.avatar, row.picture),
    ) || null,
    isFromAgent,
    agentId: isFromAgent
      ? pickString(row.agentId, row.userId, authorName)
      : undefined,
    text:
      pickString(
        row.reply,
        row.text,
        row.message,
        row.comment,
        row.body,
        row.content,
      ) ?? "",
    likes: pickCount(row.likesCount, row.likes, row.likeCount),
    createdAt: toIso(
      pickString(
        row.replyCreatedat,
        row.replyCreatedAt,
        row.commentCreatedat,
        row.commentCreatedAt,
        row.createdAt,
        row.commentTime,
        row.messageTime,
        row.time,
      ),
    ),
  };
}

function isClosedFlag(row: Record<string, unknown>): boolean {
  if (row.isClosed === true || row.closed === true) return true;
  const status = pickString(row.status, row.commentStatus)?.toLowerCase();
  return status === "closed" || status === "resolved";
}

function commentAuthorName(row: Record<string, unknown>): string {
  const named = pickString(
    row.commenterName,
    row.authorName,
    row.userName,
    row.name,
    row.fromName,
  );
  if (named) return named;
  const from = pickString(row.commentFrom)?.toLowerCase();
  if (from === "admin") return "Admin";
  if (from === "user") return "Customer";
  return pickString(row.commentFrom) ?? "Customer";
}

function mapComment(
  row: Record<string, unknown>,
  postId: string,
  index: number,
): FacebookComment | null {
  const rawCommentIndex =
    row.commentIndex ?? row.CommentIndex ?? row.comment_index ?? row.index;
  // Prefer SES `commentId` for UI identity; keep `commentIndex` for replies API.
  const id =
    pickString(row.commentId, row.comment_id, row.id, rawCommentIndex, row.msgIndex) ??
    `comment-${index}`;
  const replyRows = collectRows(row, [
    "thread",
    "replies",
    "replyList",
  ]);
  const thread = replyRows
    .map((reply, replyIndex) => mapThreadReply(reply, replyIndex))
    .filter((reply): reply is FacebookThreadReply => reply !== null);

  const repliedBy = mapAgent(
    row.repliedBy ?? row.assignedAgent ?? row.agent,
    row.agentName ?? row.assignedTo,
  );

  // SES `loadCommentsByPostId` rows: `{ likesCount, commentsCount, message, ... }`
  const likes = pickOptionalCount(row.likesCount, row.likes, row.likeCount) ?? 0;
  const repliesCount =
    pickOptionalCount(
      row.commentsCount,
      row.commentCounts,
      row.commentCount,
      row.repliesCount,
      row.replyCount,
    ) ?? thread.length;

  const commentIndex =
    typeof rawCommentIndex === "number" || typeof rawCommentIndex === "string"
      ? rawCommentIndex
      : undefined;

  return {
    id,
    commentIndex: commentIndex ?? id,
    postId,
    authorName: commentAuthorName(row),
    authorAvatarUrl:
      resolveMediaUrl(
        pickString(row.authorAvatarUrl, row.profilePic, row.avatar, row.picture),
      ) || null,
    text:
      pickString(row.text, row.message, row.comment, row.commentText, row.body) ??
      "",
    likes,
    repliesCount,
    createdAt: toIso(
      pickString(
        row.commentCreatedat,
        row.commentCreatedAt,
        row.createdAt,
        row.commentTime,
        row.messageTime,
        row.createdTime,
        row.time,
      ),
    ),
    repliedBy: isClosedFlag(row) ? null : repliedBy,
    isClosed: isClosedFlag(row),
    lastRepliedBy: mapAgent(row.lastRepliedBy, row.lastAssignedAgent) ?? repliedBy,
    thread,
  };
}

function sesIndexPayload(value: string | number): string | number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  const text = String(value).trim();
  if (/^\d+$/.test(text)) return Number(text);
  return text;
}

function pickOptionalCount(...candidates: unknown[]): number | undefined {
  for (const candidate of candidates) {
    if (candidate === undefined || candidate === null) continue;
    if (Array.isArray(candidate)) return candidate.length;
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return Math.max(0, Math.trunc(candidate));
    }
    if (typeof candidate === "string" && candidate.trim()) {
      const n = Number(candidate.trim());
      if (Number.isFinite(n)) return Math.max(0, Math.trunc(n));
    }
  }
  return undefined;
}

async function postSes(url: string, body?: unknown): Promise<unknown> {
  const res = await fetch(url, {
    method: "POST",
    credentials: SES_API_FETCH_CREDENTIALS,
    ...(body !== undefined
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!res.ok) {
    throw new Error(`Social posts request failed: ${res.status}`);
  }
  const text = await res.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("Social posts response was not JSON");
  }
}

function mapQueuePosts(json: unknown): FacebookPost[] {
  // Instagram/Facebook: `{ queuePosts: [...], moduleIndex }` (and optional assignedPosts).
  const rows = collectRows(json, [
    "queuePosts",
    "assignedPosts",
    "posts",
    "postList",
  ]);
  const posts: FacebookPost[] = [];
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    const post = mapPost(row, index);
    if (!post || seen.has(post.id)) return;
    seen.add(post.id);
    posts.push(post);
  });
  return posts;
}

export async function fetchQueuePosts(
  channel: SocialPostsChannel = "facebook",
): Promise<FacebookPost[]> {
  const json = await postSes(getQueuePostsUrl(channel));
  return mapQueuePosts(json);
}

export async function fetchFacebookQueuePosts(): Promise<FacebookPost[]> {
  return fetchQueuePosts("facebook");
}

export async function fetchInstagramQueuePosts(): Promise<FacebookPost[]> {
  return fetchQueuePosts("instagram");
}

export type FacebookCommentsByPostResult = {
  comments: FacebookComment[];
  /** Post-level totals from `loadCommentsByPostId` when present. */
  likesCount?: number;
  commentsCount?: number;
};

function readPostCountsFromCommentsResponse(json: unknown): {
  likesCount?: number;
  commentsCount?: number;
} {
  const roots: Record<string, unknown>[] = [];
  if (isRecord(json)) {
    roots.push(json);
    for (const key of ["data", "result", "payload", "response"]) {
      const nested = json[key];
      if (isRecord(nested)) roots.push(nested);
    }
  }

  let likesCount: number | undefined;
  let commentsCount: number | undefined;
  for (const root of roots) {
    likesCount ??= pickOptionalCount(
      root.likesCount,
      root.likes,
      root.likeCount,
    );
    commentsCount ??= pickOptionalCount(
      root.commentsCount,
      root.commentCounts,
      root.commentCount,
    );
    if (likesCount !== undefined && commentsCount !== undefined) break;
  }
  return { likesCount, commentsCount };
}

function collectCommentRows(json: unknown): Record<string, unknown>[] {
  // Bare array: `[{ commentIndex, likesCount, commentsCount, message, ... }]`
  if (Array.isArray(json)) {
    return json.filter(isRecord);
  }
  return collectRows(json, [
    "PostComments",
    "postComments",
    "comments",
    "commentList",
    "queueComments",
    "assignedComments",
  ]);
}

export async function fetchCommentsByPostIndex(
  postIndex: string | number,
  channel: SocialPostsChannel = "facebook",
): Promise<FacebookCommentsByPostResult> {
  const payloadIndex = sesIndexPayload(postIndex);
  const json = await postSes(getLoadCommentsUrl(channel), {
    postIndex: payloadIndex,
  });
  const postId = String(payloadIndex);
  const rows = collectCommentRows(json);
  const comments = rows
    .map((row, index) => mapComment(row, postId, index))
    .filter((comment): comment is FacebookComment => comment !== null);

  // Post-level totals only when present on a wrapped payload (not per-comment fields).
  const fromRoot = readPostCountsFromCommentsResponse(json);
  return {
    comments,
    likesCount: fromRoot.likesCount,
    commentsCount: fromRoot.commentsCount ?? comments.length,
  };
}

export async function fetchFacebookCommentsByPostIndex(
  postIndex: string | number,
): Promise<FacebookCommentsByPostResult> {
  return fetchCommentsByPostIndex(postIndex, "facebook");
}

export async function fetchInstagramCommentsByPostIndex(
  postIndex: string | number,
): Promise<FacebookCommentsByPostResult> {
  return fetchCommentsByPostIndex(postIndex, "instagram");
}

function collectReplyRows(json: unknown): Record<string, unknown>[] {
  // SES wraps replies as `{ PostComments: [{ replyId, reply, replyFrom, ... }] }`
  if (Array.isArray(json)) {
    return json.filter(isRecord);
  }
  return collectRows(json, [
    "PostComments",
    "postComments",
    "PostReplies",
    "postReplies",
    "CommentReplies",
    "commentReplies",
    "replies",
    "replyList",
    "thread",
    "comments",
  ]);
}

export async function fetchRepliesByCommentIndex(
  commentIndex: string | number,
  channel: SocialPostsChannel = "facebook",
): Promise<FacebookThreadReply[]> {
  const payloadIndex = sesIndexPayload(commentIndex);
  const json = await postSes(getLoadRepliesUrl(channel), {
    commentIndex: payloadIndex,
  });
  return collectReplyRows(json)
    .map((row, index) => mapThreadReply(row, index))
    .filter((reply): reply is FacebookThreadReply => reply !== null);
}

export async function fetchFacebookRepliesByCommentIndex(
  commentIndex: string | number,
): Promise<FacebookThreadReply[]> {
  return fetchRepliesByCommentIndex(commentIndex, "facebook");
}

export async function fetchInstagramRepliesByCommentIndex(
  commentIndex: string | number,
): Promise<FacebookThreadReply[]> {
  return fetchRepliesByCommentIndex(commentIndex, "instagram");
}
