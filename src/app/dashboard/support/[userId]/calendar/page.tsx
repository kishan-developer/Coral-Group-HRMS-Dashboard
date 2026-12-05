'use client';

import { useParams } from 'next/navigation';
import TaskManagerWorkspace from '@/components/tasks/TaskManagerWorkspace';

export default function SupportCalendarPage() {
  const params = useParams();
  const userId = String(params?.userId ?? '');

  return <TaskManagerWorkspace role="support" userId={userId} initialView="calendar" />;
}
