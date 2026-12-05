'use client';

import { useParams } from 'next/navigation';
import TaskManagerWorkspace from '@/components/tasks/TaskManagerWorkspace';

export default function AccountsCalendarPage() {
  const params = useParams();
  const userId = String(params?.userId ?? '');

  return <TaskManagerWorkspace role="accounts" userId={userId} initialView="calendar" />;
}
