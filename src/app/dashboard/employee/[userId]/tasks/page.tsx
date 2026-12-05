'use client';

import { useParams } from 'next/navigation';
import TaskManagerWorkspace from '@/components/tasks/TaskManagerWorkspace';

export default function EmployeeTasksPage() {
  const params = useParams();
  const userId = String(params?.userId ?? '');

  return <TaskManagerWorkspace role="employee" userId={userId} initialView="kanban" />;
}
