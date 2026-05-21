export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  degree: string;
  experience: number;
  photo: string;
  bio: string;
  mciNumber: string;
  rating: number;
  reviewCount: number;
  locations: PracticeLocation[];
}

export interface PracticeLocation {
  facilityName: string;
  address: string;
  mapLink: string;
  fee: number;
  timings: string;
  nextSlot: string;
}

export interface Review {
  id: string;
  doctorId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Booking {
  id: string;
  doctorId: string;
  doctorName: string;
  facilityName: string;
  address: string;
  date: string;
  timeSlot: string;
  patientName: string;
  patientPhone: string;
  patientAge: string;
  patientGender: string;
  reason: string;
  companionSelected: boolean;
  companionFee: number;
  consultationFee: number;
  platformFee: number;
  totalPayable: number;
  status: 'Waiting' | 'In Consultation' | 'Completed' | 'No-Show' | 'Cancelled';
  token: string;
  isWalkIn: boolean;
  notes?: string;
  soapNotes?: SoapNotes;
  prescriptionImages?: string[];
  audioUrl?: string;
  followUpDate?: string;
}

export interface SoapNotes {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  medicines: string[];
}

export interface MedicalRecord {
  id: string;
  patientPhone: string;
  date: string;
  type: 'appointment' | 'test' | 'medicine' | 'upload';
  providerName: string;
  summary: string;
  prescriptionImages?: string[];
  medicines?: string[];
  reportUrl?: string;
  fileName?: string;
  fileSize?: string;
}

export interface LabTest {
  id: string;
  name: string;
  category: string;
  price: number;
}

export interface LabPartner {
  id: string;
  name: string;
  address: string;
  rating: number;
  turnaroundTime: string;
  tier: 1 | 2;
  homeCollectionAvailable: boolean;
  homeCollectionFee: number;
  tests: LabTest[];
}

export interface DiagnosticBooking {
  id: string;
  patientPhone: string;
  labId: string;
  labName: string;
  tests: LabTest[];
  date: string;
  slot: string;
  homeCollection: boolean;
  testFee: number;
  platformFee: number;
  homeCollectionFee: number;
  totalPayable: number;
  status: 'Confirmed' | 'Sample Collected' | 'Report Uploaded' | 'Cancelled';
  reportUrl?: string;
}

export interface MedicineOrder {
  id: string;
  patientPhone: string;
  medicines: { name: string; quantity: number; price: number }[];
  deliveryMethod: 'Standard' | 'Drone';
  medicineTotal: number;
  platformFee: number;
  deliveryFee: number;
  totalPayable: number;
  status: 'Order Placed' | 'Confirmed' | 'Packed' | 'Out for Delivery' | 'Delivered' | 'Drone Dispatched' | 'In Flight';
  pharmacyName: string;
  date: string;
  prescriptionImage?: string;
}

export interface ChatMessage {
  id: string;
  patientPhone: string;
  patientName: string;
  sender: 'patient' | 'system' | 'bot' | 'human';
  text: string;
  timestamp: string;
}

export interface WhatsAppConversation {
  patientPhone: string;
  patientName: string;
  isEscalated: boolean;
  lastMessageTime: string;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface WalletTransaction {
  id: string;
  doctorId: string;
  type: 'topup' | 'message_fee' | 'monthly_fee';
  amount: number;
  description: string;
  timestamp: string;
}
