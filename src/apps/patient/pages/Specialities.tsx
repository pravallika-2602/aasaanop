import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";

const ALL_SPECIALITIES = [
  { name: "General Physician", desc: "Primary care & common illness", image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=300&q=80" },
  { name: "Cardiologist", desc: "Heart & cardiovascular health", image: "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=300&q=80" },
  { name: "Orthopedic", desc: "Bones, joints & muscles", image: "https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=300&q=80" },
  { name: "Dermatologist", desc: "Skin, hair & nail care", image: "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?w=300&q=80" },
  { name: "Gynecologist", desc: "Women's health & maternity", image: "https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=300&q=80" },
  { name: "Pediatrician", desc: "Child & infant health", image: "https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?w=300&q=80" },
  { name: "Neurologist", desc: "Brain & nervous system", image: "https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=300&q=80" },
  { name: "ENT", desc: "Ear, nose & throat", image: "https://images.unsplash.com/photo-1603398938378-e54eab446dde?w=300&q=80" },
  { name: "Ophthalmologist", desc: "Eye care & vision", image: "https://images.unsplash.com/photo-1516069677018-378515003435?w=300&q=80" },
  { name: "Psychiatrist", desc: "Mental health & wellbeing", image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&q=80" },
  { name: "Dentist", desc: "Oral & dental health", image: "https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=300&q=80" },
  { name: "Urologist", desc: "Urinary tract & kidney", image: "https://images.unsplash.com/photo-1579154204601-01588f351e67?w=300&q=80" },
  { name: "Gastroenterologist", desc: "Digestive system & gut health", image: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=300&q=80" },
  { name: "Endocrinologist", desc: "Hormones & metabolism", image: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=300&q=80" },
  { name: "Pulmonologist", desc: "Lungs & respiratory health", image: "https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?w=300&q=80" },
  { name: "Oncologist", desc: "Cancer diagnosis & treatment", image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&q=80" },
];

export default function Specialities() {
  const navigate = useNavigate();

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-xl font-bold text-foreground mb-1">Explore Specialities</h1>
        <p className="text-sm text-muted-foreground mb-6">Find the right specialist for your needs</p>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {ALL_SPECIALITIES.map((sp, i) => (
            <motion.button
              key={sp.name}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.03 }}
              onClick={() => navigate(`/doctors?specialty=${encodeURIComponent(sp.name)}`)}
              className="relative aspect-square rounded-2xl overflow-hidden w-full text-left shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-200"
            >
              <img src={sp.image} alt={sp.name} className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 p-3">
                <p className="font-bold text-white text-sm leading-tight">{sp.name}</p>
                <p className="text-white/75 text-xs mt-0.5 leading-snug">{sp.desc}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
