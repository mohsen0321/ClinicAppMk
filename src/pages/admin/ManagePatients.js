import React, { useEffect, useState } from 'react';
import { api, BASE_URL } from '../../services/api';
import './ManagePatients.css';
import PrescriptionViewModal from '../../components/PrescriptionViewModal';

const ManagePatients = () => {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // نافذة عرض سجل المريض
  const [historyModal, setHistoryModal] = useState(null);
  const [loadingHistoryId, setLoadingHistoryId] = useState(null);

  // states الخاصة بعرض الروشتة الطبية
  const [viewRxModal, setViewRxModal] = useState(null);
  const [loadingRx, setLoadingRx] = useState(false);

  // حالة الـ Toast Notifications السريعة
  const [toast, setToast] = useState({
    show: false,
    type: 'success', // 'success' | 'error'
    message: '',
  });

  // دالة لإظهار الـ Toast واختفائه تلقائياً بعد 4 ثوانٍ
  const showToast = (message, type = 'success') => {
    setToast({ show: true, type, message });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 4000);
  };

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const endpoint = search ? `/patients?search=${encodeURIComponent(search)}` : '/patients';
      const data = await api.get(endpoint);
      setPatients(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchPatients();
  }, [search]);

  // فتح سجل حجوزات مريض محدد
  const handleViewHistory = async (patientId) => {
    setLoadingHistoryId(patientId);
    try {
      const details = await api.get(`/patients/${patientId}`);
      setHistoryModal(details);
    } catch (err) {
      showToast('تعذر تحميل سجل حجوزات المريض حالياً.', 'error');
    } finally {
      setLoadingHistoryId(null);
    }
  };

  // جلب وعرض الروشتة الخاصة بحجز معين
  const handleViewPrescription = async (appointmentId) => {
    setLoadingRx(true);
    try {
      const rx = await api.get(`/prescriptions/appointment/${appointmentId}`);
      setViewRxModal(rx);
    } catch (err) {
      showToast(err.message || 'لم يتم إصدار روشتة لهذا الكشف بعد.', 'error');
    } finally {
      setLoadingRx(false);
    }
  };

  // تعطيل / تفعيل حساب مريض
  const handleToggleStatus = async (id) => {
    try {
      const res = await api.patch(`/patients/${id}/toggle-status`);
      showToast(res.message || 'تم تحديث حالة حساب المريض بنجاح.', 'success');
      fetchPatients();
    } catch (err) {
      showToast(err.message || 'تعذر تغيير حالة حساب المريض.', 'error');
    }
  };

  return (
    <div className="manage-page-container">
      {/* Toast Notification Container */}
      <div className={`toast-notification ${toast.show ? 'show' : ''} ${toast.type}`}>
        <div className="toast-icon">
          {toast.type === 'success' ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          )}
        </div>
        <span className="toast-message">{toast.message}</span>
        <button
          type="button"
          className="toast-close"
          onClick={() => setToast((prev) => ({ ...prev, show: false }))}
        >
          &times;
        </button>
      </div>

      {/* هيدر الصفحة */}
      <div className="admin-header">
        <h1>إدارة وسجل المرضى</h1>
        <p>بيانات المرضى المسجلين وسجل الحجوزات وحالة الحسابات</p>
      </div>

      {/* شريط البحث */}
      <div className="admin-filter-bar">
        <div className="filter-input-wrapper search-box">
          <input
            type="text"
            placeholder="بحث بالاسم، رقم الهاتف، أو البريد الإلكتروني..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
        </div>

        {search && (
          <button type="button" onClick={() => setSearch('')} className="btn-reset">
            مسح البحث
          </button>
        )}
      </div>

      {/* جدول المرضى */}
      <div className="admin-table-card">
        {loading ? (
          <div className="table-loading-text">جاري تحميل البيانات...</div>
        ) : patients.length === 0 ? (
          <div className="no-data-box">
            <p>لا يوجد مرضى مطابقين لبحثك.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>المريض</th>
                  <th>الهاتف</th>
                  <th>الجنس</th>
                  <th>العنوان</th>
                  <th>الحجوزات</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="patient-name-cell">
                        <img
                          src={p.profilePictureUrl ? `${BASE_URL}${p.profilePictureUrl}` : 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
                          alt={p.fullName}
                          className="patient-thumb"
                          onError={(e) => {
                            e.target.src = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
                          }}
                        />
                        <div>
                          <strong className="patient-title-text">{p.fullName}</strong>
                          <div className="patient-email-sub">{p.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span dir="ltr" className="phone-text">{p.phoneNumber}</span>
                    </td>
                    <td>
                      <span className="gender-tag">
                        {p.gender === 'Male' ? 'ذكر' : p.gender === 'Female' ? 'أنثى' : '—'}
                      </span>
                    </td>
                    <td>
                      <span className="address-text">{p.address || '—'}</span>
                    </td>
                    <td>
                      <span className="badge-count">{p.totalAppointments || 0}</span>
                    </td>
                    <td>
                      <span className={`badge-status ${p.isActive ? 'badge-accepted' : 'badge-rejected'}`}>
                        {p.isActive ? 'مفعل' : 'معطل'}
                      </span>
                    </td>
                    <td>
                      <div className="table-btn-group">
                        <button
                          type="button"
                          onClick={() => handleViewHistory(p.id)}
                          disabled={loadingHistoryId === p.id}
                          className="btn-adm-action complete"
                        >
                          {loadingHistoryId === p.id ? 'جاري الفتح...' : 'سجل الحجوزات'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleStatus(p.id)}
                          className={`btn-adm-action ${p.isActive ? 'reject' : 'accept'}`}
                        >
                          {p.isActive ? 'تعطيل' : 'تفعيل'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* نافذة سجل حجوزات المريض (خفيفة) */}
      {historyModal && (
        <div className="modal-backdrop" onClick={() => setHistoryModal(null)}>
          <div className="modal-box modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <div>
                <h3>سجل حجوزات: {historyModal.fullName}</h3>
                <div className="history-patient-contact">
                  <span dir="ltr">{historyModal.phoneNumber}</span>
                  <span>|</span>
                  <span>{historyModal.email}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModal(null)}
                className="btn-close-plain"
                aria-label="إغلاق"
              >
                ✕
              </button>
            </div>

            {historyModal.appointments && historyModal.appointments.length > 0 ? (
              <div className="table-responsive history-table-wrapper">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>الطبيب والعيادة</th>
                      <th>التاريخ والوقت</th>
                      <th>الحالة</th>
                      <th>الروشتة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyModal.appointments.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <div className="history-doc-info">
                            <strong>د. {a.doctorName}</strong>
                            <span className="history-sub-text">{a.specialtyName} — {a.clinicName}</span>
                          </div>
                        </td>
                        <td>
                          <div className="date-cell">
                            <span>{new Date(a.appointmentDate).toLocaleDateString('ar-EG')}</span>
                            <span className="time-sub">({a.timeSlot.substring(0, 5)})</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge-status badge-${a.status.toLowerCase()}`}>
                            {a.status === 'Pending' && 'قيد الانتظار'}
                            {a.status === 'Accepted' && 'مقبول'}
                            {a.status === 'Rejected' && 'مرفوض'}
                            {a.status === 'Completed' && 'مكتمل'}
                            {a.status === 'Cancelled' && 'ملغي'}
                          </span>
                        </td>
                        <td>
                          {a.status === 'Completed' ? (
                            <button
                              type="button"
                              onClick={() => handleViewPrescription(a.id)}
                              className="btn-adm-action rx-btn"
                              disabled={loadingRx}
                            >
                              عرض الروشتة
                            </button>
                          ) : (
                            <span className="muted-dash">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="no-data-box history-empty">
                <p>لا توجد حجوزات مسجلة لهذا المريض.</p>
              </div>
            )}

            <div className="modal-actions-row">
              <button type="button" onClick={() => setHistoryModal(null)} className="btn-modal-cancel">
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مودال استعراض الروشتة الطبية */}
      {viewRxModal && (
        <PrescriptionViewModal
          prescription={viewRxModal}
          onClose={() => setViewRxModal(null)}
        />
      )}
    </div>
  );
};

ManagePatients.displayName = 'ManagePatients';
export default ManagePatients;