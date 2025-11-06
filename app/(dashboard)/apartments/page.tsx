'use client';

import { useState, useEffect } from 'react';

export default function ApartmentsPage() {
  const [apartments, setApartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    number: '',
    owner_name: '',
    phone: '',
    email: '',
    monthly_fee: 0,
    total_debt: 0,
    notes: ''
  });

  const [user, setUser] = useState<any>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkOperation, setBulkOperation] = useState<'charge' | 'discount' | 'payment'>('discount');
  const [bulkAmount, setBulkAmount] = useState<number>(0);
  const [bulkNote, setBulkNote] = useState<string>('');
  const [applyingBulk, setApplyingBulk] = useState(false);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) setUser(JSON.parse(userData));
    fetchApartments();
  }, []);

  const fetchApartments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/apartments', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setApartments(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching apartments:', error);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    try {
      const url = editingId ? `/api/apartments/${editingId}` : '/api/apartments';
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        fetchApartments();
        resetForm();
      } else {
        const data = await response.json();
        alert(data.error || 'حدث خطأ');
      }
    } catch (error) {
      console.error('Error saving apartment:', error);
      alert('حدث خطأ أثناء الحفظ');
    }
  };

  const handleEdit = (apartment: any) => {
    setFormData({
      number: apartment.number,
      owner_name: apartment.owner_name,
      phone: apartment.phone || '',
      email: apartment.email || '',
      monthly_fee: apartment.monthly_fee,
      total_debt: apartment.total_debt,
      notes: apartment.notes || ''
    });
    setEditingId(apartment.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذه الشقة؟')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/apartments/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchApartments();
      }
    } catch (error) {
      console.error('Error deleting apartment:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      number: '',
      owner_name: '',
      phone: '',
      email: '',
      monthly_fee: 0,
      total_debt: 0,
      notes: ''
    });
    setEditingId(null);
    setShowForm(false);
  };

  if (loading) {
    return <div className="text-center py-12">جاري التحميل...</div>;
  }

  const isAdmin = user?.role === 'admin';

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">إدارة الشقق</h1>
        {isAdmin && (
          <div className="flex gap-3">
            <button
              onClick={() => setShowBulkModal(true)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              تطبيق على الكل
            </button>
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {showForm ? 'إلغاء' : 'إضافة شقة جديدة'}
            </button>
          </div>
        )}
      </div>

      {showForm && isAdmin && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            {editingId ? 'تعديل الشقة' : 'إضافة شقة جديدة'}
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* If editing, allow quickly switching to another apartment via select */}
            {editingId && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">اختر شقة للتعديل</label>
                <select
                  value={editingId ?? ''}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    const apt = apartments.find(a => Number(a.id) === id);
                    if (apt) handleEdit(apt);
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- اختر شقة --</option>
                  {apartments.map(a => (
                    <option key={a.id} value={a.id}>{`${a.number} — ${a.owner_name || 'بدون اسم'}`}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">رقم الشقة</label>
              <input
                type="text"
                value={formData.number}
                onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">اسم المالك</label>
              <input
                type="text"
                value={formData.owner_name}
                onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">رقم الهاتف</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">البريد الإلكتروني</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الرسوم الشهرية</label>
              <input
                type="number"
                step="0.01"
                value={formData.monthly_fee}
                onChange={(e) => setFormData({ ...formData, monthly_fee: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">المديونية الحالية</label>
              <input
                type="number"
                step="0.01"
                value={formData.total_debt}
                onChange={(e) => setFormData({ ...formData, total_debt: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
                {editingId ? 'تحديث' : 'إضافة'}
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
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">رقم الشقة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">اسم المالك</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الهاتف</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الرسوم الشهرية</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المديونية</th>
                {isAdmin && <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">إجراءات</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {apartments.map((apartment) => (
                <tr key={apartment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{apartment.number}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      <button
                        onClick={() => handleEdit(apartment)}
                        className="text-blue-600 hover:underline"
                      >
                        {apartment.owner_name || '-'}
                      </button>
                    </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{apartment.phone || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{apartment.monthly_fee.toFixed(2)} جنيه</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`font-medium ${apartment.total_debt > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {apartment.total_debt.toFixed(2)} جنيه
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => handleEdit(apartment)}
                        className="text-blue-600 hover:text-blue-800 ml-3"
                      >
                        تعديل
                      </button>
                      <button
                        onClick={() => handleDelete(apartment.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        حذف
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk modal */}
    {showBulkModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
          <h3 className="text-lg font-bold mb-3">تطبيق على جميع الشقق</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">نوع العملية</label>
              <select value={bulkOperation} onChange={(e) => setBulkOperation(e.target.value as any)} className="w-full px-3 py-2 border rounded">
                <option value="discount">خصم (تسجيل دفعة لكل شقة)</option>
                <option value="payment">دفعة (مماثل للخصم)</option>
                <option value="charge">تحصيل/إضافة دين لكل شقة</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">المبلغ لكل شقة</label>
              <input type="number" step="0.01" value={bulkAmount} onChange={(e) => setBulkAmount(Number(e.target.value))} className="w-full px-3 py-2 border rounded" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظة (اختياري)</label>
              <input type="text" value={bulkNote} onChange={(e) => setBulkNote(e.target.value)} className="w-full px-3 py-2 border rounded" />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button className="px-4 py-2 bg-gray-200 rounded" onClick={() => setShowBulkModal(false)} disabled={applyingBulk}>إلغاء</button>
              <button
                className="px-4 py-2 bg-green-600 text-white rounded"
                onClick={async () => {
                  if (!bulkAmount || bulkAmount <= 0) return alert('أدخل مبلغاً صالحاً');
                  if (!confirm('هل أنت متأكد من تطبيق هذه العملية على جميع الشقق؟')) return;
                  try {
                    setApplyingBulk(true);
                    const token = localStorage.getItem('token');
                    const res = await fetch('/api/apartments/bulk-adjust', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                      body: JSON.stringify({ operation: bulkOperation, amount: bulkAmount, note: bulkNote })
                    });
                    const data = await res.json();
                    if (res.ok) {
                      alert(`تم التطبيق على ${data.affected || 0} شقة`);
                      setShowBulkModal(false);
                      fetchApartments();
                    } else {
                      alert(data.error || 'حدث خطأ');
                    }
                  } catch (err) {
                    console.error(err);
                    alert('حدث خطأ أثناء التنفيذ');
                  } finally {
                    setApplyingBulk(false);
                  }
                }}
                disabled={applyingBulk}
              >
                تطبيق
              </button>
            </div>
          </div>
        </div>
      </div>
    )}
    </div>
  );
}
