'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Navbar({ user, onLogout }: { user: any, onLogout: () => void }) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      onLogout();
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-blue-600">نظام إدارة عمارة 62</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-700">
              {user?.username} ({user?.role === 'admin' ? 'مدير' : 'مشاهد'})
            </span>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
            >
              تسجيل خروج
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
