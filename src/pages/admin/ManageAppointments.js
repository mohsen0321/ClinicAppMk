import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import './ManageAppointments.css';
import PrescriptionViewModal from '../../components/PrescriptionViewModal';

const ManageAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);

  // الفلاتر
  const [statusFilter, setStatusFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  const [clinicFilter, setClinicFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');

  // نافذة سبب الرفض
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // نافذة تأكيد الحذف
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    appointmentId: null,
  });

  // حالة الـ Toast Notifications السريعة
  const [toast, setToast] = useState({
    show: false,
    type: 'success', // 'success' | 'error'
    message: '',
  });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, type, message });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 4000);
  };

  // states الخاصة بالروشتة
  const [writeRxModal, setWriteRxModal] = useState(null);
  const [viewRxModal, setViewRxModal] = useState(null);
  const [rxData, setRxData] = useState({
    diagnosis: '',
    instructions: '',
    items: [{ medicineName: '', dosage: '', frequency: '', duration: '' }],
  });

  const fetchFilters = async () => {
    try {
      const [docs, cls] = await Promise.all([
        api.get('/doctors'),
        api.get('/clinics'),
      ]);
      setDoctors(docs || []);
      setClinics(cls || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      let endpoint = '/appointments/admin-all?';
      const params = [];
      if (statusFilter) params.push(`status=${statusFilter}`);
      if (doctorFilter) params.push(`doctorId=${doctorFilter}`);
      if (clinicFilter) params.push(`clinicId=${clinicFilter}`);
      if (dateFilter) params.push(`date=${dateFilter}`);
      if (search) params.push(`search=${encodeURIComponent(search)}`);

      endpoint += params.join('&');
      const data = await api.get(endpoint);
      setAppointments(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchAppointments();
  }, [statusFilter, doctorFilter, clinicFilter, dateFilter, search]);

  // قبول الحجز
  const handleAccept = async (id) => {
    try {
      await api.put(`/appointments/${id}/accept`);
      showToast('تم قبول الحجز وتأكيد الموعد بنجاح.', 'success');
      fetchAppointments();
    } catch (err) {
      showToast(err.message || 'تعذر قبول الحجز، يرجى المحاولة لاحقاً.', 'error');
    }
  };

  // تأكيد الرفض مع السبب
  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      showToast('يرجى توضيح سبب الرفض قبل الإرسال.', 'error');
      return;
    }

    try {
      await api.put(`/appointments/${rejectModal.id}/reject`, { rejectionReason });
      setRejectModal(null);
      setRejectionReason('');
      showToast('تم رفض الحجز وتسجيل السبب بنجاح.', 'success');
      fetchAppointments();
    } catch (err) {
      showToast(err.message || 'تعذر تسجيل الرفض.', 'error');
    }
  };

  // إكمال الحجز بعد الزيارة
  const handleComplete = async (id) => {
    try {
      await api.put(`/appointments/${id}/complete`);
      showToast('تم تحديث حالة الحجز إلى مكتمل بنجاح.', 'success');
      fetchAppointments();
    } catch (err) {
      showToast(err.message || 'تعذر إكمال الحجز.', 'error');
    }
  };

  // تأكيد وحذف الحجز
  const executeDelete = async () => {
    const id = deleteModal.appointmentId;
    setDeleteModal({ isOpen: false, appointmentId: null });
    try {
      await api.delete(`/appointments/${id}`);
      showToast('تم حذف سجل الحجز بنجاح.', 'success');
      fetchAppointments();
    } catch (err) {
      showToast(err.message || 'تعذر حذف السجل.', 'error');
    }
  };

  // دوال إضافة وحذف وتعديل الأدوية والروشتة
  const handleAddMedicine = () => {
    setRxData({
      ...rxData,
      items: [...rxData.items, { medicineName: '', dosage: '', frequency: '', duration: '' }],
    });
  };

  const handleRemoveMedicine = (index) => {
    if (rxData.items.length === 1) return;
    const updated = rxData.items.filter((_, i) => i !== index);
    setRxData({ ...rxData, items: updated });
  };

  const handleMedicineChange = (index, field, value) => {
    const updated = [...rxData.items];
    updated[index][field] = value;
    setRxData({ ...rxData, items: updated });
  };

  const handleOpenWriteRx = (app) => {
    setWriteRxModal(app);
    setRxData({
      diagnosis: '',
      instructions: '',
      items: [{ medicineName: '', dosage: '', frequency: '', duration: '' }],
    });
  };

  const handleSubmitPrescription = async (e) => {
    e.preventDefault();
    try {
      await api.post('/prescriptions', {
        appointmentId: writeRxModal.id,
        diagnosis: rxData.diagnosis,
        instructions: rxData.instructions,
        items: rxData.items,
      });
      showToast('تم حفظ وإصدار الروشتة الطبية بنجاح.', 'success');
      setWriteRxModal(null);
      fetchAppointments();
    } catch (err) {
      showToast(err.message || 'فشل حفظ الروشتة.', 'error');
    }
  };

  const handleViewPrescription = async (appointmentId) => {
    try {
      const rx = await api.get(`/prescriptions/appointment/${appointmentId}`);
      setViewRxModal(rx);
    } catch (err) {
      showToast(err.message || 'لم يتم إصدار روشتة لهذا الكشف بعد.', 'error');
    }
  };

  const hasActiveFilters = Boolean(statusFilter || doctorFilter || clinicFilter || dateFilter || search);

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
        <h1>إدارة حجوزات العيادات</h1>
        <p>مراجعة وتأكيد أو رفض حجوزات المرضى ومتابعة المواعيد</p>
      </div>

      {/* شريط الفلاتر */}
      <div className="admin-filter-bar">
        <div className="filter-input-wrapper search-box">
          <input
            type="text"
            placeholder="بحث باسم المريض، هاتفه، أو الطبيب..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="admin-input"
          />
        </div>

        <div className="filter-input-wrapper">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="admin-input">
            <option value="">جميع الحالات</option>
            <option value="Pending">قيد الانتظار</option>
            <option value="Accepted">مقبول</option>
            <option value="Rejected">مرفوض</option>
            <option value="Completed">مكتمل</option>
            <option value="Cancelled">ملغي</option>
          </select>
        </div>

        <div className="filter-input-wrapper">
          <select value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)} className="admin-input">
            <option value="">جميع الأطباء</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>د. {d.fullName}</option>
            ))}
          </select>
        </div>

        <div className="filter-input-wrapper">
          <select value={clinicFilter} onChange={(e) => setClinicFilter(e.target.value)} className="admin-input">
            <option value="">جميع العيادات</option>
            {clinics.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-input-wrapper">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="admin-input"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter('');
              setDoctorFilter('');
              setClinicFilter('');
              setDateFilter('');
              setSearch('');
            }}
            className="btn-reset"
          >
            إعادة تعيين
          </button>
        )}
      </div>

      {/* جدول الحجوزات */}
      <div className="admin-table-card">
        {loading ? (
          <div className="table-loading-text">جاري تحميل الحجوزات...</div>
        ) : appointments.length === 0 ? (
          <div className="no-data-box">
            <p>لا توجد حجوزات مطابقة للبحث الحالي.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>المريض</th>
                  <th>الهاتف</th>
                  <th>الطبيب والعيادة</th>
                  <th>تاريخ ووقت الكشف</th>
                  <th>ملاحظات المريض</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <strong className="patient-name-text">{app.patientName}</strong>
                    </td>
                    <td>
                      <span dir="ltr" className="phone-text">{app.patientPhone}</span>
                    </td>
                    <td>
                      <div className="doctor-cell-info">
                        <strong>د. {app.doctorName}</strong>
                        <span className="clinic-sub">{app.clinicName}</span>
                      </div>
                    </td>
                    <td>
                      <div className="date-cell">
                        <span>{new Date(app.appointmentDate).toLocaleDateString('ar-EG')}</span>
                        <span className="time-sub">({app.timeSlot.substring(0, 5)})</span>
                      </div>
                    </td>
                    <td>
                      <span className="notes-text">{app.notes || '—'}</span>
                      {app.rejectionReason && (
                        <div className="table-rejection-reason">
                          <strong>سبب الرفض:</strong> {app.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className={`badge-status badge-${app.status.toLowerCase()}`}>
                        {app.status === 'Pending' && 'قيد الانتظار'}
                        {app.status === 'Accepted' && 'مقبول'}
                        {app.status === 'Rejected' && 'مرفوض'}
                        {app.status === 'Completed' && 'مكتمل'}
                        {app.status === 'Cancelled' && 'ملغي'}
                      </span>
                    </td>
                    <td>
                      <div className="table-btn-group">
                        {app.status === 'Pending' && (
                          <>
                            <button type="button" onClick={() => handleAccept(app.id)} className="btn-adm-action accept">
                              قبول
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectModal(app);
                                setRejectionReason('');
                              }}
                              className="btn-adm-action reject"
                            >
                              رفض
                            </button>
                          </>
                        )}
                        {app.status === 'Accepted' && (
                          <button type="button" onClick={() => handleComplete(app.id)} className="btn-adm-action complete">
                            تم الكشف
                          </button>
                        )}
                        {app.status === 'Completed' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenWriteRx(app)}
                              className="btn-adm-action rx-write"
                            >
                              روشتة
                            </button>
                            <button
                              type="button"
                              onClick={() => handleViewPrescription(app.id)}
                              className="btn-adm-action rx-view"
                            >
                              عرض
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteModal({ isOpen: true, appointmentId: app.id })}
                          className="btn-adm-action delete"
                        >
                          حذف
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

      {/* نافذة سبب الرفض */}
      {rejectModal && (
        <div className="modal-backdrop" onClick={() => setRejectModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <div>
                <h3>رفض حجز: {rejectModal.patientName}</h3>
                <p className="modal-sub">اكتب سبب الرفض ليظهر للمريض.</p>
              </div>
              <button type="button" className="btn-close-plain" onClick={() => setRejectModal(null)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleRejectSubmit}>
              <textarea
                rows="3"
                className="modal-textarea"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="اكتب سبب الرفض هنا..."
                required
              />
              <div className="modal-actions-row">
                <button type="submit" className="btn-modal-danger">
                  تأكيد الرفض
                </button>
                <button type="button" className="btn-modal-cancel" onClick={() => setRejectModal(null)}>
                  تراجع
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* نافذة تأكيد الحذف */}
      {deleteModal.isOpen && (
        <div className="modal-backdrop" onClick={() => setDeleteModal({ isOpen: false, appointmentId: null })}>
          <div className="modal-box modal-sm" onClick={(e) => e.stopPropagation()}>
            <h3>تأكيد الحذف</h3>
            <p className="modal-sub">هل أنت متأكد من حذف هذا الحجز نهائياً؟</p>
            <div className="modal-actions-row">
              <button type="button" className="btn-modal-danger" onClick={executeDelete}>
                حذف
              </button>
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setDeleteModal({ isOpen: false, appointmentId: null })}
              >
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}

      {/* نافذة كتابة الروشتة */}
      {writeRxModal && (
        <div className="modal-backdrop" onClick={() => setWriteRxModal(null)}>
          <div className="modal-box modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top-bar">
              <div>
                <h3>روشتة طبية: {writeRxModal.patientName}</h3>
                <p className="modal-sub">
                  د. {writeRxModal.doctorName} ({writeRxModal.specialtyName})
                </p>
              </div>
              <button type="button" className="btn-close-plain" onClick={() => setWriteRxModal(null)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitPrescription} className="rx-form">
              <div className="rx-field">
                <label>التشخيص الطبي:</label>
                <input
                  type="text"
                  className="modal-input"
                  value={rxData.diagnosis}
                  onChange={(e) => setRxData({ ...rxData, diagnosis: e.target.value })}
                  placeholder="مثال: التهاب الشعب الهوائية الحاد"
                  required
                />
              </div>

              <div className="rx-field">
                <div className="rx-meds-header">
                  <label>الأدوية الموصوفة:</label>
                  <button type="button" onClick={handleAddMedicine} className="btn-add-med">
                    + إضافة دواء
                  </button>
                </div>

                {rxData.items.map((item, idx) => (
                  <div key={idx} className="rx-med-card">
                    <div className="rx-med-row-top">
                      <span>دواء #{idx + 1}</span>
                      {rxData.items.length > 1 && (
                        <button type="button" onClick={() => handleRemoveMedicine(idx)} className="btn-remove-med">
                          حذف
                        </button>
                      )}
                    </div>
                    <div className="rx-med-grid">
                      <input
                        type="text"
                        className="modal-input"
                        placeholder="اسم الدواء"
                        value={item.medicineName}
                        onChange={(e) => handleMedicineChange(idx, 'medicineName', e.target.value)}
                        required
                      />
                      <input
                        type="text"
                        className="modal-input"
                        placeholder="الجرعة"
                        value={item.dosage}
                        onChange={(e) => handleMedicineChange(idx, 'dosage', e.target.value)}
                        required
                      />
                      <input
                        type="text"
                        className="modal-input"
                        placeholder="التكرار"
                        value={item.frequency}
                        onChange={(e) => handleMedicineChange(idx, 'frequency', e.target.value)}
                        required
                      />
                      <input
                        type="text"
                        className="modal-input"
                        placeholder="المدة"
                        value={item.duration}
                        onChange={(e) => handleMedicineChange(idx, 'duration', e.target.value)}
                        required
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rx-field">
                <label>إرشادات إضافية (اختياري):</label>
                <textarea
                  rows="2"
                  className="modal-textarea"
                  value={rxData.instructions}
                  onChange={(e) => setRxData({ ...rxData, instructions: e.target.value })}
                  placeholder="تعليمات للمريض..."
                />
              </div>

              <div className="modal-actions-row">
                <button type="submit" className="btn-modal-primary">
                  حفظ الروشتة
                </button>
                <button type="button" className="btn-modal-cancel" onClick={() => setWriteRxModal(null)}>
                  إلغاء
                </button>
              </div>
            </form>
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

ManageAppointments.displayName = 'ManageAppointments';
export default ManageAppointments;