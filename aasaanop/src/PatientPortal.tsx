import React, { useState } from 'react';
import { 
  Search, Calendar, MapPin, FileText, ShoppingBag, Truck, CheckCircle2, 
  Star, ArrowLeft, Shield, Upload, Share2, 
  Activity, X, CalendarPlus
} from 'lucide-react';
import { Doctor, Booking, DiagnosticBooking, MedicineOrder, Review, LabPartner } from './types';
import { supabase } from './supabaseClient';
import { sendSMSOTP, verifySMSOTP } from './services/notificationService';

interface PatientPortalProps {
  doctors: Doctor[];
  bookings: Booking[];
  diagnostics: DiagnosticBooking[];
  medicineOrders: MedicineOrder[];
  reviews: Review[];
  onAddBooking: (b: Booking) => void;
  onCancelBooking: (id: string, refundRate: number) => void;
  onAddDiagnostic: (b: DiagnosticBooking) => void;
  onAddMedicineOrder: (o: MedicineOrder) => void;
  onAddReview: (r: Review) => void;
  patientPhone: string;
  setPatientPhone: (p: string) => void;
  patientName: string;
  setPatientName: (n: string) => void;
  patientAge: string;
  setPatientAge: (a: string) => void;
  patientGender: string;
  setPatientGender: (g: string) => void;
  patientLanguage: 'English' | 'Hindi';
  setPatientLanguage: (l: 'English' | 'Hindi') => void;
  onSendChatMessage: (txt: string) => void;
  chatMessages: any[];
}

// Mock diagnostic labs
const LABS: LabPartner[] = [
  {
    id: 'lab-1',
    name: 'Max Labs & Diagnostics',
    address: 'Udaipur Sector 4',
    rating: 4.8,
    turnaroundTime: '12-24 Hours',
    tier: 1,
    homeCollectionAvailable: true,
    homeCollectionFee: 100,
    tests: [
      { id: 't-1', name: 'Complete Blood Count (CBC)', category: 'Blood Tests', price: 299 },
      { id: 't-2', name: 'Lipid Profile', category: 'Blood Tests', price: 499 },
      { id: 't-3', name: 'HbA1c (Diabetes)', category: 'Blood Tests', price: 399 },
      { id: 't-4', name: 'Thyroid Profile (T3, T4, TSH)', category: 'Hormone Tests', price: 599 }
    ]
  },
  {
    id: 'lab-2',
    name: 'Shree Krishna X-Ray & MRI',
    address: 'Shastri Circle, Udaipur',
    rating: 4.5,
    turnaroundTime: '24-48 Hours',
    tier: 2,
    homeCollectionAvailable: false,
    homeCollectionFee: 0,
    tests: [
      { id: 't-5', name: 'Chest X-Ray', category: 'Radiology', price: 350 },
      { id: 't-6', name: 'Brain MRI', category: 'Radiology', price: 3500 },
      { id: 't-7', name: 'Abdominal Ultrasound', category: 'Radiology', price: 800 }
    ]
  }
];

// Mock medicine list
const MEDICINES = [
  { id: 'm-1', name: 'Paracetamol 650mg (Dolo)', price: 30, category: 'Fever & Pain' },
  { id: 'm-2', name: 'Amoxicillin 500mg (Antibiotic)', price: 120, category: 'Infections' },
  { id: 'm-3', name: 'Metformin 500mg (Diabetes)', price: 45, category: 'Diabetes' },
  { id: 'm-4', name: 'Atorvastatin 10mg (Cholesterol)', price: 85, category: 'Heart' },
  { id: 'm-5', name: 'Pantocid 40mg (Gas & Acidity)', price: 60, category: 'Digestive' }
];

export const PatientPortal: React.FC<PatientPortalProps> = ({
  doctors, bookings, diagnostics, reviews,
  onAddBooking, onCancelBooking, onAddDiagnostic, onAddMedicineOrder, onAddReview,
  patientPhone, setPatientPhone, patientName, setPatientName,
  patientAge, setPatientAge, patientGender, setPatientGender,
  patientLanguage, setPatientLanguage, onSendChatMessage, chatMessages
}) => {
  // Navigation: 'login' | 'dashboard' | 'doctor-profile' | 'book-doctor' | 'diagnostics' | 'medicines' | 'history' | 'my-bookings'
  const [currentScreen, setCurrentScreen] = useState<'login' | 'dashboard' | 'doctor-profile' | 'book-doctor' | 'diagnostics' | 'medicines' | 'history' | 'my-bookings'>('login');
  
  // Login flow states
  const [enteredPhone, setEnteredPhone] = useState(patientPhone || '');
  const [enteredOTP, setEnteredOTP] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [showProfileSetup, setShowProfileSetup] = useState(false);

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');

  // Doctor Detail / Booking states
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedLocationIdx, setSelectedLocationIdx] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [visitReason, setVisitReason] = useState<string>('');
  const [companionSelected, setCompanionSelected] = useState<boolean>(false);
  const [paymentStep, setPaymentStep] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card'>('upi');
  const [bookingConfirmed, setBookingConfirmed] = useState<Booking | null>(null);

  // Diagnostic states
  const [selectedLab, setSelectedLab] = useState<LabPartner | null>(null);
  const [selectedTests, setSelectedTests] = useState<any[]>([]);
  const [homeCollection, setHomeCollection] = useState<boolean>(false);
  const [diagDate, setDiagDate] = useState<string>('');
  const [diagSlot, setDiagSlot] = useState<string>('');
  const [diagStep, setDiagStep] = useState<'labs' | 'tests' | 'checkout' | 'success'>('labs');
  const [diagBookingConfirmed, setDiagBookingConfirmed] = useState<DiagnosticBooking | null>(null);

  // Medicine states
  const [cart, setCart] = useState<{ id: string; name: string; price: number; quantity: number }[]>([]);
  const [deliveryMethod, setDeliveryMethod] = useState<'Standard' | 'Drone'>('Standard');
  const [prescriptionUpload, setPrescriptionUpload] = useState<File | null>(null);
  const [prescriptionUploadUrl, setPrescriptionUploadUrl] = useState<string>('');
  const [medicineStep, setMedicineStep] = useState<'browse' | 'checkout' | 'success'>('browse');
  const [medOrderConfirmed, setMedOrderConfirmed] = useState<MedicineOrder | null>(null);

  // Rating state
  const [ratingToSubmit, setRatingToSubmit] = useState<number>(5);
  const [commentToSubmit, setCommentToSubmit] = useState<string>('');
  const [bookingToRate, setBookingToRate] = useState<Booking | null>(null);

  // Manual medical record upload
  const [manualRecordType, setManualRecordType] = useState<'prescription' | 'report' | 'other'>('prescription');
  const [manualRecordProvider, setManualRecordProvider] = useState('');
  const [manualRecordSummary, setManualRecordSummary] = useState('');
  const [manualUploadSuccess, setManualUploadSuccess] = useState(false);
  const [manualRecordFile, setManualRecordFile] = useState<File | null>(null);

  // WhatsApp Drawer (Right side inside the portal)
  const [chatInput, setChatInput] = useState('');

  // Handle Login submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enteredPhone || enteredPhone.length !== 10) {
      alert(patientLanguage === 'Hindi' ? 'कृपया एक मान्य 10-अंकीय मोबाइल नंबर दर्ज करें' : 'Please enter a valid 10-digit mobile number');
      return;
    }
    
    const res = await sendSMSOTP(enteredPhone);
    if (res.success) {
      setOtpSent(true);
    } else {
      alert(patientLanguage === 'Hindi' ? `OTP भेजने में असमर्थ: ${res.error}` : `Unable to send OTP: ${res.error}`);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const res = await verifySMSOTP(enteredPhone, enteredOTP);
    if (!res.success) {
      alert(patientLanguage === 'Hindi' ? `गलत OTP: ${res.error}` : `Incorrect OTP: ${res.error}`);
      return;
    }
    
    // OTP verified successfully. Now check if patient profile already exists in DB
    const formattedPhone = enteredPhone.startsWith('+') ? enteredPhone : `+91${enteredPhone}`;
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('phone', formattedPhone)
        .maybeSingle();
        
      setPatientPhone(enteredPhone);
      
      if (profile) {
        setPatientName(profile.name || '');
        setPatientAge(profile.age || '');
        setPatientGender(profile.gender || '');
        if (profile.language) {
          setPatientLanguage(profile.language as 'English' | 'Hindi');
        }
        setCurrentScreen('dashboard');
      } else {
        setShowProfileSetup(true);
      }
    } catch (err: any) {
      console.warn('Profile lookup failed. Bypassing to profile setup.', err.message);
      setPatientPhone(enteredPhone);
      setShowProfileSetup(true);
    }
  };

  const handleProfileSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName || !patientAge || !patientGender) {
      alert('Please fill all required fields');
      return;
    }
    
    // Save to profiles database
    try {
      const formattedPhone = patientPhone.startsWith('+') ? patientPhone : `+91${patientPhone}`;
      
      let userId = '';
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        userId = user.id;
      } else {
        // Fallback for mock authentication bypass
        userId = window.crypto.randomUUID ? window.crypto.randomUUID() : 'p-' + Math.floor(Math.random() * 1000000);
      }
      
      await supabase.from('profiles').upsert({
        id: userId,
        phone: formattedPhone,
        name: patientName,
        age: patientAge,
        gender: patientGender,
        language: patientLanguage
      });
    } catch (err: any) {
      console.warn('Failed to save profile database sync. Details:', err.message);
    }
    
    setCurrentScreen('dashboard');
  };

  // Logged-in state safeguard
  const isLoggedIn = patientPhone && patientName;

  // Appointment scheduling time helpers
  const getUpcomingDates = () => {
    const dates = [];
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      // Skip Sundays for clinic bookings
      if (d.getDay() !== 0) {
        dates.push({
          raw: d.toISOString().split('T')[0],
          dayName: weekdays[d.getDay()],
          dayNum: d.getDate(),
          month: d.toLocaleString('en-US', { month: 'short' })
        });
      }
    }
    return dates;
  };

  // Mock time slots
  const mockSlots = [
    { time: '10:00 AM', seatsLeft: 2 },
    { time: '10:30 AM', seatsLeft: 1 },
    { time: '11:00 AM', seatsLeft: 0 }, // Fully booked
    { time: '11:30 AM', seatsLeft: 3 },
    { time: '12:00 PM', seatsLeft: 2 },
    { time: '02:30 PM', seatsLeft: 4 },
    { time: '03:00 PM', seatsLeft: 1 },
    { time: '03:30 PM', seatsLeft: 2 },
    { time: '04:00 PM', seatsLeft: 0 },
    { time: '04:30 PM', seatsLeft: 3 }
  ];

  // Calculate Doctor Platform Fee (4%)
  const handleBookDoctorSubmit = () => {
    if (!selectedDoctor || !selectedDate || !selectedTimeSlot) {
      alert('Please select date and slot');
      return;
    }
    setPaymentStep(true);
  };

  const executePayment = () => {
    if (!selectedDoctor) return;
    const loc = selectedDoctor.locations[selectedLocationIdx];
    const consultFee = loc.fee;
    const companionFee = companionSelected ? 200 : 0;
    const baseFee = consultFee + companionFee;
    const platformFee = Math.round(baseFee * 0.04);
    const totalPayable = baseFee + platformFee;

    const tokenNum = `M-0${bookings.filter(b => b.date === selectedDate && b.isWalkIn === false).length + 1}`;
    
    const newBooking: Booking = {
      id: `AAP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      doctorId: selectedDoctor.id,
      doctorName: selectedDoctor.name,
      facilityName: loc.facilityName,
      address: loc.address,
      date: selectedDate,
      timeSlot: selectedTimeSlot,
      patientName: patientName,
      patientPhone: patientPhone,
      patientAge: patientAge,
      patientGender: patientGender,
      reason: visitReason,
      companionSelected: companionSelected,
      companionFee: companionFee,
      consultationFee: consultFee,
      platformFee: platformFee,
      totalPayable: totalPayable,
      status: 'Waiting',
      token: tokenNum,
      isWalkIn: false
    };

    onAddBooking(newBooking);
    setBookingConfirmed(newBooking);
    setPaymentStep(false);
    // Reset selections
    setSelectedDate('');
    setSelectedTimeSlot('');
    setVisitReason('');
    setCompanionSelected(false);
  };

  // Cancellation and Refund logic per PRD
  const triggerCancel = (booking: Booking) => {
    const timeDiff = new Date(`${booking.date} ${booking.timeSlot}`).getTime() - Date.now();
    const hoursDiff = timeDiff / (1000 * 60 * 60);

    let refundRate = 0;
    let message = '';
    
    if (hoursDiff > 24) {
      refundRate = 1.0; // 100% refund
      message = patientLanguage === 'Hindi' 
        ? 'अपॉइंटमेंट 24 घंटे से पहले रद्द किया जा रहा है। 100% धनवापसी (परामर्श शुल्क + प्लेटफ़ॉर्म शुल्क) प्रदान की जाएगी।'
        : 'Appointment cancelled more than 24 hours before. 100% refund (Consultation + Platform fee) will be initiated.';
    } else if (hoursDiff >= 2) {
      refundRate = 0.5; // 50% refund
      message = patientLanguage === 'Hindi'
        ? 'अपॉइंटमेंट 2 से 24 घंटे के बीच रद्द किया जा रहा है। 50% धनवापसी प्रदान की जाएगी।'
        : 'Appointment cancelled between 2 and 24 hours before. 50% refund will be initiated.';
    } else {
      refundRate = 0; // No refund
      message = patientLanguage === 'Hindi'
        ? 'अपॉइंटमेंट 2 घंटे के भीतर रद्द किया जा रहा है। कोई धनवापसी प्रदान नहीं की जाएगी।'
        : 'Appointment cancelled within 2 hours. No refund will be initiated.';
    }

    if (confirm(message + '\n\nDo you want to proceed?')) {
      onCancelBooking(booking.id, refundRate);
    }
  };

  // Medicine cart helpers
  const addToCart = (med: any) => {
    const existing = cart.find(i => i.id === med.id);
    if (existing) {
      setCart(cart.map(i => i.id === med.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { ...med, quantity: 1 }]);
    }
  };

  const updateCartQuantity = (id: string, q: number) => {
    if (q <= 0) {
      setCart(cart.filter(i => i.id !== id));
    } else {
      setCart(cart.map(i => i.id === id ? { ...i, quantity: q } : i));
    }
  };

  // Confirm Medicine Order with Platform Fee
  const handleMedicineOrderSubmit = () => {
    if (cart.length === 0) return;
    const medTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const platformFee = Math.round(medTotal * 0.04);
    const deliveryFee = deliveryMethod === 'Drone' ? 150 : 30;
    const totalPayable = medTotal + platformFee + deliveryFee;

    const newOrder: MedicineOrder = {
      id: `AAM-${Math.floor(100000 + Math.random() * 900000)}`,
      patientPhone: patientPhone,
      medicines: cart.map(i => ({ name: i.name, quantity: i.quantity, price: i.price })),
      deliveryMethod: deliveryMethod,
      medicineTotal: medTotal,
      platformFee: platformFee,
      deliveryFee: deliveryFee,
      totalPayable: totalPayable,
      status: 'Order Placed',
      pharmacyName: 'Aasaan Partner Pharmacy, Udaipur',
      date: new Date().toISOString().split('T')[0],
      prescriptionImage: prescriptionUploadUrl || ''
    };

    onAddMedicineOrder(newOrder);
    setMedOrderConfirmed(newOrder);
    setCart([]);
    setMedicineStep('success');
    setPrescriptionUploadUrl('');
    setPrescriptionUpload(null);
  };

  // Confirm Diagnostics booking with Platform Fee
  const handleDiagnosticSubmit = () => {
    if (!selectedLab || selectedTests.length === 0 || !diagDate || !diagSlot) return;
    const testFee = selectedTests.reduce((sum, item) => sum + item.price, 0);
    const platformFee = Math.round(testFee * 0.04);
    const homeFee = homeCollection ? selectedLab.homeCollectionFee : 0;
    const totalPayable = testFee + platformFee + homeFee;

    const newDiag: DiagnosticBooking = {
      id: `AAD-${Math.floor(100000 + Math.random() * 900000)}`,
      patientPhone: patientPhone,
      labId: selectedLab.id,
      labName: selectedLab.name,
      tests: selectedTests,
      date: diagDate,
      slot: diagSlot,
      homeCollection: homeCollection,
      testFee: testFee,
      platformFee: platformFee,
      homeCollectionFee: homeFee,
      totalPayable: totalPayable,
      status: 'Confirmed'
    };

    onAddDiagnostic(newDiag);
    setDiagBookingConfirmed(newDiag);
    setSelectedTests([]);
    setDiagStep('success');
  };

  // Review submission
  const submitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingToRate) return;
    const newRev: Review = {
      id: `REV-${Math.floor(1000 + Math.random() * 9000)}`,
      doctorId: bookingToRate.doctorId,
      reviewerName: patientName.split(' ')[0] + ' ' + (patientName.split(' ')[1] ? patientName.split(' ')[1][0] + '.' : ''),
      rating: ratingToSubmit,
      comment: commentToSubmit,
      date: new Date().toISOString().split('T')[0]
    };
    onAddReview(newRev);
    alert('Thank you! Review submitted successfully.');
    setBookingToRate(null);
    setCommentToSubmit('');
  };

  // Render Functions
  return (
    <div className={`theme-light`} style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '20px', minHeight: 'calc(100vh - 70px)', padding: '20px', background: 'var(--bg-primary)' }}>
      
      {/* LEFT AREA: Patient App screens */}
      <div className="glass-panel" style={{ padding: '24px', overflowY: 'auto', maxHeight: '85vh', position: 'relative' }}>
        
        {/* Header toolbar */}
        {isLoggedIn && currentScreen !== 'login' && currentScreen !== 'dashboard' && (
          <button 
            className="btn-secondary" 
            onClick={() => {
              // Go back mapping
              if (currentScreen === 'doctor-profile') setCurrentScreen('dashboard');
              else if (currentScreen === 'book-doctor') {
                if (paymentStep) setPaymentStep(false);
                else if (bookingConfirmed) { setBookingConfirmed(null); setCurrentScreen('dashboard'); }
                else setCurrentScreen('doctor-profile');
              }
              else if (currentScreen === 'diagnostics') {
                if (diagStep === 'tests') setDiagStep('labs');
                else if (diagStep === 'checkout') setDiagStep('tests');
                else { setDiagStep('labs'); setDiagBookingConfirmed(null); setCurrentScreen('dashboard'); }
              }
              else if (currentScreen === 'medicines') {
                if (medicineStep === 'checkout') setMedicineStep('browse');
                else { setMedicineStep('browse'); setMedOrderConfirmed(null); setCurrentScreen('dashboard'); }
              }
              else setCurrentScreen('dashboard');
            }}
            style={{ marginBottom: '20px', padding: '6px 12px', fontSize: '0.85rem' }}
          >
            <ArrowLeft size={16} /> Back
          </button>
        )}

        {/* -------------------- 1. LOGIN SCREEN -------------------- */}
        {!isLoggedIn && currentScreen === 'login' && (
          <div style={{ maxWidth: '400px', margin: '40px auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <div className="flex-center" style={{ width: '64px', height: '64px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '16px', margin: '0 auto 16px', color: 'var(--accent-primary)' }}>
                <Activity size={36} />
              </div>
              <h2 style={{ fontSize: '1.8rem', marginBottom: '8px' }}>AASAANOP</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Sehat ki Suvidha — Healthcare Made Simple</p>
            </div>

            {!otpSent ? (
              <form onSubmit={handleLogin} className="glass-panel" style={{ padding: '24px' }}>
                <h3 style={{ marginBottom: '16px', fontSize: '1.1rem' }}>Enter Mobile Number</h3>
                <div className="form-group">
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '0 12px', color: 'var(--text-secondary)', fontWeight: 600 }}>+91</span>
                    <input 
                      type="tel" 
                      className="form-control" 
                      placeholder="98765 43210" 
                      maxLength={10}
                      value={enteredPhone}
                      onChange={(e) => setEnteredPhone(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                  <button type="button" onClick={() => setPatientLanguage('English')} className={`portal-tab-btn ${patientLanguage === 'English' ? 'active' : ''}`} style={{ flex: 1, padding: '6px' }}>English</button>
                  <button type="button" onClick={() => setPatientLanguage('Hindi')} className={`portal-tab-btn ${patientLanguage === 'Hindi' ? 'active' : ''}`} style={{ flex: 1, padding: '6px' }}>हिंदी</button>
                </div>
                <button type="submit" className="btn-primary" style={{ width: '100%' }}>Send OTP via SMS</button>
              </form>
            ) : !showProfileSetup ? (
              <form onSubmit={handleVerifyOTP} className="glass-panel" style={{ padding: '24px' }}>
                <h3 style={{ marginBottom: '8px', fontSize: '1.1rem' }}>Verify OTP</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>Sent to +91 {enteredPhone}</p>
                <div className="form-group">
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Enter 4-Digit OTP" 
                    maxLength={4}
                    value={enteredOTP}
                    onChange={(e) => setEnteredOTP(e.target.value.replace(/\D/g, ''))}
                    style={{ textAlign: 'center', fontSize: '1.4rem', letterSpacing: '0.5em', fontWeight: 700 }}
                  />
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '6px' }}>Tip: Enter <strong>1234</strong> to bypass</p>
                </div>
                <button type="submit" className="btn-primary" style={{ width: '100%' }}>Verify & Login</button>
                <button type="button" onClick={() => setOtpSent(false)} className="btn-secondary" style={{ width: '100%', marginTop: '10px' }}>Change Number</button>
              </form>
            ) : (
              <form onSubmit={handleProfileSetup} className="glass-panel" style={{ padding: '24px' }}>
                <h3 style={{ marginBottom: '16px', fontSize: '1.1rem' }}>Create Health Profile</h3>
                <div className="form-group">
                  <label>Full Name</label>
                  <input type="text" className="form-control" value={patientName} onChange={(e) => setPatientName(e.target.value)} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Age</label>
                    <input type="number" className="form-control" value={patientAge} onChange={(e) => setPatientAge(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label>Gender</label>
                    <select className="form-control" value={patientGender} onChange={(e) => setPatientGender(e.target.value)} required>
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '10px' }}>Setup Dashboard</button>
              </form>
            )}
          </div>
        )}

        {/* -------------------- 2. DASHBOARD / HOME -------------------- */}
        {isLoggedIn && currentScreen === 'dashboard' && (
          <div>
            {/* Top Patient Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
              <div>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Welcome back,</span>
                <h2 style={{ fontSize: '1.4rem' }}>{patientName}</h2>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn-secondary" onClick={() => setCurrentScreen('my-bookings')} style={{ padding: '8px 12px', fontSize: '0.85rem' }}>
                  <Calendar size={16} /> My Bookings ({bookings.filter(b => b.status !== 'Cancelled').length})
                </button>
                <button className="btn-secondary" onClick={() => setCurrentScreen('history')} style={{ padding: '8px 12px', fontSize: '0.85rem' }}>
                  <FileText size={16} /> Medical Records
                </button>
              </div>
            </div>

            {/* Main Portal Links */}
            <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: 'var(--text-secondary)' }}>Healthcare Categories</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '32px' }}>
              <div 
                className="glass-panel interactive-hover" 
                onClick={() => setCurrentScreen('dashboard')} // Already on dashboard, can list search below
                style={{ padding: '20px', cursor: 'pointer', textAlign: 'center' }}
              >
                <div className="flex-center" style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-primary)', margin: '0 auto 12px' }}>
                  <CalendarPlus size={24} />
                </div>
                <h4 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>Book Doctor</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Clinic & Hospital visits</p>
              </div>

              <div 
                className="glass-panel interactive-hover" 
                onClick={() => { setDiagStep('labs'); setCurrentScreen('diagnostics'); }}
                style={{ padding: '20px', cursor: 'pointer', textAlign: 'center' }}
              >
                <div className="flex-center" style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-success)', margin: '0 auto 12px' }}>
                  <Activity size={24} />
                </div>
                <h4 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>Diagnostic Labs</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Book scans & tests</p>
              </div>

              <div 
                className="glass-panel interactive-hover" 
                onClick={() => { setMedicineStep('browse'); setCurrentScreen('medicines'); }}
                style={{ padding: '20px', cursor: 'pointer', textAlign: 'center' }}
              >
                <div className="flex-center" style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-secondary)', margin: '0 auto 12px' }}>
                  <ShoppingBag size={24} />
                </div>
                <h4 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>Order Medicines</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Standard & Drone delivery</p>
              </div>
            </div>

            {/* Doctor Discovery & Search */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.2rem' }}>Discover Practicing Doctors</h3>
            </div>
            
            {/* Search Input */}
            <div className="form-group" style={{ position: 'relative', marginBottom: '20px' }}>
              <Search style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-tertiary)' }} size={18} />
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search by doctor name, specialty, clinic, area..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '44px' }}
              />
            </div>

            {/* Quick Speciality Filters */}
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '20px' }}>
              {['', 'Cardiologist', 'Pediatrician', 'General Physician'].map((spec) => (
                <button
                  key={spec}
                  onClick={() => setSelectedSpecialty(spec)}
                  className={`portal-tab-btn ${selectedSpecialty === spec ? 'active' : ''}`}
                  style={{ whiteSpace: 'nowrap', padding: '6px 14px', fontSize: '0.8rem' }}
                >
                  {spec === '' ? 'All Specialities' : spec}
                </button>
              ))}
            </div>

            {/* Doctor Grid */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {doctors
                .filter(doc => {
                  const matchSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                      doc.specialty.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                      doc.bio.toLowerCase().includes(searchQuery.toLowerCase());
                  const matchSpec = selectedSpecialty ? doc.specialty === selectedSpecialty : true;
                  return matchSearch && matchSpec;
                })
                .map((doc) => (
                  <div key={doc.id} className="glass-panel" style={{ padding: '16px', display: 'grid', gridTemplateColumns: '80px 1fr auto', gap: '16px', alignItems: 'center' }}>
                    <img src={doc.photo} alt={doc.name} style={{ width: '80px', height: '80px', borderRadius: '12px', objectFit: 'cover' }} />
                    <div>
                      <h4 style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{doc.name}</h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--accent-primary)', fontWeight: 600, marginBottom: '4px' }}>{doc.specialty} ({doc.degree})</p>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>{doc.experience} Years Experience</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Star size={14} fill="#fbbf24" stroke="#fbbf24" />
                        <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{doc.rating}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>({doc.reviewCount} verified reviews)</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Fees starting at</span>
                      <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>Rs. {Math.min(...doc.locations.map(l => l.fee))}</span>
                      <button 
                        className="btn-primary" 
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        onClick={() => { setSelectedDoctor(doc); setCurrentScreen('doctor-profile'); }}
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* -------------------- 3. DOCTOR PROFILE SCREEN -------------------- */}
        {isLoggedIn && currentScreen === 'doctor-profile' && selectedDoctor && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '20px', marginBottom: '24px' }}>
              <img src={selectedDoctor.photo} alt={selectedDoctor.name} style={{ width: '120px', height: '120px', borderRadius: '16px', objectFit: 'cover' }} />
              <div>
                <h2 style={{ fontSize: '1.6rem', marginBottom: '4px' }}>{selectedDoctor.name}</h2>
                <p style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '1rem', marginBottom: '8px' }}>{selectedDoctor.specialty} — {selectedDoctor.degree}</p>
                <div style={{ display: 'flex', gap: '16px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                  <span>💼 {selectedDoctor.experience} Years Exp</span>
                  <span>🆔 MCI Reg: {selectedDoctor.mciNumber}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Star size={16} fill="#fbbf24" stroke="#fbbf24" />
                  <span style={{ fontWeight: 700 }}>{selectedDoctor.rating}</span>
                  <span style={{ color: 'var(--text-tertiary)' }}>({selectedDoctor.reviewCount} Verified Patients)</span>
                </div>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '16px', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '8px', color: 'var(--text-secondary)' }}>Doctor Bio</h3>
              <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: 'var(--text-primary)' }}>{selectedDoctor.bio}</p>
            </div>

            {/* Practice Locations */}
            <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Practice Locations</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '32px' }}>
              {selectedDoctor.locations.map((loc, idx) => (
                <div key={idx} className="glass-panel" style={{ padding: '16px', border: selectedLocationIdx === idx ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                    <div>
                      <h4 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <MapPin size={16} style={{ color: 'var(--accent-primary)' }} /> {loc.facilityName}
                      </h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginLeft: '22px' }}>{loc.address}</p>
                    </div>
                    <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>Rs. {loc.fee}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'var(--bg-tertiary)', padding: '8px 12px', borderRadius: '8px' }}>
                    <span>⏰ {loc.timings}</span>
                    <span>🗓️ Next Slot: {loc.nextSlot}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                    <button 
                      className="btn-primary" 
                      style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                      onClick={() => {
                        setSelectedLocationIdx(idx);
                        setSelectedDate('');
                        setSelectedTimeSlot('');
                        setCurrentScreen('book-doctor');
                      }}
                    >
                      Book at this Location
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Doctor Reviews */}
            <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Patient Reviews</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reviews.filter(r => r.doctorId === selectedDoctor.id).length === 0 ? (
                <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>No reviews yet. Be the first to review after your appointment.</p>
              ) : (
                reviews.filter(r => r.doctorId === selectedDoctor.id).map(r => (
                  <div key={r.id} className="glass-panel" style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.85rem' }}>
                      <span style={{ fontWeight: 600 }}>{r.reviewerName}</span>
                      <span style={{ color: 'var(--text-tertiary)' }}>{r.date}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '2px', marginBottom: '6px' }}>
                      {[1, 2, 3, 4, 5].map(starNum => (
                        <Star key={starNum} size={12} fill={starNum <= r.rating ? '#fbbf24' : 'none'} stroke="#fbbf24" />
                      ))}
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>"{r.comment}"</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* -------------------- 4. BOOKING CHECKOUT FLOW -------------------- */}
        {isLoggedIn && currentScreen === 'book-doctor' && selectedDoctor && (
          <div>
            {!bookingConfirmed ? (
              <div>
                <h2 style={{ fontSize: '1.4rem', marginBottom: '16px' }}>Book Appointment</h2>
                
                <div className="glass-panel" style={{ padding: '16px', marginBottom: '20px', background: 'var(--bg-tertiary)' }}>
                  <h4 style={{ fontSize: '0.95rem', color: 'var(--accent-primary)', marginBottom: '4px' }}>Selected Provider & Location</h4>
                  <p style={{ fontWeight: 700, fontSize: '1.1rem' }}>{selectedDoctor.name}</p>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{selectedDoctor.locations[selectedLocationIdx].facilityName}</p>
                </div>

                {!paymentStep ? (
                  <div>
                    {/* Select Date */}
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>1. Select Appointment Date</h3>
                    <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '20px', paddingBottom: '10px' }}>
                      {getUpcomingDates().map(d => (
                        <div 
                          key={d.raw}
                          onClick={() => { setSelectedDate(d.raw); setSelectedTimeSlot(''); }}
                          style={{
                            minWidth: '70px',
                            padding: '10px',
                            borderRadius: '12px',
                            background: selectedDate === d.raw ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                            color: selectedDate === d.raw ? 'white' : 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                            textAlign: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', display: 'block' }}>{d.dayName}</span>
                          <span style={{ fontSize: '1.4rem', fontWeight: 800, display: 'block', margin: '2px 0' }}>{d.dayNum}</span>
                          <span style={{ fontSize: '0.75rem' }}>{d.month}</span>
                        </div>
                      ))}
                    </div>

                    {/* Select Slot */}
                    {selectedDate && (
                      <div>
                        <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>2. Available Time Slots</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '10px', marginBottom: '24px' }}>
                          {mockSlots.map((slot, i) => {
                            // Check if slot has seats left
                            const isAvailable = slot.seatsLeft > 0;
                            // Check if this slot was booked in system state to simulate conflict checking
                            const isAlreadyBooked = bookings.some(b => b.doctorId === selectedDoctor.id && b.date === selectedDate && b.timeSlot === slot.time && b.status !== 'Cancelled');
                            
                            const displayAvailable = isAvailable && !isAlreadyBooked;

                            return (
                              <button
                                key={i}
                                disabled={!displayAvailable}
                                onClick={() => setSelectedTimeSlot(slot.time)}
                                className={`portal-tab-btn ${selectedTimeSlot === slot.time ? 'active' : ''}`}
                                style={{
                                  padding: '10px 4px',
                                  fontSize: '0.8rem',
                                  textAlign: 'center',
                                  flexDirection: 'column',
                                  background: !displayAvailable ? 'rgba(0,0,0,0.05)' : selectedTimeSlot === slot.time ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                                  color: !displayAvailable ? 'var(--text-tertiary)' : selectedTimeSlot === slot.time ? 'white' : 'var(--text-primary)',
                                  border: '1px solid var(--border-color)'
                                }}
                              >
                                <strong>{slot.time}</strong>
                                <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>
                                  {!displayAvailable ? 'Booked' : `${slot.seatsLeft} left`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Companion Toggle */}
                    <div className="glass-panel" style={{ padding: '16px', marginBottom: '24px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h4 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            🏥 Add Medical Companion (+ Rs. 200)
                          </h4>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '350px' }}>
                            A trained medical companion will pick you up, support you in clinic, and drop you back. Ideal for elderly & solo patients.
                          </p>
                        </div>
                        <input 
                          type="checkbox" 
                          checked={companionSelected} 
                          onChange={(e) => setCompanionSelected(e.target.checked)} 
                          style={{ width: '22px', height: '22px', cursor: 'pointer' }}
                        />
                      </div>
                    </div>

                    {/* Reason */}
                    <div className="form-group" style={{ marginBottom: '24px' }}>
                      <label>Reason for Visit (Optional)</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="e.g. Regular Heart Checkup, Cold & Fever" 
                        maxLength={100}
                        value={visitReason}
                        onChange={(e) => setVisitReason(e.target.value)}
                      />
                    </div>

                    <button 
                      className="btn-primary" 
                      style={{ width: '100%' }} 
                      onClick={handleBookDoctorSubmit}
                      disabled={!selectedDate || !selectedTimeSlot}
                    >
                      Proceed to Checkout & Pay
                    </button>
                  </div>
                ) : (
                  <div>
                    {/* Pay Screen Itemised Checkout */}
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Shield size={20} style={{ color: 'var(--accent-success)' }} /> Checkout Summary
                    </h3>
                    
                    <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '0.9rem' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Consultation Fee</span>
                        <span style={{ fontWeight: 600 }}>Rs. {selectedDoctor.locations[selectedLocationIdx].fee}</span>
                      </div>

                      {companionSelected && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '0.9rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Medical Companion Fare</span>
                          <span style={{ fontWeight: 600 }}>Rs. 200</span>
                        </div>
                      )}

                      {/* 4% Platform fee line item */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '0.9rem', background: 'rgba(59, 130, 246, 0.05)', padding: '6px 8px', borderRadius: '6px' }}>
                        <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Platform Fee (4%)</span>
                        <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                          Rs. {Math.round((selectedDoctor.locations[selectedLocationIdx].fee + (companionSelected ? 200 : 0)) * 0.04)}
                        </span>
                      </div>

                      <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '12px 0' }} />

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: 800 }}>
                        <span>Total Payable</span>
                        <span style={{ color: 'var(--text-primary)' }}>
                          Rs. {selectedDoctor.locations[selectedLocationIdx].fee + 
                               (companionSelected ? 200 : 0) + 
                               Math.round((selectedDoctor.locations[selectedLocationIdx].fee + (companionSelected ? 200 : 0)) * 0.04)}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '8px', textAlign: 'right' }}>Prices inclusive of all taxes</p>
                    </div>

                    {/* Payment Gate Simulator */}
                    <h3 style={{ fontSize: '1.05rem', marginBottom: '12px' }}>Select Payment Method</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
                      <label className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', cursor: 'pointer', border: paymentMethod === 'upi' ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)' }}>
                        <input type="radio" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} name="paymethod" />
                        <div>
                          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>UPI (GPay / PhonePe / Paytm / BHIM)</p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Instant verification, no cards required</p>
                        </div>
                      </label>
                      
                      <label className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', cursor: 'pointer', border: paymentMethod === 'card' ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)' }}>
                        <input type="radio" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} name="paymethod" />
                        <div>
                          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Credit / Debit Card</p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>All Indian bank cards supported</p>
                        </div>
                      </label>
                    </div>

                    <button className="btn-primary" style={{ width: '100%', padding: '14px' }} onClick={executePayment}>
                      ⚡ Pay & Confirm Appointment
                    </button>
                    <button className="btn-secondary" style={{ width: '100%', marginTop: '10px' }} onClick={() => setPaymentStep(false)}>
                      Change Booking Details
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Success Screen */
              <div style={{ textAlign: 'center', padding: '30px 10px' }}>
                <div className="flex-center" style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-success)', margin: '0 auto 20px' }}>
                  <CheckCircle2 size={40} />
                </div>
                <h2 style={{ fontSize: '1.6rem', marginBottom: '8px' }}>Booking Confirmed!</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
                  Your appointment slot is secured. An itemized payment receipt has been sent to your WhatsApp number.
                </p>

                <div className="glass-panel" style={{ padding: '20px', textAlign: 'left', marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--text-tertiary)' }}>APPOINTMENT ID</span>
                    <span style={{ fontWeight: 700 }}>{bookingConfirmed.id}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--text-tertiary)' }}>QUEUE TOKEN</span>
                    <span style={{ fontWeight: 700, color: 'var(--accent-primary)', fontSize: '1rem' }}>{bookingConfirmed.token}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--text-tertiary)' }}>DOCTOR</span>
                    <span style={{ fontWeight: 600 }}>{bookingConfirmed.doctorName}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--text-tertiary)' }}>DATE & TIME</span>
                    <span style={{ fontWeight: 600 }}>{bookingConfirmed.date} at {bookingConfirmed.timeSlot}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--text-tertiary)' }}>COMPANION</span>
                    <span style={{ fontWeight: 600 }}>{bookingConfirmed.companionSelected ? 'Allocated (Tracking live)' : 'None'}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                  <button className="btn-primary" onClick={() => setCurrentScreen('dashboard')}>Return to Home</button>
                  <button className="btn-secondary" onClick={() => setCurrentScreen('my-bookings')}>View Bookings</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* -------------------- 5. DIAGNOSTICS & SCANS -------------------- */}
        {isLoggedIn && currentScreen === 'diagnostics' && (
          <div>
            {diagStep === 'labs' && (
              <div>
                <h2 style={{ fontSize: '1.4rem', marginBottom: '16px' }}>Diagnostic Labs & Scans</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
                  Book blood tests, X-Rays, MRIs, and pathological testing with certified partners.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {LABS.map(lab => (
                    <div key={lab.id} className="glass-panel" style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <div>
                          <h3 style={{ fontSize: '1.1rem' }}>{lab.name}</h3>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>📍 {lab.address}</span>
                        </div>
                        <span className={`badge ${lab.tier === 1 ? 'badge-blue' : 'badge-orange'}`} style={{ alignSelf: 'start' }}>
                          {lab.tier === 1 ? 'Tier 1 (Digital reports)' : 'Tier 2 (Manual report)'}
                        </span>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '16px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        <span>⭐ {lab.rating} Rating</span>
                        <span>⏱️ Reports: {lab.turnaroundTime}</span>
                        {lab.homeCollectionAvailable && <span style={{ color: 'var(--accent-success)', fontWeight: 600 }}>✓ Home Collection Available</span>}
                      </div>

                      <button 
                        className="btn-primary" 
                        style={{ width: '100%', fontSize: '0.85rem' }}
                        onClick={() => { setSelectedLab(lab); setDiagStep('tests'); }}
                      >
                        Select Lab & Browse Tests
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {diagStep === 'tests' && selectedLab && (
              <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{selectedLab.name}</h3>
                <span className={`badge ${selectedLab.tier === 1 ? 'badge-blue' : 'badge-orange'}`} style={{ marginBottom: '16px' }}>
                  {selectedLab.tier === 1 ? 'Digital Partner' : 'Standard Booking Partner'}
                </span>

                <h4 style={{ fontSize: '1rem', marginBottom: '10px' }}>Select Tests</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                  {selectedLab.tests.map(test => {
                    const isAdded = selectedTests.some(t => t.id === test.id);
                    return (
                      <div key={test.id} className="glass-panel" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{test.name}</p>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{test.category}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontWeight: 700 }}>Rs. {test.price}</span>
                          <button
                            className="btn-secondary"
                            onClick={() => {
                              if (isAdded) setSelectedTests(selectedTests.filter(t => t.id !== test.id));
                              else setSelectedTests([...selectedTests, test]);
                            }}
                            style={{ padding: '4px 10px', fontSize: '0.8rem', borderColor: isAdded ? 'var(--accent-danger)' : 'var(--border-color)', color: isAdded ? 'var(--accent-danger)' : 'var(--text-primary)' }}
                          >
                            {isAdded ? 'Remove' : 'Add'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {selectedTests.length > 0 && (
                  <div className="glass-panel-elevated" style={{ padding: '16px', marginBottom: '20px' }}>
                    <h4 style={{ marginBottom: '12px', fontSize: '0.95rem' }}>Schedule Collection</h4>
                    
                    {selectedLab.homeCollectionAvailable && (
                      <div className="form-group" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div>
                          <label style={{ margin: 0, fontWeight: 700 }}>Home Sample Collection</label>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Phlebotomist will visit you (+ Rs. {selectedLab.homeCollectionFee})</p>
                        </div>
                        <input type="checkbox" checked={homeCollection} onChange={(e) => setHomeCollection(e.target.checked)} style={{ width: '18px', height: '18px' }} />
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div className="form-group">
                        <label>Preferred Date</label>
                        <input type="date" className="form-control" value={diagDate} onChange={(e) => setDiagDate(e.target.value)} min={new Date().toISOString().split('T')[0]} />
                      </div>
                      <div className="form-group">
                        <label>Preferred Slot</label>
                        <select className="form-control" value={diagSlot} onChange={(e) => setDiagSlot(e.target.value)}>
                          <option value="">Select</option>
                          <option value="08:00 AM - 10:00 AM">08:00 AM - 10:00 AM</option>
                          <option value="10:00 AM - 12:00 PM">10:00 AM - 12:00 PM</option>
                          <option value="12:00 PM - 02:00 PM">12:00 PM - 02:00 PM</option>
                        </select>
                      </div>
                    </div>

                    <button 
                      className="btn-primary" 
                      style={{ width: '100%', marginTop: '12px' }}
                      disabled={!diagDate || !diagSlot}
                      onClick={() => setDiagStep('checkout')}
                    >
                      Proceed to Checkout
                    </button>
                  </div>
                )}
              </div>
            )}

            {diagStep === 'checkout' && selectedLab && (
              <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Confirm Diagnostic Order</h3>
                
                <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px' }}>
                  <h4 style={{ fontSize: '1rem', marginBottom: '12px' }}>Selected Tests:</h4>
                  {selectedTests.map(t => (
                    <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>• {t.name}</span>
                      <span style={{ fontWeight: 600 }}>Rs. {t.price}</span>
                    </div>
                  ))}
                  
                  <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '12px 0' }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.85rem' }}>
                    <span>Test Base Total</span>
                    <span>Rs. {selectedTests.reduce((s, i) => s + i.price, 0)}</span>
                  </div>

                  {homeCollection && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.85rem' }}>
                      <span>Home Collection Fee</span>
                      <span>Rs. {selectedLab.homeCollectionFee}</span>
                    </div>
                  )}

                  {/* 4% Platform fee line item */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.85rem', background: 'rgba(59, 130, 246, 0.05)', padding: '4px 6px', borderRadius: '4px' }}>
                    <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Platform Fee (4% on Tests)</span>
                    <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                      Rs. {Math.round(selectedTests.reduce((s, i) => s + i.price, 0) * 0.04)}
                    </span>
                  </div>

                  <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '12px 0' }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 800 }}>
                    <span>Total Payable</span>
                    <span>
                      Rs. {selectedTests.reduce((s, i) => s + i.price, 0) + 
                           (homeCollection ? selectedLab.homeCollectionFee : 0) + 
                           Math.round(selectedTests.reduce((s, i) => s + i.price, 0) * 0.04)}
                    </span>
                  </div>
                </div>

                <button className="btn-primary" style={{ width: '100%' }} onClick={handleDiagnosticSubmit}>
                  Confirm & Pay Diagnostic Bill
                </button>
              </div>
            )}

            {diagStep === 'success' && diagBookingConfirmed && (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <div className="flex-center" style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-success)', margin: '0 auto 16px' }}>
                  <CheckCircle2 size={36} />
                </div>
                <h3 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>Test Booking Confirmed</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px' }}>
                  Booking ID: {diagBookingConfirmed.id}. We have shared confirmation details on WhatsApp.
                </p>
                
                {selectedLab?.tier === 1 ? (
                  <div className="glass-panel" style={{ padding: '12px 16px', background: 'rgba(59, 130, 246, 0.03)', marginBottom: '20px', fontSize: '0.8rem' }}>
                    🔔 <strong>Aasaan Digital Guarantee</strong>: This is a Tier 1 digital lab. Your report will be automatically synced to your lifelong medical history upon release.
                  </div>
                ) : (
                  <div className="glass-panel" style={{ padding: '12px 16px', background: 'rgba(245, 158, 11, 0.03)', marginBottom: '20px', fontSize: '0.8rem' }}>
                    ⚠️ This is a Tier 2 lab. Reports will be provided physically; you can manually upload them to medical history.
                  </div>
                )}

                <button className="btn-primary" onClick={() => setCurrentScreen('dashboard')}>Back to Home</button>
              </div>
            )}
          </div>
        )}

        {/* -------------------- 6. MEDICINES PORTAL -------------------- */}
        {isLoggedIn && currentScreen === 'medicines' && (
          <div>
            {medicineStep === 'browse' && (
              <div>
                <h2 style={{ fontSize: '1.4rem', marginBottom: '12px' }}>Order Medicines</h2>
                
                <div className="glass-panel" style={{ padding: '16px', background: 'rgba(99, 102, 241, 0.03)', marginBottom: '20px', fontSize: '0.85rem' }}>
                  📸 <strong>Optional</strong>: Upload prescription to auto-add medicines, or browse directly below.
                  <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input 
                      type="file" 
                      onChange={async (e) => {
                        if (e.target.files && e.target.files[0]) {
                          const file = e.target.files[0];
                          setPrescriptionUpload(file);
                          try {
                            const fileExt = file.name.split('.').pop();
                            const fileName = `med-rx-${Date.now()}.${fileExt}`;
                            const filePath = `records/${fileName}`;
                            
                            const { error } = await supabase.storage
                              .from('records')
                              .upload(filePath, file);
                              
                            if (error) throw error;
                            
                            const { data: { publicUrl } } = supabase.storage
                              .from('records')
                              .getPublicUrl(filePath);
                              
                            if (publicUrl) {
                              setPrescriptionUploadUrl(publicUrl);
                              // Simulated OCR auto-add of Paracetamol
                              const paracetamol = MEDICINES.find(m => m.name.toLowerCase().includes('paracetamol'));
                              if (paracetamol) {
                                addToCart(paracetamol);
                                alert('Prescription uploaded successfully. AI detected and auto-added Paracetamol 650mg to your cart!');
                              } else {
                                alert('Prescription uploaded successfully.');
                              }
                            }
                          } catch (err: any) {
                            console.warn('Medicine prescription upload failed, using mockup. Details:', err.message);
                            setPrescriptionUploadUrl('https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=400&auto=format&fit=crop');
                            const paracetamol = MEDICINES.find(m => m.name.toLowerCase().includes('paracetamol'));
                            if (paracetamol) {
                              addToCart(paracetamol);
                            }
                            alert('Prescription uploaded successfully (simulated scan).');
                          }
                        }
                      }} 
                      style={{ fontSize: '0.8rem' }} 
                    />
                    {prescriptionUpload && <span style={{ color: 'var(--accent-success)', fontSize: '0.8rem' }}>✓ {prescriptionUpload.name}</span>}
                  </div>
                </div>

                <h3 style={{ fontSize: '1rem', marginBottom: '10px' }}>Select Medicines</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                  {MEDICINES.map(med => {
                    const cartItem = cart.find(i => i.id === med.id);
                    return (
                      <div key={med.id} className="glass-panel" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{med.name}</p>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{med.category}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontWeight: 700 }}>Rs. {med.price}</span>
                          
                          {cartItem ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <button className="btn-secondary" style={{ padding: '2px 8px' }} onClick={() => updateCartQuantity(med.id, cartItem.quantity - 1)}>-</button>
                              <span style={{ fontWeight: 600 }}>{cartItem.quantity}</span>
                              <button className="btn-secondary" style={{ padding: '2px 8px' }} onClick={() => updateCartQuantity(med.id, cartItem.quantity + 1)}>+</button>
                            </div>
                          ) : (
                            <button className="btn-primary" style={{ padding: '4px 10px', fontSize: '0.8rem' }} onClick={() => addToCart(med)}>
                              Add
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {cart.length > 0 && (
                  <div className="glass-panel-elevated" style={{ padding: '16px' }}>
                    <h4 style={{ marginBottom: '12px', fontSize: '0.95rem' }}>Delivery Preferences</h4>
                    
                    <div className="form-group">
                      <label>Select Delivery Method</label>
                      <select className="form-control" value={deliveryMethod} onChange={(e) => setDeliveryMethod(e.target.value as any)}>
                        <option value="Standard">Standard Delivery (2-4 hrs, Courier) — Rs. 30</option>
                        <option value="Drone">Drone Delivery (30 mins, DGCA Cities) — Rs. 150</option>
                      </select>
                    </div>

                    <button className="btn-primary" style={{ width: '100%' }} onClick={() => setMedicineStep('checkout')}>
                      Review Cart (Rs. {cart.reduce((s, i) => s + (i.price * i.quantity), 0)})
                    </button>
                  </div>
                )}
              </div>
            )}

            {medicineStep === 'checkout' && (
              <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Review Medicine Bill</h3>
                
                <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px' }}>
                  {cart.map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{item.name} (x{item.quantity})</span>
                      <span style={{ fontWeight: 600 }}>Rs. {item.price * item.quantity}</span>
                    </div>
                  ))}
                  
                  <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '12px 0' }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.85rem' }}>
                    <span>Medicines Total</span>
                    <span>Rs. {cart.reduce((s, i) => s + (i.price * i.quantity), 0)}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.85rem' }}>
                    <span>Delivery Charges ({deliveryMethod})</span>
                    <span>Rs. {deliveryMethod === 'Drone' ? 150 : 30}</span>
                  </div>

                  {/* 4% Platform fee line item */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.85rem', background: 'rgba(59, 130, 246, 0.05)', padding: '4px 6px', borderRadius: '4px' }}>
                    <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Platform Fee (4% on Medicines)</span>
                    <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                      Rs. {Math.round(cart.reduce((s, i) => s + (i.price * i.quantity), 0) * 0.04)}
                    </span>
                  </div>

                  <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '12px 0' }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 800 }}>
                    <span>Total Payable</span>
                    <span>
                      Rs. {cart.reduce((s, i) => s + (i.price * i.quantity), 0) + 
                           (deliveryMethod === 'Drone' ? 150 : 30) + 
                           Math.round(cart.reduce((s, i) => s + (i.price * i.quantity), 0) * 0.04)}
                    </span>
                  </div>
                </div>

                <button className="btn-primary" style={{ width: '100%' }} onClick={handleMedicineOrderSubmit}>
                  Place Order & Pay
                </button>
              </div>
            )}

            {medicineStep === 'success' && medOrderConfirmed && (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <div className="flex-center" style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-success)', margin: '0 auto 16px' }}>
                  <Truck size={30} />
                </div>
                <h3 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>Order Dispatched!</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px' }}>
                  Order ID: {medOrderConfirmed.id}. Status is being auto-notified on WhatsApp.
                </p>

                <div className="glass-panel" style={{ padding: '16px', background: 'rgba(59, 130, 246, 0.03)', marginBottom: '20px', fontSize: '0.8rem', textAlign: 'left' }}>
                  📍 <strong>Delivery Mode: {medOrderConfirmed.deliveryMethod}</strong> <br />
                  {medOrderConfirmed.deliveryMethod === 'Drone' 
                    ? '🚁 Flight control has assigned drone dispatch coordinates. Expected delivery in 20 minutes.'
                    : '🚴 Pharmacy courier is packing your order. Expected delivery in 2 hours.'}
                </div>

                <button className="btn-primary" onClick={() => setCurrentScreen('dashboard')}>Back to Home</button>
              </div>
            )}
          </div>
        )}

        {/* -------------------- 7. APPOINTMENTS & REFUNDS MANAGER -------------------- */}
        {isLoggedIn && currentScreen === 'my-bookings' && (
          <div>
            <h2 style={{ fontSize: '1.4rem', marginBottom: '16px' }}>My Active Appointments</h2>
            
            {bookings.length === 0 ? (
              <p style={{ color: 'var(--text-tertiary)' }}>No upcoming appointments scheduled.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
                {bookings.map((booking) => (
                  <div key={booking.id} className="glass-panel" style={{ padding: '16px', borderLeft: booking.status === 'Cancelled' ? '4px solid var(--accent-danger)' : '4px solid var(--accent-primary)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 700 }}>ID: {booking.id}</span>
                        <h3 style={{ fontSize: '1.1rem', margin: '4px 0' }}>{booking.doctorName}</h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>📍 {booking.facilityName}</p>
                      </div>
                      <span className={`badge ${booking.status === 'Waiting' ? 'badge-orange' : booking.status === 'Completed' ? 'badge-green' : 'badge-red'}`} style={{ alignSelf: 'start' }}>
                        {booking.status}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.8rem', background: 'var(--bg-tertiary)', padding: '10px', borderRadius: '8px', marginBottom: '12px' }}>
                      <div>📅 <strong>Date:</strong> {booking.date}</div>
                      <div>⏰ <strong>Time:</strong> {booking.timeSlot}</div>
                      <div>🎟️ <strong>Queue Token:</strong> {booking.token}</div>
                      <div>🤝 <strong>Companion:</strong> {booking.companionSelected ? 'Yes' : 'No'}</div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>Total Paid: Rs. {booking.totalPayable}</span>
                      
                      {booking.status === 'Waiting' && (
                        <button 
                          className="btn-secondary" 
                          onClick={() => triggerCancel(booking)}
                          style={{ padding: '6px 12px', fontSize: '0.8rem', borderColor: 'var(--accent-danger)', color: 'var(--accent-danger)' }}
                        >
                          Cancel Appointment
                        </button>
                      )}

                      {booking.status === 'Completed' && (
                        <div>
                          <button 
                            className="btn-primary" 
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => {
                              setBookingToRate(booking);
                              setRatingToSubmit(5);
                              setCommentToSubmit('');
                            }}
                          >
                            ⭐ Review Doctor
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Doctor Review Dialog Overlay Modal */}
            {bookingToRate && (
              <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <form onSubmit={submitReview} className="glass-panel-elevated" style={{ background: 'white', color: 'black', padding: '24px', maxWidth: '400px', width: '90%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1.2rem' }}>Rate Doctor</h3>
                    <button type="button" onClick={() => setBookingToRate(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                      <X size={20} />
                    </button>
                  </div>

                  <p style={{ fontSize: '0.85rem', marginBottom: '16px' }}>How was your experience with <strong>{bookingToRate.doctorName}</strong>?</p>

                  <div className="form-group">
                    <label>Rating (1-5 Stars)</label>
                    <div style={{ display: 'flex', gap: '8px', fontSize: '1.6rem', cursor: 'pointer' }}>
                      {[1, 2, 3, 4, 5].map(num => (
                        <Star 
                          key={num} 
                          onClick={() => setRatingToSubmit(num)} 
                          fill={num <= ratingToSubmit ? '#fbbf24' : 'none'} 
                          stroke="#fbbf24" 
                          size={28} 
                        />
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Comment (Optional, max 200 chars)</label>
                    <textarea 
                      className="form-control" 
                      rows={3} 
                      maxLength={200}
                      value={commentToSubmit}
                      onChange={(e) => setCommentToSubmit(e.target.value)}
                      placeholder="Share your experience..."
                      style={{ background: '#f8fafc', color: '#000' }}
                    />
                  </div>

                  <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '10px' }}>Submit Review</button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* -------------------- 8. LIFELONG MEDICAL HISTORY TIMELINE -------------------- */}
        {isLoggedIn && currentScreen === 'history' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.4rem' }}>Lifelong Medical History</h2>
              <span className="badge badge-blue">✓ Secure AES-256</span>
            </div>

            {/* AI Share banner */}
            <div className="glass-panel" style={{ padding: '16px', background: 'rgba(59,130,246,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <h4 style={{ fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}><Share2 size={16} style={{ color: 'var(--accent-primary)' }} /> Share Records with Doctor</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Temporarily allow treating doctors to view your timeline.</p>
              </div>
              <button className="btn-primary" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => alert('Temporary clinical sharing access token generated. Treaters can see your timeline during active consultation.')}>Share Summary</button>
            </div>

            {/* Manual upload card */}
            <div className="glass-panel" style={{ padding: '16px', marginBottom: '24px' }}>
              <h4 style={{ fontSize: '0.95rem', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}><Upload size={16} /> Upload Past Records Manually</h4>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                <select className="form-control" style={{ padding: '8px' }} value={manualRecordType} onChange={(e: any) => setManualRecordType(e.target.value)}>
                  <option value="prescription">Prescription</option>
                  <option value="report">Lab Report</option>
                  <option value="other">Discharge Summary</option>
                </select>
                <input type="text" className="form-control" style={{ padding: '8px' }} placeholder="Provider / Hospital Name" value={manualRecordProvider} onChange={(e) => setManualRecordProvider(e.target.value)} />
              </div>
              <div className="form-group" style={{ marginBottom: '10px' }}>
                <input type="text" className="form-control" style={{ padding: '8px' }} placeholder="Summary notes (e.g. Cough medicine, Heart checkup)" value={manualRecordSummary} onChange={(e) => setManualRecordSummary(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input 
                    type="file" 
                    style={{ fontSize: '0.8rem' }} 
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setManualRecordFile(e.target.files[0]);
                        setManualUploadSuccess(true);
                      }
                    }} 
                  />
                  {manualUploadSuccess && <span style={{ color: 'var(--accent-success)', fontSize: '0.8rem' }}>✓ Selected</span>}
                </div>
                <button 
                  className="btn-secondary" 
                  style={{ padding: '4px 12px', fontSize: '0.8rem' }}
                  onClick={async () => {
                    if (!manualRecordFile) {
                      alert('Please select a file to upload first.');
                      return;
                    }
                    
                    let fileUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
                    
                    try {
                      // 1. Upload to Supabase Storage
                      const fileExt = manualRecordFile.name.split('.').pop();
                      const fileName = `manual-rx-${patientPhone}-${Date.now()}.${fileExt}`;
                      const filePath = `records/${fileName}`;
                      
                      const { error } = await supabase.storage
                        .from('records')
                        .upload(filePath, manualRecordFile);
                        
                      if (error) throw error;
                      
                      // Get public URL
                      const { data: { publicUrl } } = supabase.storage
                        .from('records')
                        .getPublicUrl(filePath);
                        
                      if (publicUrl) {
                        fileUrl = publicUrl;
                      }
                    } catch (err: any) {
                      console.warn('Supabase storage upload failed, using fallback URL. Details:', err.message);
                    }
                    
                    // Create a booking record where doctorName = 'Self Upload' and status = 'Completed'
                    const selfBooking: Booking = {
                      id: `AAP-SELF-${Math.floor(1000 + Math.random() * 9000)}`,
                      doctorId: '',
                      doctorName: 'Self Upload',
                      facilityName: manualRecordProvider || 'Self Provider',
                      address: 'N/A',
                      date: new Date().toISOString().split('T')[0],
                      timeSlot: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                      patientName: patientName,
                      patientPhone: patientPhone,
                      patientAge: patientAge,
                      patientGender: patientGender,
                      reason: `Manual Upload: ${manualRecordType}`,
                      companionSelected: false,
                      companionFee: 0,
                      consultationFee: 0,
                      platformFee: 0,
                      totalPayable: 0,
                      status: 'Completed',
                      token: 'SELF-UP',
                      isWalkIn: false,
                      notes: manualRecordSummary,
                      soapNotes: {
                        subjective: manualRecordSummary,
                        objective: '',
                        assessment: `Manual Uploaded Record (${manualRecordType})`,
                        plan: `Uploaded from hospital/provider: ${manualRecordProvider || 'N/A'}`,
                        medicines: []
                      },
                      prescriptionImages: [fileUrl]
                    };
                    
                    onAddBooking(selfBooking);
                    
                    alert('Record structured and added to lifelong timeline!');
                    setManualRecordProvider('');
                    setManualRecordSummary('');
                    setManualRecordFile(null);
                    setManualUploadSuccess(false);
                  }}
                >
                  Upload File
                </button>
              </div>
            </div>

            {/* Timeline display */}
            <h3 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>Health Timeline</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', borderLeft: '2px solid var(--border-color)', paddingLeft: '16px', marginLeft: '8px' }}>
              
              {/* Completed clinic consultations sync automatically */}
              {bookings.filter(b => b.status === 'Completed').map(booking => (
                <div key={booking.id} style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '-25px', top: '4px', width: '16px', height: '16px', borderRadius: '50%', background: 'var(--accent-primary)', border: '4px solid var(--bg-primary)' }}></div>
                  <div className="glass-panel" style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-tertiary)', marginBottom: '6px' }}>
                      <span>🗓️ Consultation: {booking.date}</span>
                      <span>Verified: {booking.id}</span>
                    </div>
                    <h4 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>Dr. {booking.doctorName} — {booking.facilityName}</h4>
                    
                    {booking.soapNotes ? (
                      <div style={{ background: 'var(--bg-tertiary)', padding: '10px', borderRadius: '8px', fontSize: '0.8rem', marginTop: '8px' }}>
                        <p><strong>Diagnosis:</strong> {booking.soapNotes.assessment}</p>
                        <p style={{ marginTop: '4px' }}><strong>Plan / Advice:</strong> {booking.soapNotes.plan}</p>
                        <p style={{ marginTop: '6px' }}>💊 <strong>Prescribed:</strong> {booking.soapNotes.medicines.join(', ')}</p>
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '6px' }}>No prescription notes uploaded.</p>
                    )}

                    {booking.prescriptionImages && booking.prescriptionImages.length > 0 && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        {booking.prescriptionImages.map((img, i) => (
                          <div key={i} style={{ border: '1px solid var(--border-color)', borderRadius: '6px', overflow: 'hidden' }}>
                            <img src={img} alt="prescription" style={{ height: '50px', width: '50px', objectFit: 'cover', cursor: 'pointer' }} onClick={() => window.open(img)} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Lab test results sync */}
              {diagnostics.filter(d => d.status === 'Report Uploaded').map(diag => (
                <div key={diag.id} style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '-25px', top: '4px', width: '16px', height: '16px', borderRadius: '50%', background: 'var(--accent-success)', border: '4px solid var(--bg-primary)' }}></div>
                  <div className="glass-panel" style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-tertiary)', marginBottom: '6px' }}>
                      <span>🧪 Lab Report: {diag.date}</span>
                      <span>ID: {diag.id}</span>
                    </div>
                    <h4 style={{ fontSize: '0.95rem' }}>{diag.labName}</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '4px 0' }}>
                      Tests: {diag.tests.map(t => t.name).join(', ')}
                    </p>
                    <a href={diag.reportUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary" style={{ fontSize: '0.75rem', padding: '4px 8px', marginTop: '6px', display: 'inline-flex', gap: '4px' }}>
                      <FileText size={12} /> View Digital Report
                    </a>
                  </div>
                </div>
              ))}

              {/* Default Welcome Timeline Record */}
              <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', left: '-25px', top: '4px', width: '16px', height: '16px', borderRadius: '50%', background: 'var(--text-tertiary)', border: '4px solid var(--bg-primary)' }}></div>
                <div className="glass-panel" style={{ padding: '16px' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '4px' }}>Registration Completed</span>
                  <h4 style={{ fontSize: '0.95rem' }}>AasaanOp Permanent Health Profile Activated</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Lifelong health history initiated. Auto-populated with prescriptions, diagnostic reports, and medicalCompanion details.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT AREA: Patient's Live WhatsApp Drawer sandbox */}
      <div className="glass-panel" style={{ background: '#075e54', display: 'flex', flexDirection: 'column', height: '85vh', overflow: 'hidden', border: '1px solid #128c7e' }}>
        
        {/* WhatsApp Top bar */}
        <div style={{ background: '#075e54', padding: '12px 16px', color: 'white', display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid #128c7e' }}>
          <div className="pulse-dot" style={{ background: '#25d366' }}></div>
          <div>
            <h4 style={{ fontSize: '0.95rem', margin: 0 }}>AasaanOp Chatbot</h4>
            <span style={{ fontSize: '0.75rem', opacity: 0.85 }}>WhatsApp Notifications Portal</span>
          </div>
        </div>

        {/* Message logs inside WhatsApp */}
        <div style={{ flex: 1, padding: '12px', overflowY: 'auto', background: '#e5ddd5', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {chatMessages.length === 0 ? (
            <div style={{ background: '#fff', color: '#000', padding: '10px', borderRadius: '8px', fontSize: '0.8rem', margin: '40px auto', textAlign: 'center', maxWidth: '250px', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }}>
              💬 No notifications yet. When you perform actions (like booking appointments), WhatsApp notifications appear here in real-time.
            </div>
          ) : (
            chatMessages.map(msg => {
              const isUser = msg.sender === 'patient';
              return (
                <div 
                  key={msg.id} 
                  style={{
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    background: isUser ? '#dcf8c6' : '#ffffff',
                    color: '#303030',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    maxWidth: '85%',
                    boxShadow: '0 1px 1px rgba(0,0,0,0.15)',
                    fontSize: '0.82rem',
                    lineHeight: '1.4',
                    position: 'relative'
                  }}
                >
                  <p style={{ whiteSpace: 'pre-line' }}>{msg.text}</p>
                  <span style={{ display: 'block', fontSize: '0.65rem', textAlign: 'right', color: '#999', marginTop: '4px' }}>
                    {msg.timestamp}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Reply to Chatbot input */}
        <div style={{ padding: '8px', background: '#f0f0f0', display: 'flex', gap: '6px', borderTop: '1px solid #ddd' }}>
          <input 
            type="text" 
            placeholder="Type WhatsApp response..." 
            className="form-control"
            style={{ flex: 1, background: '#fff', color: '#333', padding: '8px', border: '1px solid #ccc', borderRadius: '20px', fontSize: '0.85rem' }}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (!chatInput) return;
                onSendChatMessage(chatInput);
                setChatInput('');
              }
            }}
          />
          <button 
            className="btn-primary" 
            style={{ borderRadius: '50%', width: '36px', height: '36px', padding: 0 }}
            onClick={() => {
              if (!chatInput) return;
              onSendChatMessage(chatInput);
              setChatInput('');
            }}
          >
            ✓
          </button>
        </div>
      </div>

    </div>
  );
};
