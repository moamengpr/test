'use client';

import { useState, useEffect } from 'react';

const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [apartments, setApartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    apartment_id: '',
    // allow multiple selection by storing comma-separated ids or array
    apartment_ids: [] as string[],
    amount: 0,
    payment_date: new Date().toISOString().split('T')[0],
    payment_month: MONTHS[new Date().getMonth()],
    payment_year: new Date().getFullYear(),
    notes: ''
  });
  // selected month/year for listing
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectCount, setSelectCount] = useState<number>(0);
  const [bulkLoading, setBulkLoading] = useState(false);

  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) setUser(JSON.parse(userData));
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // refetch when selected month/year changes
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonthIndex, selectedYear]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      // request payments for selected month/year
      const monthName = MONTHS[selectedMonthIndex];
      const paymentsUrl = `/api/payments?year=${selectedYear}&month=${encodeURIComponent(monthName)}`;

      const [paymentsRes, apartmentsRes] = await Promise.all([
        fetch(paymentsUrl, { headers }),
        fetch('/api/apartments', { headers })
      ]);

      const paymentsData = await paymentsRes.json();
      const apartmentsData = await apartmentsRes.json();

      setPayments(paymentsData);
      setApartments(apartmentsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching data:', error);
      setLoading(false);
    }
  };

  const goPrevMonth = () => {
    setSelectedMonthIndex((m) => {
      if (m === 0) {
        setSelectedYear(y => y - 1);
        return 11;
      }
      return m - 1;
    });
  };

  const goNextMonth = () => {
    setSelectedMonthIndex((m) => {
      if (m === 11) {
        setSelectedYear(y => y + 1);
        return 0;
      }
      return m + 1;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    try {
      if (editingId) {
        // update single payment
        const url = `/api/payments/${editingId}`;
        const response = await fetch(url, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            ...formData,
            apartment_id: parseInt(String(formData.apartment_id))
          })
        });
        if (response.ok) {
          fetchData();
          resetForm();
        } else {
          const data = await response.json();
          alert(data.error || 'حدث خطأ');
        }
      } else {
        // create one or many payments
        // if apartment_ids contains items, create for each apartment
        const payloadBase: any = {
          amount: formData.amount,
          payment_date: formData.payment_date,
          payment_month: formData.payment_month,
          payment_year: formData.payment_year,
          notes: formData.notes || null
        };

        if (formData.apartment_ids && formData.apartment_ids.length > 0) {
          // send apartment_ids array
          const response = await fetch('/api/payments', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ ...payloadBase, apartment_ids: formData.apartment_ids.map(s => parseInt(s)) })
          });

          if (response.ok) {
            fetchData();
            resetForm();
          } else {
            const data = await response.json();
            alert(data.error || 'حدث خطأ');
          }
        } else {
          // fallback single apartment_id
          const response = await fetch('/api/payments', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ ...payloadBase, apartment_id: parseInt(String(formData.apartment_id)) })
          });

          if (response.ok) {
            fetchData();
            resetForm();
          } else {
            const data = await response.json();
            alert(data.error || 'حدث خطأ');
          }
        }
      }

    } catch (error) {
      console.error('Error saving payment:', error);
      alert('حدث خطأ أثناء الحفظ');
    }
  };

  const handleEdit = (payment: any) => {
    setFormData({
      apartment_id: String(payment.apartment_id),
      apartment_ids: [String(payment.apartment_id)],
      amount: payment.amount,
      payment_date: payment.payment_date,
      payment_month: payment.payment_month,
      payment_year: payment.payment_year,
      notes: payment.notes || ''
    });
    setEditingId(payment.id);
    setShowForm(true);
    // scroll to top of page to reveal form if needed
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const toggleSelect = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // Toggle apartment in the add-payment form multiple selection
  const toggleApartmentInForm = (id: string) => {
    setFormData(f => {
      const ids = new Set(f.apartment_ids || []);
      if (ids.has(id)) ids.delete(id);
      else ids.add(id);
      return { ...f, apartment_ids: Array.from(ids) } as typeof f;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === payments.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(payments.map(p => p.id));
    }
  };

  const selectFirstN = (n: number) => {
    if (!n || n <= 0) return setSelectedIds([]);
    const ids = payments.slice(0, n).map(p => p.id);
    setSelectedIds(ids);
  };

  const bulkDeleteSelected = async () => {
    if (selectedIds.length === 0) return alert('لم يتم تحديد أي دفعات للحذف');
    if (!confirm(`هل أنت متأكد من حذف ${selectedIds.length} دفعة؟ هذه العملية لا يمكن التراجع عنها`)) return;
    setBulkLoading(true);
    try {
      const token = localStorage.getItem('token');
      for (const id of selectedIds) {
        await fetch(`/api/payments/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
      }
      // refresh
      await fetchData();
      setSelectedIds([]);
    } catch (err) {
      console.error('Bulk delete error:', err);
      alert('حدث خطأ أثناء الحذف الجماعي');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذه الدفعة؟')) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/payments/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting payment:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      apartment_id: '',
      apartment_ids: [],
      amount: 0,
      payment_date: new Date().toISOString().split('T')[0],
      payment_month: MONTHS[selectedMonthIndex],
      payment_year: selectedYear,
      notes: ''
    });
    setShowForm(false);
    setEditingId(null);
  };

  if (loading) {
    return <div className="text-center py-12">جاري التحميل...</div>;
  }

  const isAdmin = user?.role === 'admin';

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">إدارة المدفوعات</h1>
        {isAdmin && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {showForm ? 'إلغاء' : 'إضافة دفعة جديدة'}
          </button>
        )}
      </div>

      {/* Month navigation */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={goPrevMonth} className="px-3 py-1 bg-gray-200 rounded">◀</button>
        <select value={selectedMonthIndex} onChange={(e) => setSelectedMonthIndex(parseInt(e.target.value))} className="px-3 py-1 border rounded">
          {MONTHS.map((m, idx) => (
            <option key={m} value={idx}>{m}</option>
          ))}
        </select>
        <input type="number" value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value || '0'))} className="w-24 px-2 py-1 border rounded" />
        <button onClick={goNextMonth} className="px-3 py-1 bg-gray-200 rounded">▶</button>
        <div className="text-sm text-gray-600 mr-4">عرض المدفوعات للشهر المحدد</div>
      </div>

      {showForm && isAdmin && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 mb-4">إضافة دفعة جديدة</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الشقة</label>
              <select
                value={formData.apartment_id}
                onChange={(e) => {
                  // single-select value for editing. When adding, we can also use the multiple control below.
                  setFormData({ ...formData, apartment_id: e.target.value });
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">اختر الشقة</option>
                {apartments.map((apt) => (
                  <option key={apt.id} value={apt.id}>
                    {apt.number} - {apt.owner_name}
                  </option>
                ))}
              </select>
              {/* Checkbox list for selecting multiple apartments */}
              <div className="mt-2 text-sm text-gray-700">أو اختر عدة شقق:</div>
              <div className="mt-1 border rounded h-48 overflow-auto p-2 bg-white">
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={formData.apartment_ids.length === apartments.length && apartments.length>0}
                    onChange={(e) => {
                      if (e.target.checked) setFormData({ ...formData, apartment_ids: apartments.map(a => String(a.id)) });
                      else setFormData({ ...formData, apartment_ids: [] });
                    }}
                  />
                  <span className="text-sm">تحديد الكل</span>
                </label>
                <div className="grid grid-cols-1 gap-1">
                  {apartments.map((apt) => (
                    <label key={apt.id} className="flex items-center justify-between pr-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={formData.apartment_ids.includes(String(apt.id))}
                          onChange={() => toggleApartmentInForm(String(apt.id))}
                        />
                        <span className="text-sm">{apt.number} - {apt.owner_name}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">المبلغ</label>
              <input
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ الدفع</label>
              <input
                type="date"
                value={formData.payment_date}
                onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الشهر</label>
              <select
                value={formData.payment_month}
                onChange={(e) => setFormData({ ...formData, payment_month: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                {MONTHS.map((month) => (
                  <option key={month} value={month}>{month}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">السنة</label>
              <input
                type="number"
                value={formData.payment_year}
                onChange={(e) => setFormData({ ...formData, payment_year: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button
                type="submit"
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                إضافة
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
        <div className="overflow-x-auto">
          <div className="p-4 flex items-center gap-3">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={selectedIds.length === payments.length && payments.length>0} onChange={toggleSelectAll} />
              <span className="text-sm">تحديد الكل</span>
            </label>
            <div className="flex items-center gap-2">
              <input type="number" min={0} value={selectCount || ''} onChange={(e) => setSelectCount(parseInt(e.target.value || '0'))} placeholder="عدد للحذف" className="w-28 px-2 py-1 border rounded" />
              <button onClick={() => selectFirstN(selectCount)} className="px-3 py-1 bg-gray-200 rounded">حدد أول</button>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button onClick={bulkDeleteSelected} disabled={bulkLoading || selectedIds.length===0} className="px-3 py-1 bg-red-600 text-white rounded disabled:opacity-60">{bulkLoading ? 'جاري الحذف...' : `حذف المحدد (${selectedIds.length})`}</button>
            </div>
          </div>

          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase"> </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">رقم الشقة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">اسم المالك</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المبلغ</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">التاريخ</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الشهر/السنة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">ملاحظات</th>
                {isAdmin && <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">إجراءات</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {payments.map((payment) => (
                <tr key={payment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <input type="checkbox" checked={selectedIds.includes(payment.id)} onChange={() => toggleSelect(payment.id)} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{payment.apartment_number}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{payment.owner_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-medium">{payment.amount.toFixed(2)} جنيه</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {new Date(payment.payment_date).toLocaleDateString('en-GB')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{payment.payment_month} {payment.payment_year}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{payment.notes || '-'}</td>
                  {isAdmin && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => handleEdit(payment)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          تعديل
                        </button>
                        <button
                          onClick={() => handleDelete(payment.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
