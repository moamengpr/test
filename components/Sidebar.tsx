'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const menuItems = [
  { href: '/dashboard', label: 'لوحة التحكم', icon: '📊' },
  { href: '/apartments', label: 'الشقق', icon: '🏢' },
  { href: '/payments', label: 'المدفوعات', icon: '💰' },
  { href: '/expenses', label: 'المصروفات', icon: '📝' },
  { href: '/reports', label: 'التقارير', icon: '📄' },
  { href: '/reports/guard-statement', label: 'كشف الحارس', icon: '📋' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-gray-50 border-r border-gray-200 min-h-screen">
      <nav className="p-4 space-y-2">
        {menuItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              pathname === item.href
                ? 'bg-blue-600 text-white'
                : 'text-gray-700 hover:bg-gray-200'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
