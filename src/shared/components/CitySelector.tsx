import { MapPin, ChevronDown, Navigation, Loader2 } from "lucide-react";
import { useCity } from "@/contexts/CityContext";
import { Popover, PopoverTrigger, PopoverContent } from "@/shared/components/ui/popover";
import { useState } from "react";

export default function CitySelector() {
  const { cities, selectedCity, setSelectedCity, detectLiveLocation, detecting } = useCity();
  const [open, setOpen] = useState(false);

  // Group cities by state
  const grouped = cities.reduce<Record<string, typeof cities>>((acc, city) => {
    const stateName = city.state_name || city.state;
    if (!acc[stateName]) acc[stateName] = [];
    acc[stateName].push(city);
    return acc;
  }, {});

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors bg-muted/60 px-3 py-1.5 rounded-full">
          <MapPin className="w-3.5 h-3.5 text-primary" />
          <span className="font-medium">{selectedCity?.name || "Select city"}</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-1 max-h-72 overflow-y-auto" align="start">
        <button
          onClick={() => { detectLiveLocation(); setOpen(false); }}
          disabled={detecting}
          className="w-full flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-primary hover:bg-primary/5 rounded-lg border-b border-border mb-1 transition-colors"
        >
          {detecting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Navigation className="w-3.5 h-3.5" />
          )}
          {detecting ? "Detecting..." : "Use Current Location"}
        </button>
        {Object.entries(grouped).map(([stateName, stateCities]) => (
          <div key={stateName}>
            <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{stateName}</p>
            {stateCities.map((city) => (
              <button
                key={city.id}
                onClick={() => { setSelectedCity(city); setOpen(false); }}
                className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${selectedCity?.id === city.id
                    ? "bg-primary/10 text-primary font-medium"
                    : "hover:bg-muted text-foreground"
                  }`}
              >
                {city.name}
                {city.district_name && (
                  <span className="text-xs text-muted-foreground ml-1">· {city.district_name}</span>
                )}
              </button>
            ))}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
