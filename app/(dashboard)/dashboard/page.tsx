'use client';

import { useState, useEffect } from 'react';

interface Stats {
  totalApartments: number;
  totalPayments: number;
  totalExpenses: number;
  totalDebt: number;
  netBalance: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    totalApartments: 0,
    totalPayments: 0,
    totalExpenses: 0,
    totalDebt: 0,
    netBalance: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [monthlySummary, setMonthlySummary] = useState<any | null>(null);
  const [monthlyLoading, setMonthlyLoading] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchMonthlySummary = async () => {
    setMonthlyLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/reports/monthly?year=${selectedYear}&month=${selectedMonth}`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      setMonthlySummary(data);
    } catch (err) {
      console.error('Error fetching monthly summary:', err);
    } finally {
      setMonthlyLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [apartmentsRes, paymentsRes, expensesRes] = await Promise.all([
        fetch('/api/apartments', { headers }),
        fetch('/api/payments', { headers }),
        fetch('/api/expenses', { headers })
      ]);

      const apartments = await apartmentsRes.json();
      const payments = await paymentsRes.json();
      const expenses = await expensesRes.json();

      const totalDebt = apartments.reduce((sum: number, apt: any) => sum + apt.total_debt, 0);
      const totalPayments = payments.reduce((sum: number, p: any) => sum + p.amount, 0);
      const totalExpenses = expenses.reduce((sum: number, e: any) => sum + e.amount, 0);

      setStats({
        totalApartments: apartments.length,
        totalPayments,
        totalExpenses,
        totalDebt,
        netBalance: totalPayments - totalExpenses
      });
      setLoading(false);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">جاري التحميل...</div>;
  }

  const statCards = [
    { label: 'عدد الشقق', value: stats.totalApartments, color: 'bg-blue-500' },
    { label: 'إجمالي المدفوعات', value: `${stats.totalPayments.toFixed(2)} جنيه`, color: 'bg-green-500' },
    { label: 'إجمالي المصروفات', value: `${stats.totalExpenses.toFixed(2)} جنيه`, color: 'bg-red-500' },
    { label: 'إجمالي المديونية', value: `${stats.totalDebt.toFixed(2)} جنيه`, color: 'bg-orange-500' },
    { label: 'الرصيد الصافي', value: `${stats.netBalance.toFixed(2)} جنيه`, color: stats.netBalance >= 0 ? 'bg-teal-500' : 'bg-red-600' },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-800 mb-8">لوحة التحكم</h1>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-gray-200">
        <div className="flex items-end gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">السنة</label>
            <input type="number" value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value || String(new Date().getFullYear())))} className="px-3 py-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الشهر</label>
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))} className="px-3 py-2 border rounded">
              {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <button onClick={fetchMonthlySummary} disabled={monthlyLoading} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">{monthlyLoading ? 'جاري التحميل...' : 'عرض الشهر'}</button>

          {monthlySummary && (
            <div className="ml-auto text-right">
              <div className="text-sm text-gray-600">إجمالي المدفوعات للشهر</div>
              <div className="text-lg font-bold text-green-600">{monthlySummary.totalPayments.toFixed(2)} جنيه</div>
              <div className="text-sm text-gray-600">إجمالي المصروفات للشهر</div>
              <div className="text-lg font-bold text-red-600">{monthlySummary.totalExpenses.toFixed(2)} جنيه</div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((card, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className={`w-12 h-12 ${card.color} rounded-lg flex items-center justify-center mb-4`}>
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h3 className="text-gray-600 text-sm font-medium mb-2">{card.label}</h3>
            <p className="text-2xl font-bold text-gray-800">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-white rounded-xl shadow-sm p-6 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 mb-4">نظرة عامة</h2>
        <p className="text-gray-600 leading-relaxed">
          مرحباً بك في نظام إدارة عمارة 62. يمكنك من خلال هذا النظام إدارة جميع جوانب العمارة السكنية بكل سهولة:
        </p>
        <ul className="mt-4 space-y-2 text-gray-700">
          <li className="flex items-center gap-2">
            <span className="text-blue-600">✓</span>
            إدارة الشقق وبيانات الملاك
          </li>
          <li className="flex items-center gap-2">
            <span className="text-blue-600">✓</span>
            تتبع المدفوعات الشهرية
          </li>
          <li className="flex items-center gap-2">
            <span className="text-blue-600">✓</span>
            إدارة المصروفات العامة
          </li>
          <li className="flex items-center gap-2">
            <span className="text-blue-600">✓</span>
            إنشاء تقارير شهرية مفصلة
          </li>
        </ul>
      </div>
    </div>
  );
}

