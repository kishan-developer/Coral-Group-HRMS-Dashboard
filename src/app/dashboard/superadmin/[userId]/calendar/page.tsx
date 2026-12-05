'use client';

import { useParams } from 'next/navigation';
import TaskManagerWorkspace from '@/components/tasks/TaskManagerWorkspace';

export default function SuperadminCalendarPage() {
  const params = useParams();
  const userId = String(params?.userId ?? '');

  return <TaskManagerWorkspace role="superadmin" userId={userId} initialView="calendar" />;
}
