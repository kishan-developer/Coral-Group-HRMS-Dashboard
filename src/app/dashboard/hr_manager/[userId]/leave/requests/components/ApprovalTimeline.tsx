'use client';

interface TimelineEvent {
  id: string;
  title: string;
  status: 'completed' | 'pending';
  date: string;
  actor: string;
}

export default function ApprovalTimeline({ events = [] }: { events?: TimelineEvent[] }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-zinc-700 dark:text-zinc-300">Approval Timeline</p>
      {events.length === 0 ? (
        <p className="text-xs text-zinc-400">No timeline events recorded.</p>
      ) : (
        <div className="space-y-2">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="p-3 rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex items-center justify-between text-xs"
            >
              <div>
                <p className="text-zinc-900 dark:text-zinc-100">{ev.title}</p>
                <p className="text-[11px] text-zinc-500">{ev.actor}</p>
              </div>
              <span className="text-[11px] text-zinc-400">{ev.date}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
