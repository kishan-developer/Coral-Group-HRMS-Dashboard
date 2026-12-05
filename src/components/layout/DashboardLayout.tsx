import Breadcrumbs from './Breadcrumbs/Breadcrumbs';
import { type Role } from './Sidebar/sidebar.config';

export default function DashboardLayout({
  children,
  role,
}: {
  children: React.ReactNode;
  role: Role;
}) {
  return (
    <div className="min-h-screen bg-zinc-50 overflow-x-auto dark:bg-black font-sans antialiased">
      <main className="flex-1 p-4 sm:p-5 lg:p-6 space-y-4">
        <Breadcrumbs />
        {children}
      </main>
    </div>
  );
}
