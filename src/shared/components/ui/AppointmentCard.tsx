import { motion } from "framer-motion";
import { PhoneCall, UserX, CheckCircle2, Printer, CalendarPlus, FilePlus, Minus, Plus, Save, BrainCircuit } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription, SheetFooter } from "@/shared/components/ui/sheet";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { StatusBadge, type StatusType } from "./StatusBadge";
import { SourceBadge } from "./SourceBadge";
import { cn } from "@/lib/utils";
import { useState } from "react";

export interface AppointmentCardProps {
  id: string;
  token: string;
  source: 'marketplace' | 'walkin';
  patientName: string;
  doctorName: string;
  timeSlot: string;
  waitTime?: string;
  status: StatusType;
  fee?: number;
  showReceipt?: boolean;
  onCall?: () => void;
  onComplete?: () => void;
  onNoShow?: () => void;
  onViewDetails?: () => void;
  onPrintReceipt?: () => void;
  onAddFollowUp?: (data: { patientName: string; patientPhone: string; followUpDate: string; notes: string; source: string; bookingId?: string; queueId?: string }) => void;
  onQuickRx?: (data: { patientName: string; medicines: Array<{ name: string; dose: string }>; notes: string; bookingId?: string; queueId?: string }) => void;
  onStartConsultation?: () => void;
}

export function AppointmentCard({
  id,
  token,
  source,
  patientName,
  doctorName,
  timeSlot,
  waitTime,
  status,
  showReceipt,
  onCall,
  onComplete,
  onNoShow,
  onPrintReceipt,
  onViewDetails,
  onAddFollowUp,
  onQuickRx,
  onStartConsultation
}: AppointmentCardProps) {
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [rxOpen, setRxOpen] = useState(false);
  const [followUpDate, setFollowUpDate] = useState(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [followUpNotes, setFollowUpNotes] = useState("");
  const [rxNotes, setRxNotes] = useState("");
  const [medicines, setMedicines] = useState([{ name: "", dose: "" }]);
  
  const showNoShow = status === 'waiting' || status === 'upcoming';
  const showComplete = status === 'waiting' || status === 'in_consultation';
  const showPrint = showReceipt === true && status === 'completed';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      onClick={onViewDetails}
      className={cn(
        "w-full bg-card border rounded-2xl p-4 shadow-sm transition-all duration-150",
        "active:scale-[0.99] md:active:scale-100",
        "group cursor-pointer md:hover:bg-muted/30 md:hover:border-primary/20"
      )}
    >
      {/* Row 1: Badges */}
      <div className="flex items-center justify-between">
        <SourceBadge source={source} token={token} />
        <StatusBadge status={status} />
      </div>

      {/* Row 2: Patient Name */}
      <div className="mt-2 text-base font-semibold text-foreground">
        {patientName}
      </div>

      {/* Row 3: Meta Info */}
      <div className="mt-0.5 text-sm text-muted-foreground">
        {doctorName} · {timeSlot}
      </div>

      {/* Row 4: Wait Time */}
      {waitTime && (
        <div className="mt-1 text-xs text-warning font-medium">
          Waiting: {waitTime}
        </div>
      )}

      {/* Row 5: Action Row */}
      <div 
        className={cn(
          "flex flex-wrap gap-2 mt-3 transition-opacity duration-150",
          "md:opacity-0 md:group-hover:opacity-100"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="outline"
          size="sm"
          className="flex-1 h-10 gap-2 border-slate-200"
          onClick={onCall}
        >
          <PhoneCall className="w-4 h-4" />
          <span>Call</span>
        </Button>

        {onStartConsultation && (status === 'waiting' || status === 'in_consultation') && (
          <Button
            variant="outline"
            size="sm"
            className="flex-1 h-10 gap-2 border-teal-200 text-teal-700 hover:bg-teal-50 font-semibold"
            onClick={onStartConsultation}
          >
            <BrainCircuit className="w-4 h-4" />
            <span>AI Scribe</span>
          </Button>
        )}

        {showNoShow && (
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 h-10 gap-2 border-slate-200"
            onClick={onNoShow}
          >
            <UserX className="w-4 h-4" />
            <span>No Show</span>
          </Button>
        )}

        {showComplete && (
          <Button 
            variant="default" 
            size="sm" 
            className="flex-1 h-10 gap-2 bg-primary hover:bg-primary-dark"
            onClick={onComplete}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Complete</span>
          </Button>
        )}

        {showPrint && (
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 h-10 gap-2 border-slate-200"
            onClick={onPrintReceipt}
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </Button>
        )}

        {onAddFollowUp && (
          <Sheet open={followUpOpen} onOpenChange={setFollowUpOpen}>
            <SheetTrigger asChild>
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 h-10 gap-2 border-primary/10 text-primary hover:bg-primary/10"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Follow-up</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[auto] rounded-t-3xl p-6">
              <SheetHeader className="mb-4">
                <SheetTitle>Schedule Follow-up</SheetTitle>
                <SheetDescription>Set a date for {patientName}'s next visit.</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Follow-up Date</Label>
                  <Input 
                    type="date" 
                    value={followUpDate} 
                    onChange={(e) => setFollowUpDate(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Doctor's Notes</Label>
                  <Textarea 
                    placeholder="E.g. Review blood test reports" 
                    value={followUpNotes}
                    onChange={(e) => setFollowUpNotes(e.target.value)} 
                  />
                </div>
                <Button 
                  className="w-full h-12 rounded-xl bg-primary hover:bg-primary"
                  onClick={() => {
                    onAddFollowUp({
                      patientName,
                      patientPhone: "", // Dashboard will handle matching
                      followUpDate,
                      notes: followUpNotes,
                      source,
                      bookingId: source === 'marketplace' ? id : undefined,
                      queueId: source === 'walkin' ? id : undefined
                    });
                    setFollowUpOpen(false);
                  }}
                >
                  <CalendarPlus className="w-4 h-4 mr-2" /> Confirm Follow-up
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        )}

        {onQuickRx && (status === 'in_consultation' || status === 'waiting') && (
          <Sheet open={rxOpen} onOpenChange={setRxOpen}>
            <SheetTrigger asChild>
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 h-10 gap-2 border-green-100 text-green-700 hover:bg-green-50"
              >
                <FilePlus className="w-4 h-4" />
                <span>Quick Rx</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[90vh] rounded-t-3xl p-6 overflow-y-auto">
              <SheetHeader className="mb-2">
                <SheetTitle>Quick Prescription</SheetTitle>
                <SheetDescription>Add medicines and save prescription for {patientName}.</SheetDescription>
              </SheetHeader>
              
              <div className="space-y-6 py-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">Medicines</Label>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 text-[11px] text-primary"
                      onClick={() => setMedicines([...medicines, { name: "", dose: "" }])}
                    >
                      <Plus className="w-3 h-3 mr-1" /> Add Medicine
                    </Button>
                  </div>
                  
                  {medicines.map((med, idx) => (
                    <div key={idx} className="flex gap-2 items-start">
                      <div className="flex-1 space-y-1">
                        <Input 
                          placeholder="Medicine Name" 
                          value={med.name}
                          className="h-9 text-sm"
                          onChange={(e) => {
                            const newMeds = [...medicines];
                            newMeds[idx].name = e.target.value;
                            setMedicines(newMeds);
                          }}
                        />
                        <Input 
                          placeholder="Dosage (e.g. 1-0-1)" 
                          value={med.dose}
                          className="h-9 text-sm"
                          onChange={(e) => {
                            const newMeds = [...medicines];
                            newMeds[idx].dose = e.target.value;
                            setMedicines(newMeds);
                          }}
                        />
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-9 w-9 text-slate-400"
                        onClick={() => setMedicines(medicines.filter((_, i) => i !== idx))}
                        disabled={medicines.length === 1}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-semibold">Instructions / Notes</Label>
                  <Textarea 
                    placeholder="Special instructions for patient..." 
                    rows={3}
                    value={rxNotes}
                    onChange={(e) => setRxNotes(e.target.value)}
                  />
                </div>

                <div className="flex gap-3">
                  <Button 
                    className="flex-1 h-12 rounded-xl bg-green-600 hover:bg-emerald-700"
                    onClick={() => {
                      onQuickRx({
                        patientName,
                        medicines: medicines.filter(m => m.name.trim()),
                        notes: rxNotes,
                        bookingId: source === 'marketplace' ? id : undefined,
                        queueId: source === 'walkin' ? id : undefined
                      });
                      setRxOpen(false);
                    }}
                  >
                    <Save className="w-4 h-4 mr-2" /> Save Rx
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </div>
    </motion.div>
  );
}
