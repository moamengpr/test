'use client';

import { useState, useEffect } from 'react';

export default function CollectionsPage() {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchCollections();
  }, [selectedMonth, selectedYear]);

  const fetchCollections = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/collections', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setCollections(data.filter(c => c.month === selectedMonth && c.year === selectedYear));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching collections:', error);
      setLoading(false);
    }
  };

  const handlePayment = async (collection) => {
    const amount = prompt('أدخل المبلغ المدفوع:');
    if (!amount) return;

    try {
      const token = localStorage.getItem('token');
      await fetch('/api/collections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          apartment_id: collection.apartment_id,
          amount_paid: parseFloat(amount),
          month: selectedMonth,
          year: selectedYear,
          notes: `تم الدفع بتاريخ ${new Date().toLocaleDateString('ar-EG')}`
        })
      });

      await fetchCollections();
    } catch (error) {
      console.error('Error updating payment:', error);
      alert('حدث خطأ أثناء تحديث الدفع');
    }
  };

  if (loading) {
    return <div className="text-center py-12">جاري التحميل...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">التحصيل الشهري</h1>
        <div className="flex gap-4">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(2000, i).toLocaleDateString('ar-EG', { month: 'long' })}
              </option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            {[2024, 2025, 2026].map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">رقم الشقة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المالك</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المستحق</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المدفوع</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المتبقي</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {collections.map((collection) => (
                <tr key={collection.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {collection.apartment_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {collection.owner_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {collection.amount_due} جنيه
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                    {collection.amount_paid} جنيه
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                    {collection.amount_due - collection.amount_paid} جنيه
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium
                      ${collection.status === 'paid' ? 'bg-green-100 text-green-800' :
                        collection.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'}`}>
                      {collection.status === 'paid' ? 'تم الدفع' :
                        collection.status === 'partial' ? 'دفع جزئي' :
                        'لم يتم الدفع'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handlePayment(collection)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      تسجيل دفع
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}