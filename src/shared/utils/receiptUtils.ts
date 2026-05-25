/**
 * Utility to generate HTML for a professional patient receipt.
 * Styled for A5 or Thermal printers.
 */
interface ReceiptData {
    name: string;
    token_number: number;
    consultation_fee: number;
    payment_mode: string;
    created_at: string;
    doctors: { name: string };
    clinics: { name: string, address: string, phone: string };
}

export const generateWalkinReceiptHTML = (data: ReceiptData) => {
    const { name, token_number, consultation_fee, payment_mode, created_at, doctors, clinics } = data;
    const date = new Date(created_at).toLocaleDateString('en-IN', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });

    return `
    <html>
    <head>
        <title>Receipt - ${name}</title>
        <style>
            @page { size: A5; margin: 0; }
            body { 
                font-family: 'Inter', system-ui, sans-serif; 
                padding: 40px; 
                color: #1e293b;
                line-height: 1.5;
            }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; }
            .clinic-name { font-size: 24px; font-weight: 900; letter-spacing: -0.02em; color: #0f172a; margin-bottom: 4px; }
            .clinic-info { font-size: 12px; color: #64748b; font-weight: 500; }
            
            .receipt-title { 
                text-align: center; 
                font-size: 14px; 
                font-weight: 800; 
                text-transform: uppercase; 
                letter-spacing: 0.1em; 
                margin: 20px 0;
                color: #334155;
            }

            .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
            .detail-item { font-size: 12px; }
            .label { color: #94a3b8; font-weight: 600; text-transform: uppercase; font-size: 10px; margin-bottom: 2px; }
            .value { font-weight: 700; color: #334155; }

            .token-box { 
                background: #f8fafc; 
                border: 1px dashed #cbd5e1; 
                padding: 15px; 
                text-align: center; 
                border-radius: 12px;
                margin-bottom: 30px;
            }
            .token-label { font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; }
            .token-value { font-size: 32px; font-weight: 900; color: #0f172a; }

            .fee-row { 
                display: flex; 
                justify-content: space-between; 
                padding: 15px 0; 
                border-top: 1px solid #f1f5f9;
                font-size: 16px;
                font-weight: 800;
            }
            
            .footer { 
                margin-top: 50px; 
                text-align: center; 
                font-size: 11px; 
                color: #94a3b8; 
                font-weight: 500;
            }
            .print-btn { display: none; }
            @media print { .print-btn { display: none; } }
        </style>
    </head>
    <body>
        <div class="header">
            <div class="clinic-name">${clinics?.name || 'Aasaanop Clinic'}</div>
            <div class="clinic-info">${clinics?.address || ''}</div>
            <div class="clinic-info">Phone: ${clinics?.phone || 'N/A'}</div>
        </div>

        <div class="receipt-title">Consultation Receipt</div>

        <div class="details-grid">
            <div class="detail-item">
                <div class="label">Patient Name</div>
                <div class="value">${name}</div>
            </div>
            <div class="detail-item">
                <div class="label">Date & Time</div>
                <div class="value">${date}</div>
            </div>
            <div class="detail-item">
                <div class="label">Consulting Doctor</div>
                <div class="value">Dr. ${doctors?.name || 'General Physician'}</div>
            </div>
            <div class="detail-item">
                <div class="label">Payment Mode</div>
                <div class="value" style="text-transform: uppercase;">${payment_mode || 'Cash'}</div>
            </div>
        </div>

        <div class="token-box">
            <div class="token-label">Queue Token</div>
            <div class="token-value">W-${String(token_number).padStart(3, '0')}</div>
        </div>

        <div class="fee-row">
            <span>Consultation Fee</span>
            <span>₹${Number(consultation_fee).toFixed(2)}</span>
        </div>

        <div class="footer">
            Generated via Aasaanop. This is a computer-generated receipt.
        </div>

        <script>
            window.onload = () => { window.print(); };
        </script>
    </body>
    </html>
    `;
};

export function generatePrescriptionHTML(rx: {
  patient_name: string;
  doctor_name: string;
  issued_at: string;
  medicines: Array<{
    name: string;
    dosage: string;
    freq: string; // matches the prop name in Medication interface
    duration: string;
    instructions?: string;
  }>;
  notes?: string;
  clinic_name?: string;
}): string {
  return `<!DOCTYPE html><html><head>
    <title>Prescription - ${rx.patient_name}</title>
    <style>
      @page { size: A5; margin: 20px; }
      body { font-family: 'Inter', system-ui, sans-serif; 
             padding: 24px; font-size: 13px; 
             max-width: 500px; margin: 0 auto; color: #1e293b; }
      .header { border-bottom: 2px solid #1a1a1a; 
                padding-bottom: 12px; margin-bottom: 16px; }
      .header h1 { font-size: 16px; margin: 0 0 4px; text-transform: uppercase; letter-spacing: 0.1em; }
      .header p { font-size: 12px; color: #555; margin: 0; }
      .patient-info { background: #f8fafc; 
                      border-radius: 12px; padding: 12px 16px;
                      margin-bottom: 16px; border: 1px solid #f1f5f9; }
      .patient-info p { margin: 2px 0; font-size: 12px; }
      .section-title { font-size: 11px; font-weight: bold;
                       text-transform: uppercase; 
                       letter-spacing: 0.5px; color: #64748b;
                       margin: 20px 0 8px; }
      .medicine { border: 1px solid #f1f5f9; border-radius: 12px;
                  padding: 10px 14px; margin-bottom: 8px; }
      .med-name { font-weight: 800; font-size: 13px; color: #0f172a; }
      .med-detail { color: #64748b; font-size: 12px; 
                    margin-top: 2px; font-weight: 500; }
      .notes-box { background: #fffcf0; border: 1px solid #fef3c7;
                   border-radius: 12px; padding: 12px 16px;
                   font-size: 12px; color: #92400e;
                   font-style: italic; }
      .footer { margin-top: 40px; padding-top: 15px;
                border-top: 1px solid #f1f5f9; font-size: 10px;
                color: #94a3b8; text-align: center; }
      @media print { body { padding: 0; } }
    </style></head><body>
    <div class="header">
      <h1>Prescription</h1>
      <p>Dr. ${rx.doctor_name}
        ${rx.clinic_name ? ` · ${rx.clinic_name}` : ''}</p>
    </div>
    <div class="patient-info">
      <p><strong>Patient:</strong> ${rx.patient_name}</p>
      <p><strong>Date:</strong> ${new Date(rx.issued_at)
        .toLocaleDateString('en-IN', {
          day: 'numeric', month: 'long', year: 'numeric'
        })}</p>
    </div>
    <div class="section-title">Medicines Prescribed</div>
    ${rx.medicines.map(m => `
      <div class="medicine">
        <div class="med-name">${m.name}</div>
        <div class="med-detail">
          ${m.dosage} &nbsp;·&nbsp; 
          ${m.freq} &nbsp;·&nbsp; 
          ${m.duration} days
          ${m.instructions 
            ? `<br><em style="font-size: 11px; color: #94a3b8;">${m.instructions}</em>` 
            : ''}
        </div>
      </div>
    `).join('')}
    ${rx.notes ? `
      <div class="section-title">Doctor's Clinical Notes</div>
      <div class="notes-box">${rx.notes}</div>
    ` : ''}
    <div class="footer">
      Issued via Aasaanop Healthcare Platform · 
      ${new Date().toLocaleDateString('en-IN')}
    </div>
    </body></html>`;
}
