import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Send } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supportService } from "@/modules/support/support.service";

interface TicketDetails {
  id: string;
  subject: string;
  category: string;
  status: string;
}

interface TicketMessage {
  id: string;
  sender_type: string;
  message: string;
  created_at: string;
}

export default function TicketDetail() {
  const { id } = useParams();
  const { patient } = useAuth();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketDetails | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    supportService.getTicketDetail(id).then(({ data }) => setTicket((data as TicketDetails) || null));
    supportService.getMessages(id).then(({ data }) => setMessages((data as TicketMessage[]) || []));
  }, [id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const handleSend = async () => {
    if (!newMsg.trim() || !patient || !id) return;
    setSending(true);
    const { data } = await supportService.sendMessage(id, {
      message: newMsg,
      sender_type: "patient"
    });
    if (data) setMessages((m) => [...m, data as TicketMessage]);
    setNewMsg("");
    setSending(false);
  };

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-4 py-6 flex flex-col h-[calc(100vh-8rem)]">
        <button onClick={() => navigate("/support")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Support
        </button>

        {ticket && (
          <div className="mb-4 p-3 bg-card border border-border rounded-xl">
            <p className="text-sm font-semibold text-foreground">{ticket.subject}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{ticket.category}</span>
              <span className="text-xs text-muted-foreground capitalize">{ticket.status.replace("_", " ")}</span>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto flex flex-col gap-3 mb-4">
          {messages.length === 0 && (
            <div className="text-center py-8 text-sm text-muted-foreground">No messages yet. Send a message to start.</div>
          )}
          {messages.map((msg) => (
            <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
              className={`flex ${msg.sender_type === "patient" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${msg.sender_type === "patient" ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-card border border-border text-foreground rounded-bl-sm"}`}>
                {msg.message}
                <p className={`text-[10px] mt-1 ${msg.sender_type === "patient" ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {new Date(msg.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </motion.div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="flex gap-2">
          <input value={newMsg} onChange={(e) => setNewMsg(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Type your message..."
            className="flex-1 h-11 px-4 rounded-xl border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all" />
          <button onClick={handleSend} disabled={sending || !newMsg.trim()}
            className="w-11 h-11 rounded-xl gradient-primary text-primary-foreground flex items-center justify-center disabled:opacity-50 shadow-primary hover:opacity-90 transition-opacity">
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
