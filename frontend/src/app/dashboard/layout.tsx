'use client';

import ProtectedRoute from '@/components/ProtectedRoute';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={['BORROWER']}>
      <div className="min-h-screen text-gray-900 pb-12">
        {children}
      </div>
    </ProtectedRoute>
  );
}
