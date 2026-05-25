import { Toaster } from "@/shared/components/ui/toaster";
import { Toaster as Sonner } from "@/shared/components/ui/sonner";
import { TooltipProvider } from "@/shared/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { CityProvider } from "@/contexts/CityContext";
import ProtectedRoute from "@/shared/components/ProtectedRoute";
import ScrollToTop from "@/shared/components/ScrollToTop";
import Index from "./apps/patient/pages/Index";
import Login from "./apps/patient/pages/Login";
import Register from "./apps/patient/pages/Register";
import PartnerJoin from "./apps/patient/pages/PartnerJoin";
import Doctors from "./apps/patient/pages/Doctors";
import Hospitals from "./apps/patient/pages/Hospitals";
import Scans from "./apps/patient/pages/Scans";
import Labs from "./apps/patient/pages/Labs";
import DoctorProfile from "./apps/patient/pages/DoctorProfile";
import HospitalProfile from "./apps/patient/pages/HospitalProfile";
import Booking from "./apps/patient/pages/Booking";
import MyBookings from "./apps/patient/pages/MyBookings";
import Profile from "./apps/patient/pages/Profile";
import MedicalReports from "./apps/patient/pages/MedicalReports";
import Prescriptions from "./apps/patient/pages/Prescriptions";
import Support from "./apps/patient/pages/Support";
import TicketDetail from "./apps/patient/pages/TicketDetail";
import ReviewPage from "./apps/patient/pages/ReviewPage";
import Terms from "./apps/patient/pages/Terms";
import Privacy from "./apps/patient/pages/Privacy";
import Refund from "./apps/patient/pages/Refund";
import Disclaimer from "./apps/patient/pages/Disclaimer";
import AboutUs from "./apps/patient/pages/AboutUs";
import DataSecurity from "./apps/patient/pages/DataSecurity";
import Cookies from "./apps/patient/pages/Cookies";
import Specialities from "./apps/patient/pages/Specialities";
import GlobalSearch from "./apps/patient/pages/GlobalSearch";
import NotFound from "./apps/patient/pages/NotFound";
import AdminApp from "./apps/admin/App";
import HospitalApp from "./apps/hospital/App";
import ClinicApp from "./apps/clinic/App";
import DoctorApp from "./apps/doctor/App";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Dashboard Domains (Strictly Isolated) */}
          <Route path="/admin/*" element={<AdminApp />} />
          <Route path="/hospital/*" element={<HospitalApp />} />
          <Route path="/clinic/*" element={<ClinicApp />} />
          <Route path="/doctor/*" element={<DoctorApp />} />

          {/* Patient Domain (Wrapped in Patient Contexts) */}
          <Route
            path="*"
            element={
              <AuthProvider>
                <CityProvider>
                  <Routes>
                    {/* Public */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/join" element={<PartnerJoin />} />

                    {/* Legal / Info */}
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/refund" element={<Refund />} />
                    <Route path="/disclaimer" element={<Disclaimer />} />
                    <Route path="/about" element={<AboutUs />} />
                    <Route path="/data-security" element={<DataSecurity />} />
                    <Route path="/cookies" element={<Cookies />} />

                    {/* Semi-public: service discovery */}
                    <Route path="/doctors" element={<Doctors />} />
                    <Route path="/hospitals" element={<Hospitals />} />
                    <Route path="/scans" element={<Scans />} />
                    <Route path="/labs" element={<Labs />} />
                    <Route path="/specialities" element={<Specialities />} />
                    <Route path="/search" element={<GlobalSearch />} />
                    <Route path="/doctors/:id" element={<DoctorProfile />} />
                    <Route path="/hospitals/:id" element={<HospitalProfile />} />

                    {/* Protected Patient Routes */}
                    <Route path="/" element={<Index />} />
                    <Route
                      path="/book/:type/:entityId"
                      element={
                        <ProtectedRoute>
                          <Booking />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/bookings"
                      element={
                        <ProtectedRoute>
                          <MyBookings />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <Profile />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/reports"
                      element={
                        <ProtectedRoute>
                          <MedicalReports />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/prescriptions"
                      element={
                        <ProtectedRoute>
                          <Prescriptions />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/support"
                      element={
                        <ProtectedRoute>
                          <Support />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/support/:id"
                      element={
                        <ProtectedRoute>
                          <TicketDetail />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/review/:bookingId"
                      element={
                        <ProtectedRoute>
                          <ReviewPage />
                        </ProtectedRoute>
                      }
                    />

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </CityProvider>
              </AuthProvider>
            }
          />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
