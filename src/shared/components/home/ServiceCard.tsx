import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

interface ServiceCardProps {
  title: string;
  description: string;
  to: string;
  image: string;
  delay?: number;
}

export default function ServiceCard({ title, description, to, image, delay = 0 }: ServiceCardProps) {
  const navigate = useNavigate();

  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: "easeOut" }}
      onClick={() => navigate(to)}
      className="relative aspect-square md:aspect-[4/3] rounded-2xl overflow-hidden w-full text-left shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-200"
    >
      <img src={image} alt={title} className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
      <div className="absolute bottom-0 left-0 p-3">
        <h3 className="font-bold text-white text-sm leading-tight">{title}</h3>
        <p className="text-white/75 text-xs mt-0.5 leading-snug">{description}</p>
      </div>
    </motion.button>
  );
}
