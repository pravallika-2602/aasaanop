import { useState, useEffect } from 'react';
import { PatientPortal } from './PatientPortal';
import { ClinicPortal } from './ClinicPortal';
import { Doctor, Booking, DiagnosticBooking, MedicineOrder, Review, WhatsAppConversation, WalletTransaction } from './types';
import { Activity, ShieldCheck } from 'lucide-react';
import { supabase } from './supabaseClient';
import { triggerWhatsAppNotification } from './services/notificationService';

// Fallback seed data in case Supabase is not configured yet
const INITIAL_DOCTORS: Doctor[] = [
  {
    id: 'doc-1',
    name: 'Dr. Rajesh Verma',
    specialty: 'Cardiologist',
    degree: 'MBBS, MD (Cardiology)',
    experience: 15,
    photo: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=250&auto=format&fit=crop',
    bio: 'Dr. Rajesh Verma is a leading cardiologist in Udaipur with over 15 years of experience. He specializes in preventative cardiology, hypertension management, and non-invasive cardiac scans.',
    mciNumber: 'MCI-14392',
    rating: 4.8,
    reviewCount: 3,
    locations: [
      {
        facilityName: 'Care Clinic, Udaipur',
        address: '12, Shastri Circle, Opposite City Bank, Udaipur',
        mapLink: 'https://maps.google.com',
        fee: 500,
        timings: 'OPD: 10:00 AM - 01:00 PM (Mon-Sat)',
        nextSlot: 'Today 10:30 AM'
      },
      {
        facilityName: 'Udaipur City Hospital',
        address: 'Sector 5, Hiran Magri, Udaipur',
        mapLink: 'https://maps.google.com',
        fee: 600,
        timings: 'OPD: 02:30 PM - 05:00 PM (Mon-Fri)',
        nextSlot: 'Today 03:00 PM'
      }
    ]
  },
  {
    id: 'doc-2',
    name: 'Dr. Sunita Sharma',
    specialty: 'Pediatrician',
    degree: 'MBBS, DCH (Pediatrics)',
    experience: 10,
    photo: 'https://images.unsplash.com/photo-1594824813573-246434de83fb?q=80&w=250&auto=format&fit=crop',
    bio: 'Dr. Sunita Sharma has been practicing pediatrics for a decade. She is highly praised by parents for her gentle approach to infant care, immunizations, and pediatric allergy treatment.',
    mciNumber: 'MCI-22049',
    rating: 4.9,
    reviewCount: 2,
    locations: [
      {
        facilityName: 'Healing Touch Clinic',
        address: '42, Residency Road, Near Sardarpura, Udaipur',
        mapLink: 'https://maps.google.com',
        fee: 400,
        timings: 'OPD: 09:30 AM - 12:30 PM (Mon-Sat)',
        nextSlot: 'Today 11:30 AM'
      }
    ]
  }
];

const INITIAL_REVIEWS: Review[] = [
  { id: 'rev-1', doctorId: 'doc-1', reviewerName: 'Ramesh K.', rating: 5, comment: 'Excellent diagnostic experience. Dr. Verma spent time explaining my reports clearly.', date: '2026-05-10' },
  { id: 'rev-2', doctorId: 'doc-1', reviewerName: 'Sanjay P.', rating: 4, comment: 'Good clinical support. Long queue waiting, but care quality is premium.', date: '2026-05-12' }
];

function App() {
  const [activePortal, setActivePortal] = useState<'patient' | 'clinic'>('patient');

  // Shared Memory states
  const [doctors, setDoctors] = useState<Doctor[]>(INITIAL_DOCTORS);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [diagnostics, setDiagnostics] = useState<DiagnosticBooking[]>([]);
  const [medicineOrders, setMedicineOrders] = useState<MedicineOrder[]>([]);
  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>([]);
  const [conversations, setConversations] = useState<WhatsAppConversation[]>([]);
  const [chatMessages, setChatMessages] = useState<any[]>([]);

  // Active Patient info details
  const [patientPhone, setPatientPhone] = useState('9876543210');
  const [patientName, setPatientName] = useState('Ramesh Kumar');
  const [patientAge, setPatientAge] = useState('42');
  const [patientGender, setPatientGender] = useState('Male');
  const [patientLanguage, setPatientLanguage] = useState<'English' | 'Hindi'>('English');

  // 1. SUPABASE REAL-TIME SYNCHRONIZATION ENGINE
  useEffect(() => {
    const loadSupabaseData = async () => {
      try {
        // Fetch Doctors & Locations
        const { data: dbDocs, error: docErr } = await supabase
          .from('doctors')
          .select('*, locations:practice_locations(*)');
        
        if (dbDocs && !docErr && dbDocs.length > 0) {
          const mappedDocs: Doctor[] = dbDocs.map((doc: any) => ({
            id: doc.id,
            name: doc.name,
            specialty: doc.specialty,
            degree: doc.degree,
            experience: doc.experience,
            photo: doc.photo,
            bio: doc.bio,
            mciNumber: doc.mci_number || '',
            rating: Number(doc.rating || 5.0),
            reviewCount: doc.review_count || 0,
            locations: (doc.locations || []).map((loc: any) => ({
              facilityName: loc.facility_name,
              address: loc.address,
              mapLink: loc.map_link || '',
              fee: loc.fee,
              timings: loc.timings,
              nextSlot: loc.next_slot
            }))
          }));
          setDoctors(mappedDocs);
        }

        // Fetch Bookings
        const { data: dbBookings } = await supabase
          .from('bookings')
          .select('*')
          .order('created_at', { ascending: true });
        if (dbBookings) {
          const mappedBookings: Booking[] = dbBookings.map((b: any) => ({
            id: b.id,
            doctorId: b.doctor_id || '',
            doctorName: b.doctor_name,
            facilityName: b.facility_name,
            address: b.address,
            date: b.date,
            timeSlot: b.time_slot,
            patientName: b.patient_name,
            patientPhone: b.patient_phone,
            patientAge: b.patient_age,
            patientGender: b.patient_gender,
            reason: b.reason || '',
            companionSelected: b.companion_selected || false,
            companionFee: b.companion_fee || 0,
            consultationFee: b.consultation_fee,
            platformFee: b.platform_fee,
            totalPayable: b.total_payable,
            status: b.status as any,
            token: b.token,
            isWalkIn: b.is_walk_in || false,
            notes: b.notes || '',
            soapNotes: b.soap_notes || undefined,
            prescriptionImages: b.prescription_images || [],
            audioUrl: b.audio_url || '',
            followUpDate: b.follow_up_date || ''
          }));
          setBookings(mappedBookings);
        }

        // Fetch Reviews
        const { data: dbReviews } = await supabase.from('reviews').select('*');
        if (dbReviews) {
          const mappedReviews: Review[] = dbReviews.map((r: any) => ({
            id: r.id,
            doctorId: r.doctor_id,
            reviewerName: r.reviewer_name,
            rating: r.rating,
            comment: r.comment || '',
            date: r.date
          }));
          setReviews(mappedReviews);
        }

        // Fetch Diagnostics
        const { data: dbDiags } = await supabase.from('diagnostics').select('*');
        if (dbDiags) {
          const mappedDiags: DiagnosticBooking[] = dbDiags.map((d: any) => ({
            id: d.id,
            patientPhone: d.patient_phone,
            labId: d.lab_id,
            labName: d.lab_name,
            tests: d.tests || [],
            date: d.date,
            slot: d.slot,
            homeCollection: d.home_collection || false,
            testFee: d.test_fee,
            platformFee: d.platform_fee,
            homeCollectionFee: d.home_collection_fee || 0,
            totalPayable: d.total_payable,
            status: d.status as any,
            reportUrl: d.report_url || ''
          }));
          setDiagnostics(mappedDiags);
        }

        // Fetch Medicine Orders
        const { data: dbMeds } = await supabase.from('medicine_orders').select('*');
        if (dbMeds) {
          const mappedMeds: MedicineOrder[] = dbMeds.map((m: any) => ({
            id: m.id,
            patientPhone: m.patient_phone,
            medicines: m.medicines || [],
            deliveryMethod: m.delivery_method as any,
            medicineTotal: m.medicine_total,
            platformFee: m.platform_fee,
            deliveryFee: m.delivery_fee,
            totalPayable: m.total_payable,
            status: m.status as any,
            pharmacyName: m.pharmacy_name,
            date: m.date,
            prescriptionImage: m.prescription_image || ''
          }));
          setMedicineOrders(mappedMeds);
        }

        // Fetch Wallet Transactions
        const { data: dbWallet } = await supabase.from('wallet_transactions').select('*');
        if (dbWallet) {
          const mappedWallet: WalletTransaction[] = dbWallet.map((w: any) => ({
            id: w.id,
            doctorId: w.doctor_id,
            type: w.type as any,
            amount: w.amount,
            description: w.description,
            timestamp: w.timestamp
          }));
          setWalletTransactions(mappedWallet);
        }

        // Fetch WhatsApp Conversations
        const { data: dbConv } = await supabase.from('chat_conversations').select('*, messages:chat_messages(*)');
        if (dbConv) {
          const mappedConv: WhatsAppConversation[] = dbConv.map((c: any) => ({
            patientPhone: c.patient_phone,
            patientName: c.patient_name,
            isEscalated: c.is_escalated || false,
            lastMessageTime: c.last_message_time,
            unreadCount: c.unread_count || 0,
            messages: (c.messages || []).map((m: any) => ({
              id: m.id,
              patientPhone: m.patient_phone,
              patientName: m.patient_name,
              sender: m.sender as any,
              text: m.text,
              timestamp: m.timestamp
            })).sort((x: any, y: any) => x.id.localeCompare(y.id))
          }));
          setConversations(mappedConv);
        }
      } catch (err) {
        console.warn('Supabase DB connection not ready. Operating in frontend-fallback mode.');
      }
    };

    loadSupabaseData();

    // Set up Real-time channel listeners for bookings, conversation escalations, and chat logs
    const bookingsSub = supabase
      .channel('realtime:bookings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const raw = payload.new;
          const b: Booking = {
            id: raw.id,
            doctorId: raw.doctor_id || '',
            doctorName: raw.doctor_name,
            facilityName: raw.facility_name,
            address: raw.address,
            date: raw.date,
            timeSlot: raw.time_slot,
            patientName: raw.patient_name,
            patientPhone: raw.patient_phone,
            patientAge: raw.patient_age,
            patientGender: raw.patient_gender,
            reason: raw.reason || '',
            companionSelected: raw.companion_selected || false,
            companionFee: raw.companion_fee || 0,
            consultationFee: raw.consultation_fee,
            platformFee: raw.platform_fee,
            totalPayable: raw.total_payable,
            status: raw.status as any,
            token: raw.token,
            isWalkIn: raw.is_walk_in || false,
            notes: raw.notes || '',
            soapNotes: raw.soap_notes || undefined,
            prescriptionImages: raw.prescription_images || [],
            audioUrl: raw.audio_url || '',
            followUpDate: raw.follow_up_date || ''
          };
          setBookings(prev => {
            if (prev.some(item => item.id === b.id)) return prev;
            return [...prev, b];
          });
        } else if (payload.eventType === 'UPDATE') {
          const raw = payload.new;
          const b: Booking = {
            id: raw.id,
            doctorId: raw.doctor_id || '',
            doctorName: raw.doctor_name,
            facilityName: raw.facility_name,
            address: raw.address,
            date: raw.date,
            timeSlot: raw.time_slot,
            patientName: raw.patient_name,
            patientPhone: raw.patient_phone,
            patientAge: raw.patient_age,
            patientGender: raw.patient_gender,
            reason: raw.reason || '',
            companionSelected: raw.companion_selected || false,
            companionFee: raw.companion_fee || 0,
            consultationFee: raw.consultation_fee,
            platformFee: raw.platform_fee,
            totalPayable: raw.total_payable,
            status: raw.status as any,
            token: raw.token,
            isWalkIn: raw.is_walk_in || false,
            notes: raw.notes || '',
            soapNotes: raw.soap_notes || undefined,
            prescriptionImages: raw.prescription_images || [],
            audioUrl: raw.audio_url || '',
            followUpDate: raw.follow_up_date || ''
          };
          setBookings(prev => prev.map(item => item.id === b.id ? b : item));
        }
      })
      .subscribe();

    const conversationSub = supabase
      .channel('realtime:chat_conversations')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_conversations' }, (payload) => {
        if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
          const raw = payload.new;
          setConversations(prev => {
            const exists = prev.some(c => c.patientPhone === raw.patient_phone);
            if (exists) {
              return prev.map(c => c.patientPhone === raw.patient_phone ? {
                ...c,
                isEscalated: raw.is_escalated || false,
                unreadCount: raw.unread_count || 0
              } : c);
            } else {
              return [...prev, {
                patientPhone: raw.patient_phone,
                patientName: raw.patient_name,
                isEscalated: raw.is_escalated || false,
                lastMessageTime: raw.last_message_time,
                unreadCount: raw.unread_count || 0,
                messages: []
              }];
            }
          });
        }
      })
      .subscribe();

    const msgSub = supabase
      .channel('realtime:chat_messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        const m = payload.new;
        const msgObj = {
          id: m.id,
          patientPhone: m.patient_phone,
          patientName: m.patient_name,
          sender: m.sender as any,
          text: m.text,
          timestamp: m.timestamp
        };
        setConversations(prev => {
          return prev.map(c => {
            if (c.patientPhone === m.patient_phone) {
              if (c.messages.some(existing => existing.id === msgObj.id)) return c;
              return {
                ...c,
                lastMessageTime: m.timestamp,
                messages: [...c.messages, msgObj].sort((x, y) => x.id.localeCompare(y.id))
              };
            }
            return c;
          });
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(bookingsSub);
      supabase.removeChannel(conversationSub);
      supabase.removeChannel(msgSub);
    };
  }, []);

  // Sync Clinic Inbox with Patient WhatsApp Sandbox messages
  useEffect(() => {
    const thread = conversations.find(c => c.patientPhone === patientPhone);
    if (thread) {
      setChatMessages(thread.messages);
    }
  }, [conversations, patientPhone]);

  // WhatsApp dispatcher utility connecting directly to Twilio/MSG91 APIs & Supabase Db
  const sendWhatsAppNotification = async (phone: string, text: string, sender: 'patient' | 'bot' | 'human' | 'system' = 'bot') => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const msgId = `MSG-${Math.floor(100000 + Math.random() * 900000)}`;
    const newMsg = {
      id: msgId,
      patientPhone: phone,
      patientName: patientName,
      sender: sender,
      text: text,
      timestamp: timeStr
    };

    // Update in-memory state
    setConversations(prev => {
      const exists = prev.some(c => c.patientPhone === phone);
      if (exists) {
        return prev.map(c => {
          if (c.patientPhone === phone) {
            return {
              ...c,
              lastMessageTime: timeStr,
              messages: [...c.messages, newMsg]
            };
          }
          return c;
        });
      } else {
        return [...prev, {
          patientPhone: phone,
          patientName: patientName,
          isEscalated: false,
          lastMessageTime: timeStr,
          unreadCount: 0,
          messages: [newMsg]
        }];
      }
    });

    // Production: Write to database & Dispatch Twilio/MSG91 payload
    try {
      // Upsert conversation parent
      await supabase.from('chat_conversations').upsert({
        patient_phone: phone,
        patient_name: patientName,
        last_message_time: timeStr,
        unread_count: 0
      });

      // Insert message child
      await supabase.from('chat_messages').insert({
        id: msgId,
        patient_phone: phone,
        patient_name: patientName,
        sender: sender,
        text: text,
        timestamp: timeStr
      });

      // Fire Twilio/MSG91 HTTP dispatch if sender is bot or human (not patient text)
      if (sender === 'bot' || sender === 'human') {
        await triggerWhatsAppNotification(phone, text);
      }
    } catch (e) {
      console.warn('Offline Sync: Outgoing messaging written in memory only.', e);
    }
  };

  // Add Patient doctor booking
  const handleAddBooking = async (booking: Booking) => {
    setBookings(prev => [...prev, booking]);
    
    // Save to Supabase Database
    try {
      await supabase.from('bookings').insert({
        id: booking.id,
        doctor_id: booking.doctorId || null,
        doctor_name: booking.doctorName,
        facility_name: booking.facilityName,
        address: booking.address,
        date: booking.date,
        time_slot: booking.timeSlot,
        patient_name: booking.patientName,
        patient_phone: booking.patientPhone,
        patient_age: booking.patientAge,
        patient_gender: booking.patientGender,
        reason: booking.reason,
        companion_selected: booking.companionSelected,
        companion_fee: booking.companionFee,
        consultation_fee: booking.consultationFee,
        platform_fee: booking.platformFee,
        total_payable: booking.totalPayable,
        status: booking.status,
        token: booking.token,
        is_walk_in: booking.isWalkIn,
        notes: booking.notes || null,
        soap_notes: booking.soapNotes || null,
        prescription_images: booking.prescriptionImages || [],
        audio_url: booking.audioUrl || null,
        follow_up_date: booking.followUpDate || null
      });
    } catch (e) {
      console.warn('Database offline: Saved booking to memory.', e);
    }
    
    // Auto-generate instant confirmation WhatsApp
    const confMsg = patientLanguage === 'Hindi'
      ? `✅ अपॉइंटमेंट की पुष्टि हो गई!\n\nडॉक्टर: ${booking.doctorName}\nक्लीनिक: ${booking.facilityName}\nदिनांक: ${booking.date}\nसमय: ${booking.timeSlot}\nटोकन नंबर: ${booking.token}\n\nदिशा-निर्देश: ${booking.address}`
      : `✅ Appointment Confirmed!\n\nDoctor: ${booking.doctorName}\nFacility: ${booking.facilityName}\nDate: ${booking.date}\nTime: ${booking.timeSlot}\nToken Number: ${booking.token}\n\nMap Link: ${booking.address}`;
    
    const receiptMsg = patientLanguage === 'Hindi'
      ? `📄 भुगतान रसीद:\nपरामर्श शुल्क: ₹${booking.consultationFee}\nप्लेटफ़ॉर्म शुल्क (4%): ₹${booking.platformFee}\nसाथी शुल्क: ₹${booking.companionFee}\nकुल भुगतान किया गया: ₹${booking.totalPayable}\nट्रांजैक्शन आईडी: TXN-${Math.floor(100000 + Math.random()*900000)}`
      : `📄 Payment Receipt:\nConsultation Fee: Rs. ${booking.consultationFee}\nPlatform Fee (4%): Rs. ${booking.platformFee}\nCompanion Fee: Rs. ${booking.companionFee}\nTotal Paid: Rs. ${booking.totalPayable}\nTransaction Ref: TXN-${Math.floor(100000 + Math.random()*900000)}`;

    sendWhatsAppNotification(booking.patientPhone, confMsg, 'bot');
    
    setTimeout(() => {
      sendWhatsAppNotification(booking.patientPhone, receiptMsg, 'bot');
    }, 1200);

    if (booking.companionSelected) {
      setTimeout(() => {
        const compMsg = patientLanguage === 'Hindi'
          ? `🤝 मेडिकल साथी आवंटित किया गया!\n\nनाम: सुमित शर्मा (प्रशिक्षित नर्स)\nसंपर्क: +91 9988776655\n\nवह आपकी नियुक्ति के 30 मिनट पहले आपके पते पर पहुँच जाएंगे।`
          : `🤝 Medical Companion Allocated!\n\nCompanion: Sumit Sharma (Trained Assistant)\nContact: +91 9988776655\n\nThey will arrive at your address 30 minutes before your scheduled slot.`;
        sendWhatsAppNotification(booking.patientPhone, compMsg, 'bot');
      }, 4000);
    }
  };

  // Proportional refund logic based on PRD tiers
  const handleCancelBooking = async (bookingId: string, refundRate: number) => {
    setBookings(prev => prev.map(b => {
      if (b.id === bookingId) {
        const refundAmt = Math.round(b.totalPayable * refundRate);
        
        // Dispatch Refund confirmation message
        const cancelMsg = patientLanguage === 'Hindi'
          ? `⚠️ अपॉइंटमेंट रद्द कर दिया गया (ID: ${b.id}).\nधनवापसी दर: ${refundRate * 100}%\nवापस की जाने वाली राशि: ₹${refundAmt}\nयह राशि 5-7 कार्य दिवसों में आपके बैंक खाते में जमा हो जाएगी।`
          : `⚠️ Appointment Cancelled (ID: ${b.id}).\nRefund Tier: ${refundRate * 100}%\nRefund Value: Rs. ${refundAmt}\nThis will reflect in your account within 5-7 working days.`;
        
        sendWhatsAppNotification(b.patientPhone, cancelMsg, 'bot');
        return { ...b, status: 'Cancelled' as const };
      }
      return b;
    }));

    try {
      await supabase.from('bookings').update({ status: 'Cancelled' }).eq('id', bookingId);
    } catch (e) {
      console.warn('Database offline: Updated cancellation status locally.', e);
    }
  };

  // Add Walk-in booking from Clinic portal
  const handleAddWalkInBooking = async (booking: Booking) => {
    setBookings(prev => [...prev, booking]);
    
    try {
      await supabase.from('bookings').insert({
        id: booking.id,
        doctor_id: booking.doctorId || null,
        doctor_name: booking.doctorName,
        facility_name: booking.facilityName,
        address: booking.address,
        date: booking.date,
        time_slot: booking.timeSlot,
        patient_name: booking.patientName,
        patient_phone: booking.patientPhone,
        patient_age: booking.patientAge,
        patient_gender: booking.patientGender,
        reason: booking.reason,
        companion_selected: booking.companionSelected,
        companion_fee: booking.companionFee,
        consultation_fee: booking.consultationFee,
        platform_fee: booking.platformFee,
        total_payable: booking.totalPayable,
        status: booking.status,
        token: booking.token,
        is_walk_in: booking.isWalkIn,
        notes: booking.notes || null,
        soap_notes: booking.soapNotes || null,
        prescription_images: booking.prescriptionImages || [],
        audio_url: booking.audioUrl || null,
        follow_up_date: booking.followUpDate || null
      });
    } catch (e) {
      console.warn('Database offline: Walk-in registered locally.', e);
    }

    const msg = `✅ AasaanOp Walk-In Token Assigned!\n\nDoctor: ${booking.doctorName}\nFacility: ${booking.facilityName}\nToken: ${booking.token}\nAssigned Slot: ${booking.timeSlot}\n\nPlease reach 10 minutes before your slot.`;
    sendWhatsAppNotification(booking.patientPhone, msg, 'bot');
  };

  // Add Diagnostic Booking
  const handleAddDiagnostic = async (diag: DiagnosticBooking) => {
    setDiagnostics(prev => [...prev, diag]);
    
    try {
      await supabase.from('diagnostics').insert({
        id: diag.id,
        patient_phone: diag.patientPhone,
        lab_id: diag.labId,
        lab_name: diag.labName,
        tests: diag.tests,
        date: diag.date,
        slot: diag.slot,
        home_collection: diag.homeCollection,
        test_fee: diag.testFee,
        platform_fee: diag.platformFee,
        home_collection_fee: diag.homeCollectionFee,
        total_payable: diag.totalPayable,
        status: diag.status
      });
    } catch (e) {
      console.warn('Database offline: Diagnostics logged in memory.', e);
    }

    const msg = `🔬 Diagnostic Lab Slot Confirmed!\n\nLab: ${diag.labName}\nDate: ${diag.date}\nSlot: ${diag.slot}\nHome Collection: ${diag.homeCollection ? 'Yes' : 'No'}\nTotal Paid: Rs. ${diag.totalPayable}`;
    sendWhatsAppNotification(diag.patientPhone, msg, 'bot');

    // If Tier 1 lab (digital), simulate auto-upload report in 10 seconds
    if (diag.labId === 'lab-1') {
      setTimeout(async () => {
        const reportUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
        setDiagnostics(current => current.map(item => {
          if (item.id === diag.id) {
            const textMsg = `📄 Digital Report Ready!\nYour test reports for ${diag.tests.map(t=>t.name).join(', ')} at ${diag.labName} have been processed and synced to your Lifelong Medical History.`;
            sendWhatsAppNotification(diag.patientPhone, textMsg, 'bot');
            return { ...item, status: 'Report Uploaded', reportUrl: reportUrl };
          }
          return item;
        }));

        try {
          await supabase.from('diagnostics').update({ status: 'Report Uploaded', report_url: reportUrl }).eq('id', diag.id);
        } catch (e) {
          console.warn('Offline report sync bypassed.');
        }
      }, 10000);
    }
  };

  // Add Medicine Order
  const handleAddMedicineOrder = async (order: MedicineOrder) => {
    setMedicineOrders(prev => [...prev, order]);

    try {
      await supabase.from('medicine_orders').insert({
        id: order.id,
        patient_phone: order.patientPhone,
        medicines: order.medicines,
        delivery_method: order.deliveryMethod,
        medicine_total: order.medicineTotal,
        platform_fee: order.platformFee,
        delivery_fee: order.deliveryFee,
        total_payable: order.totalPayable,
        status: order.status,
        pharmacy_name: order.pharmacyName,
        date: order.date,
        prescription_image: order.prescriptionImage || null
      });
    } catch (e) {
      console.warn('Database offline: Medicine order recorded in memory.', e);
    }
    
    const msg = `💊 Medicine Order Placed!\n\nID: ${order.id}\nPharmacy: ${order.pharmacyName}\nDelivery Type: ${order.deliveryMethod}\nTotal Paid: Rs. ${order.totalPayable}`;
    sendWhatsAppNotification(order.patientPhone, msg, 'bot');

    if (order.deliveryMethod === 'Drone') {
      setTimeout(async () => {
        setMedicineOrders(current => current.map(item => {
          if (item.id === order.id) {
            sendWhatsAppNotification(order.patientPhone, `🚁 Drone Dispatched!\nYour order ${order.id} has taken off. Coordinates locked for delivery coordinates.`, 'bot');
            return { ...item, status: 'Drone Dispatched' };
          }
          return item;
        }));
        try { await supabase.from('medicine_orders').update({ status: 'Drone Dispatched' }).eq('id', order.id); } catch(e){}
      }, 8000);

      setTimeout(async () => {
        setMedicineOrders(current => current.map(item => {
          if (item.id === order.id) {
            sendWhatsAppNotification(order.patientPhone, `✓ Delivered!\nDrone has safely released your medicine package at your doorstep.`, 'bot');
            return { ...item, status: 'Delivered' };
          }
          return item;
        }));
        try { await supabase.from('medicine_orders').update({ status: 'Delivered' }).eq('id', order.id); } catch(e){}
      }, 16000);
    } else {
      setTimeout(async () => {
        setMedicineOrders(current => current.map(item => {
          if (item.id === order.id) {
            sendWhatsAppNotification(order.patientPhone, `🚴 Courier en route!\nDelivery boy Sumit is carrying your medicine package. Contact: +91 9001122334.`, 'bot');
            return { ...item, status: 'Out for Delivery' };
          }
          return item;
        }));
        try { await supabase.from('medicine_orders').update({ status: 'Out for Delivery' }).eq('id', order.id); } catch(e){}
      }, 10000);
    }
  };

  // Submit verified reviews to Supabase
  const handleAddReview = async (review: Review) => {
    setReviews(prev => [...prev, review]);

    try {
      await supabase.from('reviews').insert({
        id: review.id,
        doctor_id: review.doctorId,
        reviewer_name: review.reviewerName,
        rating: review.rating,
        comment: review.comment
      });
    } catch (e) {
      console.warn('Database offline: Review saved locally.', e);
    }
    
    // Recalculate average star ratings and reviewCounts
    setDoctors(prevDocs => prevDocs.map(doc => {
      if (doc.id === review.doctorId) {
        const relevantReviews = [...reviews.filter(r => r.doctorId === doc.id), review];
        const avg = relevantReviews.reduce((sum, r) => sum + r.rating, 0) / relevantReviews.length;
        return {
          ...doc,
          rating: Number(avg.toFixed(1)),
          reviewCount: relevantReviews.length
        };
      }
      return doc;
    }));
  };

  // Update Booking details from Clinic (e.g. Consult completed)
  const handleUpdateBookingStatus = async (id: string, status: Booking['status'], extra?: Partial<Booking>) => {
    setBookings(prev => prev.map(b => {
      if (b.id === id) {
        if (status === 'Completed' && extra?.prescriptionImages) {
          const rxMsg = `💊 Consultation Prescription Ready!\n\nDr. ${b.doctorName} has uploaded your prescription file.\nView or download it in your Lifelong Medical History panel on AasaanOp.`;
          sendWhatsAppNotification(b.patientPhone, rxMsg, 'bot');
        }
        return { ...b, status: status, ...extra };
      }
      return b;
    }));

    try {
      const dbPayload: any = { status };
      if (extra?.notes) dbPayload.notes = extra.notes;
      if (extra?.soapNotes) dbPayload.soap_notes = extra.soapNotes;
      if (extra?.prescriptionImages) dbPayload.prescription_images = extra.prescriptionImages;
      if (extra?.audioUrl) dbPayload.audio_url = extra.audioUrl;
      if (extra?.followUpDate) dbPayload.follow_up_date = extra.followUpDate;

      await supabase.from('bookings').update(dbPayload).eq('id', id);
    } catch (e) {
      console.warn('Database offline: Consult status completed in memory.', e);
    }
  };

  // Add wallet transaction log
  const handleAddWalletTransaction = async (tx: WalletTransaction) => {
    setWalletTransactions(prev => [...prev, tx]);
    try {
      await supabase.from('wallet_transactions').insert({
        id: tx.id,
        doctor_id: tx.doctorId,
        type: tx.type,
        amount: tx.amount,
        description: tx.description
      });
    } catch(e){}
  };

  const handleSendClinicWhatsAppMessage = (phone: string, text: string, sender: 'bot' | 'human') => {
    sendWhatsAppNotification(phone, text, sender);
  };

  const handleMarkEscalationResolved = async (phone: string) => {
    setConversations(prev => prev.map(c => {
      if (c.patientPhone === phone) {
        return { ...c, isEscalated: false };
      }
      return c;
    }));

    try {
      await supabase.from('chat_conversations').update({ is_escalated: false }).eq('patient_phone', phone);
    } catch(e){}
  };

  // Patient sends message to Chatbot Sandbox
  const handleSendPatientChatMessage = async (text: string) => {
    sendWhatsAppNotification(patientPhone, text, 'patient');

    setTimeout(() => {
      let botResponse = '';
      let triggerEscalation = false;

      if (text.trim() === '1' || text.trim() === '2' || text.trim() === '3') {
        const chosenSlot = text.trim() === '1' ? '10:30 AM' : text.trim() === '2' ? '11:30 AM' : '03:00 PM';
        botResponse = `✓ Follow-Up slot confirmed!\nYour appointment on the selected date at ${chosenSlot} is booked. Token prefix added to Clinic queue.`;
      } else if (text.toLowerCase().includes('help') || text.toLowerCase().includes('appoint') || text.toLowerCase().includes('doctor')) {
        botResponse = `Hello! I can assist you with booking or follow-up schedules. Please specify the doctor or clinic you want to reach.`;
      } else {
        botResponse = `🤖 Aasaan Bot: I couldn't fully process that request. Let me patch you through to Dr. Verma's clinic staff. They will reply to you here shortly.`;
        triggerEscalation = true;
      }

      sendWhatsAppNotification(patientPhone, botResponse, 'bot');

      if (triggerEscalation) {
        setConversations(prev => prev.map(c => {
          if (c.patientPhone === patientPhone) {
            return { ...c, isEscalated: true };
          }
          return c;
        }));
        
        supabase.from('chat_conversations').update({ is_escalated: true }).eq('patient_phone', patientPhone).then(() => {});
      }
    }, 1200);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Portal Switcher Header Bar */}
      <header className="portal-switcher">
        <div className="portal-nav">
          <div className="portal-logo" style={{ color: 'white' }}>
            <Activity size={24} style={{ color: 'var(--accent-primary)' }} />
            <span>AasaanOp <span style={{ color: 'var(--accent-primary)', fontSize: '0.8rem', fontWeight: 600 }}>Ecosystem Demo</span></span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <ShieldCheck size={16} style={{ color: 'var(--accent-success)' }} /> DPDPA & MCI Compliance Guard Active
            </div>
            
            <div className="portal-tabs">
              <button 
                className={`portal-tab-btn ${activePortal === 'patient' ? 'active' : ''}`}
                onClick={() => setActivePortal('patient')}
              >
                📱 Patient App
              </button>
              <button 
                className={`portal-tab-btn ${activePortal === 'clinic' ? 'active' : ''}`}
                onClick={() => setActivePortal('clinic')}
              >
                🏢 Clinic Hub (Web)
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Portals Routes Wrapper */}
      <main style={{ flex: 1 }}>
        {activePortal === 'patient' ? (
          <PatientPortal
            doctors={doctors}
            bookings={bookings}
            diagnostics={diagnostics}
            medicineOrders={medicineOrders}
            reviews={reviews}
            onAddBooking={handleAddBooking}
            onCancelBooking={handleCancelBooking}
            onAddDiagnostic={handleAddDiagnostic}
            onAddMedicineOrder={handleAddMedicineOrder}
            onAddReview={handleAddReview}
            patientPhone={patientPhone}
            setPatientPhone={setPatientPhone}
            patientName={patientName}
            setPatientName={setPatientName}
            patientAge={patientAge}
            setPatientAge={setPatientAge}
            patientGender={patientGender}
            setPatientGender={setPatientGender}
            patientLanguage={patientLanguage}
            setPatientLanguage={setPatientLanguage}
            onSendChatMessage={handleSendPatientChatMessage}
            chatMessages={chatMessages}
          />
        ) : (
          <ClinicPortal
            doctors={doctors}
            bookings={bookings}
            walletTransactions={walletTransactions}
            conversations={conversations}
            onUpdateBookingStatus={handleUpdateBookingStatus}
            onAddWalkInBooking={handleAddWalkInBooking}
            onAddWalletTransaction={handleAddWalletTransaction}
            onSendClinicWhatsAppMessage={handleSendClinicWhatsAppMessage}
            onMarkEscalationResolved={handleMarkEscalationResolved}
          />
        )}
      </main>

    </div>
  );
}

export default App;
