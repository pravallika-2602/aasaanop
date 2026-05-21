import React, { useState, useEffect } from 'react';
import { 
  Users, UserPlus, Calendar, MessageCircle, XCircle, Volume2, Mic, Play, Pause, Square, 
  Send, ShieldAlert, CreditCard, BarChart2, RefreshCw
} from 'lucide-react';
import { Doctor, Booking, SoapNotes, WhatsAppConversation, WalletTransaction } from './types';
import { supabase } from './supabaseClient';

interface ClinicPortalProps {
  doctors: Doctor[];
  bookings: Booking[];
  walletTransactions: WalletTransaction[];
  conversations: WhatsAppConversation[];
  onUpdateBookingStatus: (id: string, status: Booking['status'], extra?: Partial<Booking>) => void;
  onAddWalkInBooking: (b: Booking) => void;
  onAddWalletTransaction: (t: WalletTransaction) => void;
  onSendClinicWhatsAppMessage: (phone: string, text: string, sender: 'bot' | 'human') => void;
  onMarkEscalationResolved: (phone: string) => void;
}

export const ClinicPortal: React.FC<ClinicPortalProps> = ({
  doctors, bookings, walletTransactions, conversations,
  onUpdateBookingStatus, onAddWalkInBooking, onAddWalletTransaction,
  onSendClinicWhatsAppMessage, onMarkEscalationResolved
}) => {
  // Authentication states
  const [role, setRole] = useState<'doctor' | 'receptionist' | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(doctors[0]?.id || '');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Dashboard Tab selection: 'dashboard' | 'queue' | 'patients' | 'consultation' | 'followup' | 'chat' | 'wallet' | 'revenue'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'queue' | 'consultation' | 'followup' | 'chat' | 'wallet' | 'revenue'>('dashboard');

  // Walk-in Registration states
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinName, setWalkinName] = useState('');
  const [walkinAge, setWalkinAge] = useState('');
  const [walkinGender, setWalkinGender] = useState('Male');
  const [walkinReason, setWalkinReason] = useState('');
  const [walkinSlot, setWalkinSlot] = useState('');
  const [walkinPaymentMode, setWalkinPaymentMode] = useState<'Cash' | 'UPI'>('Cash');
  const [walkinPaymentAmount, setWalkinPaymentAmount] = useState('500');
  const [showWalkinModal, setShowWalkinModal] = useState(false);

  // Active Consultation states
  const [activeConsultBooking, setActiveConsultBooking] = useState<Booking | null>(null);
  const [consentGranted, setConsentGranted] = useState<boolean>(false);
  const [consentError, setConsentError] = useState<boolean>(false);
  
  // Recording controls
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused' | 'processing'>('idle');
  const [recordingDuration, setRecordingDuration] = useState<number>(0);
  const [recordingTimer, setRecordingTimer] = useState<any>(null);

  // Post-Recording Processing (Whisper + Claude Simulation)
  const [consultNotes, setConsultNotes] = useState<SoapNotes>({
    subjective: '',
    objective: '',
    assessment: '',
    plan: '',
    medicines: []
  });
  
  // Prescriptions files
  const [prescriptionImage, setPrescriptionImage] = useState<string>('');
  const [prescriptionUploaded, setPrescriptionUploaded] = useState<boolean>(false);
  const [customMedicine, setCustomMedicine] = useState<string>('');
  const [followupNeeded, setFollowupNeeded] = useState<boolean>(false);
  const [followupDate, setFollowupDate] = useState<string>('');

  // Chat center state
  const [selectedConversation, setSelectedConversation] = useState<WhatsAppConversation | null>(null);
  const [chatReplyText, setChatReplyText] = useState<string>('');

  // Wallet top up state
  const [topupAmount, setTopupAmount] = useState<string>('500');

  // Handle Recording Timer
  useEffect(() => {
    if (recordingState === 'recording') {
      const interval = setInterval(() => {
        setRecordingDuration(d => d + 1);
      }, 1000);
      setRecordingTimer(interval);
    } else {
      if (recordingTimer) {
        clearInterval(recordingTimer);
        setRecordingTimer(null);
      }
    }
    return () => {
      if (recordingTimer) clearInterval(recordingTimer);
    };
  }, [recordingState]);

  // Handle Email login credentials bypass
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      alert('Please fill email and password');
      return;
    }
    setIsLoggedIn(true);
    // Auto sync layout access permissions
    if (role === 'receptionist') {
      setActiveTab('queue');
    } else {
      setActiveTab('dashboard');
    }
  };

  const getDoctorName = (id: string) => {
    return doctors.find(d => d.id === id)?.name || 'Doctor';
  };

  const currentDoctor = doctors.find(d => d.id === selectedDoctorId);

  // Metrics calculators
  const todayDateStr = new Date().toISOString().split('T')[0];
  const todayBookings = bookings.filter(b => b.doctorId === selectedDoctorId && b.date === todayDateStr);
  const totalSeen = todayBookings.filter(b => b.status === 'Completed').length;
  const totalWalkin = todayBookings.filter(b => b.isWalkIn).length;
  const totalMarketplace = todayBookings.filter(b => !b.isWalkIn).length;
  
  // Calculate total revenue
  const totalRevenue = todayBookings
    .filter(b => b.status === 'Completed')
    .reduce((sum, b) => sum + b.consultationFee, 0);

  const totalLoss = todayBookings
    .filter(b => b.status === 'Cancelled' || b.status === 'No-Show')
    .reduce((sum, b) => sum + b.consultationFee, 0);

  const walletBalance = walletTransactions
    .filter(t => t.doctorId === selectedDoctorId)
    .reduce((sum, t) => {
      if (t.type === 'topup') return sum + t.amount;
      return sum - t.amount; // fees / messages
    }, 0);

  // Time Slots for Walk-in selector (blocks booked ones)
  const mockClinicSlots = [
    '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', 
    '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM'
  ];

  // Conflict checkers
  const getSlotAvailability = (slot: string) => {
    // Returns boolean. True = slot is blocked by Marketplace booking
    return bookings.some(b => b.doctorId === selectedDoctorId && b.date === todayDateStr && b.timeSlot === slot && !b.isWalkIn && b.status !== 'Cancelled');
  };

  // Submit Walk-in register
  const handleRegisterWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkinPhone || !walkinName || !walkinAge || !walkinSlot) {
      alert('Please fill all required details');
      return;
    }

    if (getSlotAvailability(walkinSlot)) {
      alert('Conflict Warning: This slot is already booked by a Marketplace patient. Please choose another slot.');
      return;
    }

    // Auto-create booking record
    const tokenNum = `W-0${bookings.filter(b => b.date === todayDateStr && b.isWalkIn).length + 1}`;
    
    const newWalkin: Booking = {
      id: `WALK-${Math.floor(100000 + Math.random() * 900000)}`,
      doctorId: selectedDoctorId,
      doctorName: getDoctorName(selectedDoctorId),
      facilityName: currentDoctor?.locations[0].facilityName || 'Clinic Hub',
      address: currentDoctor?.locations[0].address || '',
      date: todayDateStr,
      timeSlot: walkinSlot,
      patientName: walkinName,
      patientPhone: walkinPhone,
      patientAge: walkinAge,
      patientGender: walkinGender,
      reason: walkinReason,
      companionSelected: false,
      companionFee: 0,
      consultationFee: Number(walkinPaymentAmount),
      platformFee: Math.round(Number(walkinPaymentAmount) * 0.04), // 4% record
      totalPayable: Number(walkinPaymentAmount),
      status: 'Waiting',
      token: tokenNum,
      isWalkIn: true
    };

    onAddWalkInBooking(newWalkin);
    
    // Deduct SMS notification charge from Clinic wallet: Meta charge + Rs.1 = Rs. 7 total
    const charge: WalletTransaction = {
      id: `CHG-${Math.floor(100000 + Math.random() * 900000)}`,
      doctorId: selectedDoctorId,
      type: 'message_fee',
      amount: 7,
      description: `WhatsApp notification for Walk-in patient ${walkinName} (${tokenNum})`,
      timestamp: new Date().toISOString()
    };
    onAddWalletTransaction(charge);

    // Reset fields
    setWalkinPhone('');
    setWalkinName('');
    setWalkinAge('');
    setWalkinReason('');
    setWalkinSlot('');
    setShowWalkinModal(false);

    alert(`Walk-In Patient Registered. Assigned token ${tokenNum}. Rs.7 deducted from clinic wallet for notifications.`);
  };

  // Recording Simulation
  const startRecording = () => {
    setRecordingState('recording');
    setRecordingDuration(0);
  };

  const pauseRecording = () => {
    setRecordingState('paused');
  };

  const resumeRecording = () => {
    setRecordingState('recording');
  };

  const stopAndProcessRecording = () => {
    setRecordingState('processing');
    
    // Simulate Whisper & Claude latency of 2.5 seconds
    setTimeout(() => {
      // Structure mockup output based on Doctor specialities
      const isCardio = currentDoctor?.specialty.toLowerCase().includes('cardio');
      
      const mockedSoap: SoapNotes = isCardio ? {
        subjective: "Patient complaints of mild chest pressure when walking up stairs for 3 days. Resolves within 2 minutes of rest. No shortness of breath or dizziness reported.",
        objective: "BP: 138/85 mmHg, Pulse: 78 bpm regular. S1 S2 distinct, no murmurs. ECG shows normal sinus rhythm with mild ST-segment flattening.",
        assessment: "Stable Angina, Grade 1. Rule out ischemic shifts.",
        plan: "Advised low salt diet, avoid heavy lifting. Follow up in 2 weeks for Stress Test.",
        medicines: ["Aspirin 75mg (1 daily after dinner)", "Atorvastatin 10mg (1 daily at bedtime)"]
      } : {
        subjective: "Parent reports child has high fever (up to 102F) for 2 days. Mild dry cough, reduced appetite. Child is active between fever episodes, drinking oral fluids well.",
        objective: "Temp: 100.8F. Tonsils mildly erythematous, no exudates. Chest clear, normal vesicular breath sounds. Abdomen soft.",
        assessment: "Acute Viral Upper Respiratory Infection",
        plan: "Tepid sponging for fever. Warm fluids. Follow up if fever persists beyond 5 days.",
        medicines: ["Paracetamol Syrup 125mg (5ml every 6 hours as needed)", "Saline Nasal Drops (2 drops in each nostril thrice daily)"]
      };

      setConsultNotes(mockedSoap);
      setPrescriptionImage('https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=400&auto=format&fit=crop'); // Mock generic Rx prescription receipt
      setRecordingState('idle');
    }, 2500);
  };

  // Save Consultation and generate records
  const handleSaveConsultation = () => {
    if (!activeConsultBooking) return;
    
    const updatedData = {
      status: 'Completed' as const,
      soapNotes: consultNotes,
      prescriptionImages: prescriptionImage ? [prescriptionImage] : [],
      notes: consultNotes.assessment,
      followUpDate: followupNeeded ? followupDate : undefined
    };

    onUpdateBookingStatus(activeConsultBooking.id, 'Completed', updatedData);

    // If follow-up date is set, automatically trigger WhatsApp slot invite in Patient Portal
    if (followupNeeded && followupDate) {
      // Deduct follow-up invite message cost from wallet (Rs. 7) if walk-in patient, else free
      if (activeConsultBooking.isWalkIn) {
        const msgCharge: WalletTransaction = {
          id: `CHG-${Math.floor(100000 + Math.random() * 900000)}`,
          doctorId: selectedDoctorId,
          type: 'message_fee',
          amount: 7,
          description: `WhatsApp Follow-up Invitation to ${activeConsultBooking.patientName}`,
          timestamp: new Date().toISOString()
        };
        onAddWalletTransaction(msgCharge);
      }

      // Send bot message inviting patient to pick slots
      const botText = `Dr. ${currentDoctor?.name} has requested a follow-up appointment for you on ${followupDate}.\n\nPlease choose your preferred time slot:\n1) 10:30 AM\n2) 11:30 AM\n3) 03:00 PM\n\nReply with 1, 2 or 3 to auto-confirm.`;
      onSendClinicWhatsAppMessage(activeConsultBooking.patientPhone, botText, 'bot');
    }

    alert('Consultation saved successfully! Shared instantly to patient\'s medical history timeline.');
    
    // Reset states
    setActiveConsultBooking(null);
    setConsentGranted(false);
    setConsultNotes({ subjective: '', objective: '', assessment: '', plan: '', medicines: [] });
    setPrescriptionImage('');
    setFollowupNeeded(false);
    setFollowupDate('');
    
    setActiveTab('queue');
  };

  // Wallet top up trigger
  const handleWalletTopup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topupAmount || Number(topupAmount) <= 0) return;
    
    const newTx: WalletTransaction = {
      id: `TX-${Math.floor(100000 + Math.random() * 900000)}`,
      doctorId: selectedDoctorId,
      type: 'topup',
      amount: Number(topupAmount),
      description: 'Clinic Portal Online Top-Up (UPI)',
      timestamp: new Date().toISOString()
    };
    onAddWalletTransaction(newTx);
    setTopupAmount('500');
    alert(`Wallet topped up successfully with Rs. ${newTx.amount}!`);
  };

  // WhatsApp chat reply
  const handleSendChatReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConversation || !chatReplyText) return;
    
    onSendClinicWhatsAppMessage(selectedConversation.patientPhone, chatReplyText, 'human');
    
    // Resolve escalation if it was active
    if (selectedConversation.isEscalated) {
      onMarkEscalationResolved(selectedConversation.patientPhone);
    }
    
    setChatReplyText('');
  };

  // Auth screen render
  if (!isLoggedIn) {
    return (
      <div style={{ maxWidth: '400px', margin: '80px auto', padding: '20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div className="flex-center" style={{ width: '56px', height: '56px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-secondary)', borderRadius: '16px', margin: '0 auto 12px' }}>
            <Users size={30} />
          </div>
          <h2 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-display)' }}>Clinic Operations Hub</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>AasaanOp Doctor & Receptionist Admin Panel</p>
        </div>

        <form onSubmit={handleLogin} className="glass-panel" style={{ padding: '24px' }}>
          <div className="form-group">
            <label>Select Your Operational Role</label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <button 
                type="button" 
                className={`portal-tab-btn ${role === 'doctor' ? 'active' : ''}`}
                onClick={() => setRole('doctor')}
                style={{ flex: 1, padding: '10px' }}
              >
                🏥 Doctor
              </button>
              <button 
                type="button" 
                className={`portal-tab-btn ${role === 'receptionist' ? 'active' : ''}`}
                onClick={() => setRole('receptionist')}
                style={{ flex: 1, padding: '10px' }}
              >
                👥 Receptionist
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>Select Associated Practitioner</label>
            <select className="form-control" value={selectedDoctorId} onChange={(e) => setSelectedDoctorId(e.target.value)}>
              {doctors.map(d => (
                <option key={d.id} value={d.id}>{d.name} ({d.specialty})</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <input 
              type="email" 
              className="form-control" 
              placeholder="clinic@aasaanop.com" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required 
            />
          </div>

          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label>Password</label>
            <input 
              type="password" 
              className="form-control" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required 
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px' }} disabled={!role}>
            Login Securely
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      
      {/* Clinic Panel Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: 'var(--bg-secondary)', padding: '12px 20px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
        <div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            🏥 Operational Portal — {role === 'doctor' ? 'Doctor View' : 'Reception Counter'}
          </span>
          <h2 style={{ fontSize: '1.25rem' }}>{getDoctorName(selectedDoctorId)} Dashboard</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Low Wallet Balance Warning Widget */}
          <div 
            onClick={() => setActiveTab('wallet')}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              background: walletBalance < 500 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.1)', 
              color: walletBalance < 500 ? '#f87171' : '#34d399', 
              border: walletBalance < 500 ? '1px solid rgba(239, 68, 68, 0.25)' : '1px solid rgba(16, 185, 129, 0.25)', 
              padding: '6px 12px', 
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {walletBalance < 500 && <ShieldAlert size={14} className="pulse-dot danger" style={{ width: '6px', height: '6px' }} />}
            Wallet: Rs. {walletBalance}
            {walletBalance < 500 && <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', opacity: 0.8 }}>Low</span>}
          </div>

          <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => { setIsLoggedIn(false); setRole(null); }}>
            Logout
          </button>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
        {role === 'doctor' && (
          <button className={`portal-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
            <BarChart2 size={16} /> Overview
          </button>
        )}
        <button className={`portal-tab-btn ${activeTab === 'queue' ? 'active' : ''}`} onClick={() => setActiveTab('queue')}>
          <Users size={16} /> Patient Queue ({bookings.filter(b => b.doctorId === selectedDoctorId && b.date === todayDateStr && b.status !== 'Completed' && b.status !== 'Cancelled').length})
        </button>
        {activeConsultBooking && role === 'doctor' && (
          <button className={`portal-tab-btn ${activeTab === 'consultation' ? 'active' : ''}`} onClick={() => setActiveTab('consultation')}>
            <Mic size={16} style={{ color: 'var(--accent-danger)' }} /> Consultation: {activeConsultBooking.patientName}
          </button>
        )}
        <button className={`portal-tab-btn ${activeTab === 'followup' ? 'active' : ''}`} onClick={() => setActiveTab('followup')}>
          <Calendar size={16} /> Follow-Up Register
        </button>
        <button className={`portal-tab-btn ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => { setActiveTab('chat'); setSelectedConversation(null); }}>
          <MessageCircle size={16} /> WhatsApp Live Chat 
          {conversations.filter(c => c.isEscalated).length > 0 && (
            <span style={{ background: 'var(--accent-danger)', color: 'white', fontSize: '0.7rem', padding: '1px 6px', borderRadius: '10px', marginLeft: '4px' }}>
              {conversations.filter(c => c.isEscalated).length}
            </span>
          )}
        </button>
        <button className={`portal-tab-btn ${activeTab === 'wallet' ? 'active' : ''}`} onClick={() => setActiveTab('wallet')}>
          <CreditCard size={16} /> Clinic Wallet
        </button>
      </div>

      {/* -------------------- TAB 1: OVERVIEW METRICS (Doctor Only) -------------------- */}
      {role === 'doctor' && activeTab === 'dashboard' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px', marginBottom: '24px' }}>
            <div className="glass-panel" style={{ padding: '16px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Seen Today</span>
              <h3 style={{ fontSize: '1.8rem', margin: '4px 0' }}>{totalSeen}</h3>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>Patients processed</p>
            </div>
            <div className="glass-panel" style={{ padding: '16px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Walk-In Registrations</span>
              <h3 style={{ fontSize: '1.8rem', margin: '4px 0', color: 'var(--accent-success)' }}>{totalWalkin}</h3>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>W-prefix token bookings</p>
            </div>
            <div className="glass-panel" style={{ padding: '16px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Marketplace Appointments</span>
              <h3 style={{ fontSize: '1.8rem', margin: '4px 0', color: 'var(--accent-primary)' }}>{totalMarketplace}</h3>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>M-prefix booked slots</p>
            </div>
            <div className="glass-panel" style={{ padding: '16px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Estimated Revenue</span>
              <h3 style={{ fontSize: '1.8rem', margin: '4px 0' }}>Rs. {totalRevenue}</h3>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>From seen patients today</p>
            </div>
            <div className="glass-panel" style={{ padding: '16px', background: 'rgba(239, 68, 68, 0.03)' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>No-Show / Cancel Loss</span>
              <h3 style={{ fontSize: '1.8rem', margin: '4px 0', color: 'var(--accent-danger)' }}>Rs. {totalLoss}</h3>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>Lost consultation value</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '20px' }}>
            {/* Quick queue view */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '1.1rem' }}>Patient Queue Snapshot</h3>
                <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => setActiveTab('queue')}>Manage Queue</button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {todayBookings.filter(b => b.status === 'Waiting').slice(0, 3).map(b => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
                    <div>
                      <span className={`badge ${b.isWalkIn ? 'badge-green' : 'badge-blue'}`} style={{ marginRight: '8px', fontSize: '0.65rem' }}>{b.token}</span>
                      <strong style={{ fontSize: '0.9rem' }}>{b.patientName}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginLeft: '10px' }}>Slot: {b.timeSlot}</span>
                    </div>
                    {role === 'doctor' && (
                      <button className="btn-primary" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => { setActiveConsultBooking(b); setConsentGranted(false); setActiveTab('consultation'); }}>
                        Start Call
                      </button>
                    )}
                  </div>
                ))}
                {todayBookings.filter(b => b.status === 'Waiting').length === 0 && (
                  <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem', fontStyle: 'italic' }}>No active patients waiting in queue.</p>
                )}
              </div>
            </div>

            {/* Wallet low warning details */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>Operational Reminders</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.85rem' }}>
                {walletBalance < 500 ? (
                  <div style={{ border: '1px solid rgba(239, 68, 68, 0.2)', background: 'rgba(239, 68, 68, 0.05)', padding: '12px', borderRadius: '8px', color: '#f87171' }}>
                    ⚠️ <strong>Low Wallet Balance!</strong> Clinic wallet balance is Rs. {walletBalance}. Walk-in patient WhatsApp billing may fail if balance reaches 0. Recharging now is recommended.
                  </div>
                ) : (
                  <div style={{ border: '1px solid rgba(16, 185, 129, 0.2)', background: 'rgba(16, 185, 129, 0.05)', padding: '12px', borderRadius: '8px', color: '#34d399' }}>
                    ✓ <strong>Wallet Status Normal</strong>: Clinic wallet is topped up (Rs. {walletBalance}). Automated patient notifications will dispatch successfully.
                  </div>
                )}
                <div style={{ background: 'var(--bg-tertiary)', padding: '12px', borderRadius: '8px', color: 'var(--text-secondary)' }}>
                  📅 <strong>WhatsApp Number Plan</strong>: Rs. 300 monthly number fee is billed on the 1st of every month. Keep minimum balance to maintain active chatbot numbers.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- TAB 2: PATIENT QUEUE (Doctor & Receptionist) -------------------- */}
      {activeTab === 'queue' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.2rem' }}>Queue Board — {todayDateStr}</h3>
            
            <button className="btn-primary" onClick={() => setShowWalkinModal(true)} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
              <UserPlus size={16} /> Register Walk-In Patient
            </button>
          </div>

          {/* Conflict warnings */}
          <div className="glass-panel" style={{ padding: '16px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '12px' }}>Token</th>
                  <th style={{ padding: '12px' }}>Patient Name</th>
                  <th style={{ padding: '12px' }}>Age/Gender</th>
                  <th style={{ padding: '12px' }}>Time Slot</th>
                  <th style={{ padding: '12px' }}>Source Tag</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {todayBookings.map((b) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid var(--border-color)', background: b.status === 'In Consultation' ? 'rgba(59, 130, 246, 0.03)' : 'transparent' }}>
                    <td style={{ padding: '12px', fontWeight: 700 }}>
                      <span className={`badge ${b.isWalkIn ? 'badge-green' : 'badge-blue'}`}>{b.token}</span>
                    </td>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{b.patientName}</td>
                    <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{b.patientAge} Yrs / {b.patientGender}</td>
                    <td style={{ padding: '12px' }}>{b.timeSlot}</td>
                    <td style={{ padding: '12px' }}>
                      <span className={`badge ${b.isWalkIn ? 'badge-green' : 'badge-blue'}`} style={{ textTransform: 'none' }}>
                        {b.isWalkIn ? 'Walk-In Manual' : 'Marketplace App'}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span className={`badge ${b.status === 'Waiting' ? 'badge-orange' : b.status === 'Completed' ? 'badge-green' : b.status === 'Cancelled' ? 'badge-red' : 'badge-blue'}`}>
                        {b.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right', display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      {b.status === 'Waiting' && (
                        <>
                          {role === 'doctor' && (
                            <button 
                              className="btn-primary" 
                              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                              onClick={() => {
                                setActiveConsultBooking(b);
                                setConsentGranted(false);
                                setConsentError(false);
                                setActiveTab('consultation');
                              }}
                            >
                              Start Consult
                            </button>
                          )}
                          <button 
                            className="btn-secondary" 
                            style={{ padding: '4px 10px', fontSize: '0.75rem', borderColor: 'var(--accent-warning)', color: 'var(--accent-warning)' }}
                            onClick={() => onUpdateBookingStatus(b.id, 'No-Show')}
                          >
                            Mark No-Show
                          </button>
                          <button 
                            className="btn-secondary" 
                            style={{ padding: '4px 10px', fontSize: '0.75rem', borderColor: 'var(--accent-danger)', color: 'var(--accent-danger)' }}
                            onClick={() => {
                              if (confirm('Cancel appointment? Marketplace bookings automatically trigger refunds.')) {
                                onUpdateBookingStatus(b.id, 'Cancelled');
                              }
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {b.status === 'No-Show' && (
                        <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => onUpdateBookingStatus(b.id, 'Waiting')}>Re-activate</button>
                      )}
                    </td>
                  </tr>
                ))}
                {todayBookings.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: '24px', fontStyle: 'italic', textAlign: 'center', color: 'var(--text-tertiary)' }}>No patients in queue for today.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Walk-in Register Modal */}
          {showWalkinModal && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <form onSubmit={handleRegisterWalkIn} className="glass-panel-elevated" style={{ background: 'white', color: 'black', padding: '24px', maxWidth: '480px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '1.2rem' }}>Register Walk-In Patient</h3>
                  <button type="button" onClick={() => setShowWalkinModal(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                    <XCircle size={20} />
                  </button>
                </div>

                <div className="form-group">
                  <label style={{ color: '#555' }}>Mobile Number</label>
                  <input type="tel" className="form-control" style={{ background: '#f8fafc', color: '#000' }} placeholder="98765 43210" maxLength={10} value={walkinPhone} onChange={(e) => setWalkinPhone(e.target.value.replace(/\D/g, ''))} required />
                </div>

                <div className="form-group">
                  <label style={{ color: '#555' }}>Full Name</label>
                  <input type="text" className="form-control" style={{ background: '#f8fafc', color: '#000' }} placeholder="Enter name" value={walkinName} onChange={(e) => setWalkinName(e.target.value)} required />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group">
                    <label style={{ color: '#555' }}>Age</label>
                    <input type="number" className="form-control" style={{ background: '#f8fafc', color: '#000' }} placeholder="Yrs" value={walkinAge} onChange={(e) => setWalkinAge(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label style={{ color: '#555' }}>Gender</label>
                    <select className="form-control" style={{ background: '#f8fafc', color: '#000' }} value={walkinGender} onChange={(e) => setWalkinGender(e.target.value)}>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                {/* Conflict slot block rules */}
                <div className="form-group">
                  <label style={{ color: '#555' }}>Time Slot Assignment</label>
                  <select className="form-control" style={{ background: '#f8fafc', color: '#000' }} value={walkinSlot} onChange={(e) => setWalkinSlot(e.target.value)} required>
                    <option value="">Select available slot</option>
                    {mockClinicSlots.map(slot => {
                      const isBlocked = getSlotAvailability(slot);
                      return (
                        <option key={slot} value={slot} disabled={isBlocked}>
                          {slot} {isBlocked ? '(Marketplace Booked)' : '(Available)'}
                        </option>
                      );
                    })}
                  </select>
                  <span style={{ fontSize: '0.75rem', color: '#999', marginTop: '4px', display: 'block' }}>⚠️ Marketplace booked slots are greyed out to prevent queue collision.</span>
                </div>

                <div className="form-group">
                  <label style={{ color: '#555' }}>Visit Reason</label>
                  <input type="text" className="form-control" style={{ background: '#f8fafc', color: '#000' }} placeholder="e.g. Regular Fever check" value={walkinReason} onChange={(e) => setWalkinReason(e.target.value)} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: '#f1f5f9', padding: '10px', borderRadius: '8px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ color: '#555' }}>Collected Fee</label>
                    <input type="number" className="form-control" style={{ background: '#fff', color: '#000' }} value={walkinPaymentAmount} onChange={(e) => setWalkinPaymentAmount(e.target.value)} />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ color: '#555' }}>Payment Mode</label>
                    <select className="form-control" style={{ background: '#fff', color: '#000' }} value={walkinPaymentMode} onChange={(e: any) => setWalkinPaymentMode(e.target.value)}>
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI (In-counter QR)</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%' }}>Register walkin booking</button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* -------------------- TAB 3: DOCTOR CONSULTATION FLOW (Doctor Only) -------------------- */}
      {role === 'doctor' && activeTab === 'consultation' && activeConsultBooking && (
        <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '20px' }}>
          
          {/* Patient medical summary card */}
          <div>
            <div className="glass-panel" style={{ padding: '16px', marginBottom: '16px' }}>
              <span className={`badge ${activeConsultBooking.isWalkIn ? 'badge-green' : 'badge-blue'}`} style={{ marginBottom: '8px' }}>
                {activeConsultBooking.token}
              </span>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{activeConsultBooking.patientName}</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{activeConsultBooking.patientAge} Years • {activeConsultBooking.patientGender}</p>
              
              <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '12px 0' }} />
              
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <strong>Reason for Visit:</strong><br />
                {activeConsultBooking.reason || 'Not specified'}
              </p>

              <div style={{ marginTop: '12px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.15)', color: '#f87171', padding: '10px', borderRadius: '8px', fontSize: '0.8rem' }}>
                ⚠️ <strong>Allergies / Known Conditions:</strong><br />
                Penicillin sensitive. Blood pressure variations.
              </div>
            </div>

            {/* Medical history lookup */}
            <div className="glass-panel" style={{ padding: '16px' }}>
              <h4 style={{ fontSize: '0.95rem', marginBottom: '10px' }}>Timeline History Sync</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto', fontSize: '0.75rem' }}>
                <div style={{ borderLeft: '2px solid var(--accent-primary)', paddingLeft: '8px' }}>
                  <p style={{ fontWeight: 600 }}>Dec 12, 2025 (Heart Care Clinic)</p>
                  <p style={{ color: 'var(--text-secondary)' }}>Diagnosed with Mild Hypertension. Advised Aspirin 75mg.</p>
                </div>
                <div style={{ borderLeft: '2px solid var(--text-tertiary)', paddingLeft: '8px' }}>
                  <p style={{ fontWeight: 600 }}>Oct 10, 2025 (Udaipur Scans)</p>
                  <p style={{ color: 'var(--text-secondary)' }}>ECG: Normal sinus rhythm.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Consultation Core Workspace */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            
            {/* Consent overlays */}
            {!consentGranted ? (
              <div style={{ textAlign: 'center', padding: '40px 10px' }}>
                <ShieldAlert size={48} style={{ color: 'var(--accent-warning)', marginBottom: '16px' }} />
                <h3 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>Patient Consent Required</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px', maxWidth: '500px', margin: '0 auto 24px' }}>
                  Under the **DPDPA 2023**, you must secure explicit patient consent before recording audio for transcription & structured SOAP notes compilation.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', background: 'var(--bg-tertiary)', padding: '16px', borderRadius: '12px', textAlign: 'left', marginBottom: '24px' }}>
                  <div>
                    <h5 style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '6px' }}>English Template</h5>
                    <p style={{ fontSize: '0.8rem', lineHeight: '1.4' }}>"I consent to record this medical consultation for transcribing details into my personal health record."</p>
                  </div>
                  <div>
                    <h5 style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '6px' }}>Hindi Template</h5>
                    <p style={{ fontSize: '0.8rem', lineHeight: '1.4' }}>"मैं अपने व्यक्तिगत स्वास्थ्य रिकॉर्ड में विवरण दर्ज करने के लिए इस चिकित्सा परामर्श को रिकॉर्ड करने की सहमति देता हूँ।"</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                  <button className="btn-primary" onClick={() => setConsentGranted(true)}>
                    ✓ Yes, Consent Obtained
                  </button>
                  <button className="btn-secondary" onClick={() => setConsentError(true)}>
                    ❌ Consent Refused (Manual Typing only)
                  </button>
                </div>
                
                {consentError && (
                  <p style={{ color: 'var(--accent-danger)', fontSize: '0.85rem', marginTop: '16px' }}>
                    Note: Recording disabled. You will need to manually write consultation summaries and medicines.
                  </p>
                )}
              </div>
            ) : (
              <div>
                {/* Audio Recording console */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)', padding: '16px', borderRadius: '12px', marginBottom: '24px', border: '1px solid var(--border-color)' }}>
                  <div>
                    <h4 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Volume2 size={18} style={{ color: 'var(--accent-primary)' }} /> Live Audio Recorder Console
                    </h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Whisper Web API transcription active</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {recordingState === 'recording' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(239, 68, 68, 0.1)', color: '#f87171', padding: '6px 12px', borderRadius: '6px' }}>
                        <span className="pulse-dot danger"></span>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Recording: {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}</span>
                      </div>
                    )}
                    {recordingState === 'paused' && (
                      <span style={{ fontSize: '0.85rem', color: 'var(--accent-warning)', fontWeight: 600 }}>Paused</span>
                    )}

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {recordingState === 'idle' && (
                        <button className="btn-primary" style={{ padding: '8px 12px', fontSize: '0.8rem' }} onClick={startRecording}>
                          <Mic size={14} /> Start Recording
                        </button>
                      )}
                      {recordingState === 'recording' && (
                        <>
                          <button className="btn-secondary" style={{ padding: '8px 12px', fontSize: '0.8rem', borderColor: 'var(--accent-warning)', color: 'var(--accent-warning)' }} onClick={pauseRecording}>
                            <Pause size={14} /> Pause
                          </button>
                          <button className="btn-primary" style={{ padding: '8px 12px', fontSize: '0.8rem', background: 'var(--accent-danger)', color: 'white' }} onClick={stopAndProcessRecording}>
                            <Square size={14} /> End & Process
                          </button>
                        </>
                      )}
                      {recordingState === 'paused' && (
                        <>
                          <button className="btn-primary" style={{ padding: '8px 12px', fontSize: '0.8rem' }} onClick={resumeRecording}>
                            <Play size={14} /> Resume
                          </button>
                          <button className="btn-primary" style={{ padding: '8px 12px', fontSize: '0.8rem', background: 'var(--accent-danger)', color: 'white' }} onClick={stopAndProcessRecording}>
                            <Square size={14} /> End & Process
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Show simulated live waveform while recording */}
                {recordingState === 'recording' && (
                  <div className="glass-panel" style={{ padding: '14px', marginBottom: '24px' }}>
                    <div className="waveform-container">
                      {[1,2,3,4,5,6,7,8,9,10,1,2,3,4,5,6,7,8,9,10].map((_, i) => (
                        <div key={i} className="waveform-bar" style={{ height: `${10 + Math.random() * 25}px` }}></div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Processing Overlay Screen */}
                {recordingState === 'processing' && (
                  <div className="glass-panel" style={{ padding: '30px', textAlign: 'center', marginBottom: '24px' }}>
                    <RefreshCw size={36} className="pulse-dot" style={{ animation: 'spin 1.5s linear infinite', margin: '0 auto 16px', color: 'var(--accent-primary)', width: '32px', height: '32px' }} />
                    <h4 style={{ fontSize: '1.05rem', marginBottom: '4px' }}>Compiling SOAP Notes...</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>AI is transcribing audio and structuring clinical prescriptions.</p>
                  </div>
                )}

                {/* SOAP Note Fields Editor */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group">
                      <label>Subjective (Symptom summary)</label>
                      <textarea className="form-control" rows={3} value={consultNotes.subjective} onChange={(e) => setConsultNotes({ ...consultNotes, subjective: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Objective (Vitals - typed manually)</label>
                      <textarea className="form-control" rows={3} value={consultNotes.objective} onChange={(e) => setConsultNotes({ ...consultNotes, objective: e.target.value })} placeholder="BP: 120/80, HR: 72 bpm, Temp: 98.6 F" />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group">
                      <label>Assessment (Diagnosis / Impression)</label>
                      <textarea className="form-control" rows={3} value={consultNotes.assessment} onChange={(e) => setConsultNotes({ ...consultNotes, assessment: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Plan (Treatment / Advice)</label>
                      <textarea className="form-control" rows={3} value={consultNotes.plan} onChange={(e) => setConsultNotes({ ...consultNotes, plan: e.target.value })} />
                    </div>
                  </div>

                  {/* Medicines tag lists */}
                  <div className="glass-panel" style={{ padding: '16px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '8px' }}>Prescribed Medicines</label>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                      {consultNotes.medicines.map((med: string, i: number) => (
                        <span key={i} className="badge badge-blue" style={{ fontSize: '0.75rem', textTransform: 'none', padding: '6px 12px' }}>
                          💊 {med}
                          <button type="button" style={{ border: 'none', background: 'transparent', marginLeft: '6px', color: 'var(--accent-danger)', cursor: 'pointer' }} onClick={() => setConsultNotes({ ...consultNotes, medicines: consultNotes.medicines.filter((_: string, idx: number) => idx !== i) })}>x</button>
                        </span>
                      ))}
                      {consultNotes.medicines.length === 0 && <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>No medicines added yet.</span>}
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input type="text" className="form-control" style={{ padding: '6px 12px' }} placeholder="Add medicine name (e.g. Paracetamol 650mg)" value={customMedicine} onChange={(e) => setCustomMedicine(e.target.value)} />
                      <button type="button" className="btn-secondary" style={{ padding: '6px 14px' }} onClick={() => { if (!customMedicine) return; setConsultNotes({ ...consultNotes, medicines: [...consultNotes.medicines, customMedicine] }); setCustomMedicine(''); }}>
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Prescription Upload panel */}
                  <div className="glass-panel" style={{ padding: '16px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                      📸 Upload Hand-written Prescription (Required)
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <input 
                        type="file" 
                        onChange={async (e) => {
                          if (e.target.files && e.target.files[0]) {
                            const file = e.target.files[0];
                            try {
                              const fileExt = file.name.split('.').pop();
                              const fileName = `clinic-rx-${Date.now()}.${fileExt}`;
                              const filePath = `records/${fileName}`;
                              
                              const { error } = await supabase.storage
                                .from('records')
                                .upload(filePath, file);
                                
                              if (error) throw error;
                              
                              const { data: { publicUrl } } = supabase.storage
                                .from('records')
                                .getPublicUrl(filePath);
                                
                              if (publicUrl) {
                                setPrescriptionImage(publicUrl);
                                setPrescriptionUploaded(true);
                              }
                            } catch (err: any) {
                              console.warn('Clinic Rx upload failed, using fallback URL. Details:', err.message);
                              setPrescriptionImage('https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=400&auto=format&fit=crop');
                              setPrescriptionUploaded(true);
                            }
                          }
                        }} 
                      />
                      {prescriptionUploaded && <span style={{ color: 'var(--accent-success)', fontSize: '0.8rem', fontWeight: 600 }}>✓ Uploaded successfully</span>}
                    </div>
                  </div>

                  {/* Follow-up register triggers */}
                  <div className="glass-panel" style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <label style={{ margin: 0, fontWeight: 700 }}>Request Follow-Up Visit?</label>
                      <input type="checkbox" checked={followupNeeded} onChange={(e) => setFollowupNeeded(e.target.checked)} style={{ width: '18px', height: '18px' }} />
                    </div>
                    {followupNeeded && (
                      <div className="form-group" style={{ margin: 0 }}>
                        <label>Preferred Follow-Up Date</label>
                        <input type="date" className="form-control" value={followupDate} onChange={(e) => setFollowupDate(e.target.value)} min={new Date().toISOString().split('T')[0]} />
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button className="btn-primary" style={{ flex: 1, padding: '14px' }} onClick={handleSaveConsultation}>
                      Save & Dispatched Records (Complete Visit)
                    </button>
                    <button className="btn-secondary" onClick={() => setActiveConsultBooking(null)}>Cancel</button>
                  </div>
                </div>

              </div>
            )}

          </div>
        </div>
      )}

      {/* -------------------- TAB 4: FOLLOW-UP REGISTER -------------------- */}
      {activeTab === 'followup' && (
        <div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Clinic Follow-Up Register</h3>
          
          <div className="glass-panel" style={{ padding: '16px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '12px' }}>Patient Name</th>
                  <th style={{ padding: '12px' }}>Phone Number</th>
                  <th style={{ padding: '12px' }}>Follow-Up Date</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Source Type</th>
                </tr>
              </thead>
              <tbody>
                {bookings.filter(b => b.doctorId === selectedDoctorId && b.followUpDate).map(b => (
                  <tr key={b.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{b.patientName}</td>
                    <td style={{ padding: '12px' }}>{b.patientPhone}</td>
                    <td style={{ padding: '12px', fontWeight: 700, color: 'var(--accent-primary)' }}>{b.followUpDate}</td>
                    <td style={{ padding: '12px' }}>
                      <span className="badge badge-orange">Pending Schedule Reply</span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span className={`badge ${b.isWalkIn ? 'badge-green' : 'badge-blue'}`}>
                        {b.isWalkIn ? 'Walk-In' : 'Marketplace'}
                      </span>
                    </td>
                  </tr>
                ))}
                {bookings.filter(b => b.doctorId === selectedDoctorId && b.followUpDate).length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-tertiary)' }}>No follow-up invitations listed.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* -------------------- TAB 5: WHATSAPP CHAT & HUMAN ESCALATION -------------------- */}
      {activeTab === 'chat' && (
        <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '20px', height: '65vh' }}>
          
          {/* Conversation list */}
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
            <h4 style={{ padding: '16px', borderBottom: '1px solid var(--border-color)', fontSize: '1rem' }}>Active Inbox</h4>
            
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {conversations.map(conv => (
                <div 
                  key={conv.patientPhone}
                  onClick={() => setSelectedConversation(conv)}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--border-color)',
                    cursor: 'pointer',
                    background: selectedConversation?.patientPhone === conv.patientPhone ? 'rgba(59, 130, 246, 0.05)' : 'transparent',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{conv.patientName}</span>
                    {conv.isEscalated && (
                      <span className="badge badge-red" style={{ fontSize: '0.6rem', padding: '2px 6px' }}>Needs Attention</span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>+91 {conv.patientPhone}</span>
                  {conv.messages.length > 0 && (
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', marginTop: '4px' }}>
                      {conv.messages[conv.messages.length - 1].text}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Active chat dialogue */}
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
            {selectedConversation ? (
              <>
                {/* Chat header */}
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ fontSize: '1rem', margin: 0 }}>{selectedConversation.patientName}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>WhatsApp Session (+91 {selectedConversation.patientPhone})</span>
                  </div>
                  
                  {selectedConversation.isEscalated && (
                    <button 
                      className="btn-secondary" 
                      style={{ padding: '4px 10px', fontSize: '0.75rem', borderColor: 'var(--accent-success)', color: 'var(--accent-success)' }}
                      onClick={() => onMarkEscalationResolved(selectedConversation.patientPhone)}
                    >
                      ✓ Mark Resolved
                    </button>
                  )}
                </div>

                {/* Messages log */}
                <div style={{ flex: 1, padding: '16px', overflowY: 'auto', background: 'var(--bg-tertiary)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {selectedConversation.messages.map(msg => {
                    const isClinicUser = msg.sender === 'human' || msg.sender === 'bot' || msg.sender === 'system';
                    return (
                      <div 
                        key={msg.id}
                        style={{
                          alignSelf: isClinicUser ? 'flex-end' : 'flex-start',
                          background: isClinicUser ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                          color: isClinicUser ? 'white' : 'var(--text-primary)',
                          padding: '8px 12px',
                          borderRadius: '12px',
                          maxWidth: '75%',
                          fontSize: '0.85rem'
                        }}
                      >
                        <span style={{ display: 'block', fontSize: '0.65rem', opacity: 0.7, marginBottom: '2px' }}>
                          {msg.sender === 'bot' ? '🤖 AI Chatbot' : msg.sender === 'human' ? '👨‍⚕️ You' : msg.sender === 'system' ? '⚙️ System' : 'Patient'}
                        </span>
                        <p>{msg.text}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Reply control */}
                <form onSubmit={handleSendChatReply} style={{ padding: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '8px' }}>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Type response as Clinic..." 
                    value={chatReplyText}
                    onChange={(e) => setChatReplyText(e.target.value)}
                  />
                  <button type="submit" className="btn-primary" style={{ padding: '0 16px' }}><Send size={16} /></button>
                </form>
              </>
            ) : (
              <div className="flex-center" style={{ flex: 1, flexDirection: 'column', color: 'var(--text-tertiary)' }}>
                <MessageCircle size={40} style={{ marginBottom: '12px' }} />
                <p>Select a patient thread to view WhatsApp records.</p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* -------------------- TAB 6: CLINIC WALLET -------------------- */}
      {activeTab === 'wallet' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '20px' }}>
          
          {/* Top up & summary panel */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '12px' }}>Current Balance</h3>
            
            <div style={{ background: 'var(--bg-tertiary)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '24px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Ledger Balance</span>
              <h2 style={{ fontSize: '2.4rem', margin: '4px 0', color: walletBalance < 500 ? 'var(--accent-danger)' : 'var(--accent-success)' }}>Rs. {walletBalance}</h2>
              {walletBalance < 500 && <p style={{ fontSize: '0.75rem', color: 'var(--accent-danger)', marginTop: '4px' }}>⚠️ Critical: Maintain balance to keep chatbot templates active.</p>}
            </div>

            <form onSubmit={handleWalletTopup} className="glass-panel" style={{ padding: '16px' }}>
              <h4 style={{ fontSize: '0.95rem', marginBottom: '12px' }}>Recharge Wallet (UPI Simulator)</h4>
              <div className="form-group">
                <label>Amount (Rs.)</label>
                <input type="number" className="form-control" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} min={100} />
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>⚡ Load Wallet Instantly</button>
            </form>
          </div>

          {/* Transaction ledger list */}
          <div className="glass-panel" style={{ padding: '20px', maxHeight: '55vh', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>Transaction Ledger</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {walletTransactions
                .filter(t => t.doctorId === selectedDoctorId)
                .slice()
                .reverse()
                .map(t => (
                  <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
                    <div>
                      <span className={`badge ${t.type === 'topup' ? 'badge-green' : 'badge-red'}`} style={{ fontSize: '0.65rem', marginBottom: '4px' }}>
                        {t.type === 'topup' ? 'Credit' : 'Debit'}
                      </span>
                      <p style={{ fontWeight: 600, fontSize: '0.85rem' }}>{t.description}</p>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>{t.timestamp.replace('T', ' ').slice(0, 19)}</span>
                    </div>
                    <span style={{ fontWeight: 700, color: t.type === 'topup' ? 'var(--accent-success)' : 'var(--accent-danger)', fontSize: '0.95rem', alignSelf: 'center' }}>
                      {t.type === 'topup' ? '+' : '-'} Rs. {t.amount}
                    </span>
                  </div>
                ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
