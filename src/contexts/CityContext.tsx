import { createContext, useCallback, useContext, useEffect, useState, ReactNode, useRef } from "react";
import { patientService } from "@/modules/patient/patient.service";
import { toast } from "sonner";

export interface City {
  id: string;
  name: string;
  state: string;
  district_id: string | null;
  district_name?: string;
  state_name?: string;
}

interface CityContextType {
  cities: City[];
  selectedCity: City | null;
  detecting: boolean;
  setSelectedCity: (city: City | null) => void;
  detectLiveLocation: () => Promise<void>;
}

const CityContext = createContext<CityContextType>({
  cities: [],
  selectedCity: null,
  detecting: false,
  setSelectedCity: () => { },
  detectLiveLocation: async () => { }
});

export const useCity = () => useContext(CityContext);

export function CityProvider({ children }: { children: ReactNode }) {
  const [cities, setCities] = useState<City[]>([]);
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [detecting, setDetecting] = useState(false);

  // ✅ Prevent repeated GPS detection
  const detectionRan = useRef(false);

  const detectLiveLocation = useCallback(async (cityList?: City[]) => {
    const list = cityList ?? cities;
    if (!list.length) return;
    setDetecting(true);

    const tryDetect = () => new Promise<void>((resolve) => {
      if (!navigator.geolocation) {
        resolve();
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;

            // 2️⃣ Convert GPS → City Name (Reverse Geocoding)
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`, {
              headers: { "Accept-Language": "en" }
            });

            const geo = await res.json();
            const address = geo.address || {};

            // 🚀 Correct Display Logic Priority
            const cityName = (address.city || address.town || address.village || address.suburb || "").toLowerCase();
            const districtName = (address.state_district || address.district || address.city_district || "").toLowerCase();
            const stateName = (address.state || "").toLowerCase();

            // Store full metadata as requested
            const locationMeta = {
              lat: latitude,
              lng: longitude,
              cityName: cityName || districtName,
              stateName: address.state,
              districtName: address.state_district || address.district
            };

            console.log("📍 GPS Detected (Full Meta):", locationMeta);
            console.log("UI Location Target:", cityName || districtName);

            // 7️⃣ UX Best Practice: Filter for service area (AP/TG)
            const isServiceArea =
              stateName.includes("andhra") ||
              stateName.includes("telangana") ||
              stateName.includes("hyderabad");

            if (!isServiceArea) {
              console.warn("Location outside service area:", stateName);
              resolve();
              return;
            }

            // --- PRIORITY MATCHING ALGORITHM (Fix Guntur vs Tenali) ---

            // 1. Priority: Exact City Name Match
            let match = list.find(c => c.name.toLowerCase() === cityName);

            // 2. Fallback: Partial City Name Match
            if (!match && cityName) {
              match = list.find(
                c =>
                  cityName.includes(c.name.toLowerCase()) ||
                  c.name.toLowerCase().includes(cityName)
              );
            }

            // 3. Fallback: District Match
            if (!match && districtName) {
              match = list.find(
                c =>
                  c.name.toLowerCase() === districtName ||
                  districtName.includes(c.name.toLowerCase())
              );
            }

            if (match) {
              // ✅ Prevent repeated state updates
              if (selectedCity?.id !== match.id) {
                setSelectedCity(match);
                localStorage.setItem("aasaanop_selected_city_id", match.id);
                toast.success(`📍 ${match.name}${address.state ? `, ${address.state}` : ""}`);
              }
            } else {
              toast.info(
                `Location detected: ${cityName || districtName}, but not yet active in AasaanOp.`
              );
            }
          } catch (err) {
            console.error("Reverse geocode failed:", err);
          } finally {
            resolve();
          }
        },

        async (err) => {
          console.warn("GPS failed, falling back to IP:", err.message);

          // 6️⃣ Fallback Strategy: Attempt IP-based location if GPS fails
          try {
            const ipRes = await fetch("https://ip-api.com/json/?fields=city,regionName");
            const ipData = await ipRes.json();

            const cityName = (ipData.city || "").toLowerCase();
            const stateName = (ipData.regionName || "").toLowerCase();

            if (
              stateName.includes("andhra") ||
              stateName.includes("telangana")
            ) {
              const match = list.find(
                c =>
                  c.name.toLowerCase() === cityName ||
                  cityName.includes(c.name.toLowerCase())
              );

              if (match) {
                // ✅ Prevent repeated state updates
                if (selectedCity?.id !== match.id) {
                  setSelectedCity(match);
                  localStorage.setItem("aasaanop_selected_city_id", match.id);
                  toast.success(`Location detected (IP): ${match.name}`);
                }
              }
            }
          } catch (ipErr) {
            console.warn("IP fallback detection failed:", ipErr);
          }

          resolve();
        },

        // 1️⃣ Browser Geolocation options
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    });

    await tryDetect();
    setDetecting(false);
  }, [cities, selectedCity]);

  useEffect(() => {

    // ✅ Prevent repeated execution
    if (detectionRan.current) return;
    detectionRan.current = true;

    // Run once on mount: Saved city → GPS detection → nothing
    patientService.getAllActiveCities().then(({ data }) => {
      if (!data?.length) return;

      type CityRow = {
        id: string;
        name: string;
        state: string;
        district_id: string | null;
        districts?: {
          name?: string | null;
          states?: { name?: string | null } | null
        } | null;
      };

      const list: City[] = (data as CityRow[]).map((c) => ({
        id: c.id,
        name: c.name,
        state: c.state,
        district_id: c.district_id,
        district_name: c.districts?.name ?? undefined,
        state_name: c.districts?.states?.name ?? c.state,
      }));

      setCities(list);

      const savedCityId = localStorage.getItem("aasaanop_selected_city_id");

      if (savedCityId) {
        const match = list.find(c => c.id === savedCityId);

        if (match) {
          setSelectedCity(match);
          return;
        }
      }

      // Pass list directly — avoids depending on cities state
      detectLiveLocation(list);
    });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSetSelectedCity = (city: City | null) => {
    setSelectedCity(city);

    if (city) {
      localStorage.setItem("aasaanop_selected_city_id", city.id);
    } else {
      localStorage.removeItem("aasaanop_selected_city_id");
    }
  };

  return (
    <CityContext.Provider
      value={{
        cities,
        selectedCity,
        detecting,
        setSelectedCity: handleSetSelectedCity,
        detectLiveLocation
      }}
    >
      {children}
    </CityContext.Provider>
  );
}