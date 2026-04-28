'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  
  // Exclude BORROWER
  const allowedRoles = ['ADMIN', 'SALES', 'SANCTION', 'DISBURSEMENT', 'COLLECTION'];

  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <div className="min-h-screen flex flex-col md:flex-row text-gray-900">
        {/* Sidebar / Topbar */}
        <div className="w-full md:w-64 bg-white md:border-r h-auto md:h-screen md:sticky top-0 flex flex-col shadow-sm shrink-0 z-20 border-b md:border-b-0">
          <div className="p-4 border-b flex justify-between items-center md:items-start md:flex-col">
            <div>
              <h1 className="text-xl font-bold text-gray-800">Staff Portal</h1>
              <p className="text-sm text-gray-500 uppercase font-semibold mt-1 md:mt-1">{user?.role}</p>
            </div>
            <button onClick={logout} className="md:hidden bg-gray-100 text-gray-700 px-5 py-2 rounded-full font-medium text-sm transition-all active:scale-95">Logout</button>
          </div>
          <nav className="p-4 md:flex-1 overflow-x-auto">
            <ul className="flex flex-row md:flex-col gap-2">
              <li>
                <div className="block px-4 py-2.5 bg-blue-50 text-blue-700 rounded-xl font-semibold whitespace-nowrap text-sm text-center md:text-left">Applications</div>
              </li>
            </ul>
          </nav>
          <div className="hidden md:block p-4 border-t mt-auto">
            <button onClick={logout} className="w-full bg-gray-100 text-gray-700 p-2.5 rounded-full transition-all duration-200 hover:bg-gray-200 hover:shadow-md hover:-translate-y-0.5 active:scale-95 font-medium">Logout</button>
          </div>
        </div>
        
        {/* Main Content */}
        <div className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 overflow-y-auto">
          {children}
        </div>
      </div>
    </ProtectedRoute>
  );
}
