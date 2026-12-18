import React from 'react';
import { createPortal } from 'react-dom';
import './PrescriptionViewModal.css';

const PrescriptionViewModal = ({ prescription, onClose }) => {
    if (!prescription) return null;

    const items = Array.isArray(prescription.items) ? prescription.items : [];

    const handlePrint = () => {
        window.print();
    };

    return createPortal(
        <div className="rx-overlay" onClick={onClose}>
            <div className="rx-box" onClick={(e) => e.stopPropagation()}>
                {/* شريط الإجراءات العلوي (يختفي عند الطباعة) */}
                <div className="rx-modal-actions no-print">
                    <button type="button" onClick={handlePrint} className="btn-print">
                        طباعة الروشتة / حفظ PDF
                    </button>
                    <button type="button" onClick={onClose} className="btn-close-rx">
                        ✕ إغلاق
                    </button>
                </div>

                {/* تصميم ورقة الروشتة الطبية */}
                <div className="prescription-paper" id="printable-prescription">
                    {/* ترويسة العيادة */}
                    <div className="rx-header">
                        <div className="rx-clinic-info">
                            <h2>{prescription.clinicName}</h2>
                            <p><span className="moreinfo">العنوان :</span> {prescription.clinicAddress}</p>
                            <p><span className="moreinfo">رقم الهاتف :</span> {prescription.clinicPhone}</p>
                        </div>
                        <div className="rx-logo-badge">
                            <span className="rx-symbol">عيادتي</span>
                            <span className="rx-title">روشتة علاجية</span>
                        </div>
                    </div>

                    <div className="rx-divider"></div>

                    {/* بيانات الطبيب والمريض والتاريخ */}
                    <div className="rx-meta-grid">
                        <div className="rx-meta-item">
                            <span className="meta-label">اسم الطبيب المعالج:</span>
                            <strong className="meta-val">د. {prescription.doctorName} ({prescription.specialtyName})</strong>
                        </div>
                        <div className="rx-meta-item">
                            <span className="meta-label">تاريخ الكشف:</span>
                            <strong className="meta-val">
                                {prescription.createdAt ? new Date(prescription.createdAt).toLocaleDateString('ar-EG') : '—'}
                            </strong>
                        </div>
                        <div className="rx-meta-item">
                            <span className="meta-label">اسم المريض:</span>
                            <strong className="meta-val">{prescription.patientName}</strong>
                        </div>
                        <div className="rx-meta-item">
                            <span className="meta-label">رقم الحجز:</span>
                            <strong className="meta-val">#{prescription.appointmentId}</strong>
                        </div>
                    </div>

                    {/* التشخيص الطبي */}
                    <div className="rx-diagnosis-box">
                        <span className="diag-title">التشخيص الطبي (Diagnosis):</span>
                        <p className="diag-text">{prescription.diagnosis}</p>
                    </div>

                    {/* جدول الأدوية المقررة */}
                    <div className="rx-medicines-section">
                        <h3>قائمة الأدوية والعلاج المقرر:</h3>
                        <table className="rx-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '5%' }}>#</th>
                                    <th style={{ width: '40%' }}>اسم الدواء</th>
                                    <th style={{ width: '20%' }}>الجرعة</th>
                                    <th style={{ width: '20%' }}>التكرار ومواعيد الأخذ</th>
                                    <th style={{ width: '15%' }}>المدة</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.length > 0 ? (
                                    items.map((med, index) => (
                                        <tr key={med.id ?? index}>
                                            <td>{index + 1}</td>
                                            <td><strong>{med.medicineName}</strong></td>
                                            <td>{med.dosage}</td>
                                            <td>{med.frequency}</td>
                                            <td>{med.duration}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" style={{ textAlign: 'center', color: '#64748b' }}>
                                            لا توجد أدوية مسجلة في هذه الروشتة.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* التعليمات والإرشادات */}
                    {prescription.instructions && (
                        <div className="rx-instructions-box">
                            <span className="inst-title">تعليمات وإرشادات الطبيب:</span>
                            <p className="inst-text">{prescription.instructions}</p>
                        </div>
                    )}

                    {/* تذييل الروشتة وتوقيع الطبيب */}
                    <div className="rx-footer">
                        <div className="rx-footer-note">
                            مع تمنياتنا لكم بالشفاء العاجل ودوام الصحة والعافية
                        </div>
                        <div className="rx-doctor-signature">
                            <p>توقيع الطبيب المعالج</p>
                            <div className="signature-line">د. {prescription.doctorName}</div>
                        </div>
                    </div>

                    {/* حقوق التطوير */}
                    <div className="rx-dev-credit">
                        Developed by <strong>Eng. Mohsen Khaled</strong>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default PrescriptionViewModal;