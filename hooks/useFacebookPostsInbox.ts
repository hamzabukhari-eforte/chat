"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchCommentsByPostIndex,
  fetchFacebookRepliesByCommentIndex,
  fetchQueuePosts,
  type SocialPostsChannel,
} from "@/lib/facebook/facebookPostsApi";
import type {
  FacebookComment,
  FacebookPost,
  FacebookThreadReply,
} from "@/lib/facebook/types";

/**
 * Loads social page posts from `getQueueNAssignedPosts` and comments from
 * `loadCommentsByPostId`. Facebook also loads replies via
 * `loadRepliesByCommentId`.
 */
export function useFacebookPostsInbox(
  enabled: boolean,
  channel: SocialPostsChannel = "facebook",
) {
  const [posts, setPosts] = useState<FacebookPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(enabled);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [commentsLoadingPostId, setCommentsLoadingPostId] = useState<
    string | null
  >(null);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [repliesLoadingCommentId, setRepliesLoadingCommentId] = useState<
    string | null
  >(null);
  const [repliesError, setRepliesError] = useState<string | null>(null);
  const commentsRequest = useRef(0);
  const repliesRequest = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setPosts([]);
      setPostsLoading(false);
      setPostsError(null);
      setCommentsLoadingPostId(null);
      setCommentsError(null);
      setRepliesLoadingCommentId(null);
      setRepliesError(null);
      return;
    }

    let cancelled = false;
    setPostsLoading(true);
    setPostsError(null);
    fetchQueuePosts(channel)
      .then((list) => {
        if (!cancelled) setPosts(list);
      })
      .catch(() => {
        if (!cancelled) {
          setPosts([]);
          setPostsError("Couldn't load posts.");
        }
      })
      .finally(() => {
        if (!cancelled) setPostsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, channel]);

  const loadComments = useCallback(
    async (
      post: FacebookPost,
    ): Promise<
      | {
          ok: true;
          comments: FacebookComment[];
          likesCount?: number;
          commentsCount?: number;
          stale: boolean;
        }
      | { ok: false; stale: boolean }
    > => {
      const token = ++commentsRequest.current;
      setCommentsLoadingPostId(post.id);
      setCommentsError(null);
      try {
        const result = await fetchCommentsByPostIndex(
          post.postIndex ?? post.id,
          channel,
        );
        const stale = commentsRequest.current !== token;
        if (!stale) {
          setCommentsLoadingPostId(null);
          if (
            result.likesCount !== undefined ||
            result.commentsCount !== undefined
          ) {
            setPosts((prev) =>
              prev.map((item) =>
                item.id === post.id
                  ? {
                      ...item,
                      likes: result.likesCount ?? item.likes,
                      comments: result.commentsCount ?? item.comments,
                    }
                  : item,
              ),
            );
          }
        }
        return {
          ok: true,
          comments: result.comments,
          likesCount: result.likesCount,
          commentsCount: result.commentsCount,
          stale,
        };
      } catch {
        const stale = commentsRequest.current !== token;
        if (!stale) {
          setCommentsLoadingPostId(null);
          setCommentsError("Couldn't load comments.");
        }
        return { ok: false, stale };
      }
    },
    [channel],
  );

  const loadReplies = useCallback(
    async (
      comment: FacebookComment,
    ): Promise<
      | { ok: true; replies: FacebookThreadReply[]; stale: boolean }
      | { ok: false; stale: boolean }
    > => {
      if (channel !== "facebook") {
        return { ok: false, stale: false };
      }
      const token = ++repliesRequest.current;
      setRepliesLoadingCommentId(comment.id);
      setRepliesError(null);
      try {
        const replies = await fetchFacebookRepliesByCommentIndex(
          comment.commentIndex ?? comment.id,
        );
        const stale = repliesRequest.current !== token;
        if (!stale) setRepliesLoadingCommentId(null);
        return { ok: true, replies, stale };
      } catch {
        const stale = repliesRequest.current !== token;
        if (!stale) {
          setRepliesLoadingCommentId(null);
          setRepliesError("Couldn't load replies.");
        }
        return { ok: false, stale };
      }
    },
    [channel],
  );

  return {
    posts,
    postsLoading,
    postsError,
    commentsLoadingPostId,
    commentsError,
    repliesLoadingCommentId,
    repliesError,
    loadComments,
    loadReplies,
  };
}
