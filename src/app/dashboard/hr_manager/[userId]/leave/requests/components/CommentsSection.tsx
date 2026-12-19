'use client';

interface CommentItem {
  id: string;
  author: string;
  role: string;
  message: string;
  time: string;
}

export default function CommentsSection({ comments = [] }: { comments?: CommentItem[] }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-zinc-700 dark:text-zinc-300">Comments</p>
      {comments.length === 0 ? (
        <p className="text-xs text-zinc-400">No comments on this request yet.</p>
      ) : (
        <div className="space-y-2">
          {comments.map((c) => (
            <div
              key={c.id}
              className="p-3 rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-zinc-900 dark:text-zinc-100">
                  {c.author} <span className="text-zinc-400">({c.role})</span>
                </span>
                <span className="text-[11px] text-zinc-400">{c.time}</span>
              </div>
              <p className="text-zinc-600 dark:text-zinc-300">{c.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
