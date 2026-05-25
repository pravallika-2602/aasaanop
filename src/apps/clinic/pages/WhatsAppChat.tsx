import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import { 
    MessageSquare, 
    Send, 
    User, 
    Search, 
    Check, 
    CheckCheck, 
    Clock, 
    Paperclip,
    Smile,
    MoreVertical,
    ChevronLeft,
    Phone,
    Loader2
} from "lucide-react";
import { authService } from "@/modules/auth/auth.service";
import { clinicService, WhatsAppConversation, WhatsAppMessage } from "@/modules/clinic/clinic.service";
import { useSearchParams } from "react-router-dom";

export default function WhatsAppChat() {
    const [conversations, setConversations] = useState<WhatsAppConversation[]>([]);
    const [selectedConv, setSelectedConv] = useState<WhatsAppConversation | null>(null);
    const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
    const [loading, setLoading] = useState(true);
    const [msgsLoading, setMsgsLoading] = useState(false);
    const [newMessage, setNewMessage] = useState("");
    const [search, setSearch] = useState("");
    const [sending, setSending] = useState(false);
    const [searchParams] = useSearchParams();
    const chatEndRef = useRef<HTMLDivElement>(null);
    const { toast } = useToast();

    const fetchConversations = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;
            
            const data = await clinicService.getConversations(clinicId);
            setConversations(data);

            // Handle direct link from Patients page
            const phoneParam = searchParams.get("phone");
            if (phoneParam) {
                const existing = data.find(c => c.patient_phone === phoneParam);
                if (existing) {
                    setSelectedConv(existing);
                }
            }
        } catch (err: any) {
            toast({ title: "Error", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [searchParams, toast]);

    const fetchMessages = useCallback(async (convId: string) => {
        setMsgsLoading(true);
        try {
            const data = await clinicService.getMessages(convId);
            setMessages(data);
            await clinicService.markConversationRead(convId);
            // Update unread count locally
            setConversations(prev => prev.map(c => c.id === convId ? { ...c, unread_count: 0 } : c));
        } catch (err: any) {
            toast({ title: "Failed to load messages", description: err.message, variant: "destructive" });
        } finally {
            setMsgsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchConversations();
    }, [fetchConversations]);

    useEffect(() => {
        if (selectedConv) {
            void fetchMessages(selectedConv.id);
        }
    }, [selectedConv, fetchMessages]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedConv || !newMessage.trim() || sending) return;

        setSending(true);
        const content = newMessage.trim();
        setNewMessage("");

        try {
            const { data, error } = await clinicService.sendWhatsAppMessage(selectedConv.id, content);
            if (error) throw error;
            
            // Refresh messages
            void fetchMessages(selectedConv.id);
        } catch (err: any) {
            toast({ title: "Failed to send", description: err.message, variant: "destructive" });
            setNewMessage(content); // Restore
        } finally {
            setSending(false);
        }
    };

    const filteredConversations = conversations.filter(c => 
        c.patient_name?.toLowerCase().includes(search.toLowerCase()) || 
        c.patient_phone.includes(search)
    );

    return (
        <div className="h-[calc(100dvh-168px)] md:h-[calc(100dvh-128px)] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 animate-in fade-in duration-700">
            <div className="flex h-full rounded-[2.5rem] bg-white border border-slate-200/60 shadow-2xl shadow-slate-200/40 overflow-hidden">
                
                {/* Conversations Sidebar */}
                <div className={`w-full md:w-80 lg:w-96 border-r border-slate-100 flex flex-col bg-slate-50/30 ${selectedConv ? 'hidden md:flex' : 'flex'}`}>
                    <div className="p-6 border-b border-slate-100 bg-white">
                        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2 mb-4">
                            <MessageSquare className="w-6 h-6 text-primary" /> WhatsApp Chat
                        </h2>
                        <div className="relative group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                            <Input 
                                placeholder="Search conversations..." 
                                className="pl-10 h-12 bg-slate-50 border-none rounded-xl focus:ring-4 focus:ring-primary/10 transition-all font-bold text-sm"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-2">
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="h-20 bg-white/50 animate-pulse rounded-2xl" />
                            ))
                        ) : filteredConversations.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-slate-300">
                                <MessageSquare className="w-12 h-12 mb-4 opacity-20" />
                                <p className="font-bold text-sm">No conversations</p>
                            </div>
                        ) : (
                            filteredConversations.map((conv) => (
                                <button
                                    key={conv.id}
                                    onClick={() => setSelectedConv(conv)}
                                    className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all ${
                                        selectedConv?.id === conv.id 
                                            ? 'bg-primary text-white shadow-sm' 
                                            : 'hover:bg-white text-slate-600 group'
                                    }`}
                                >
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg ${
                                        selectedConv?.id === conv.id ? 'bg-white/20' : 'bg-slate-200 group-hover:bg-primary/10 group-hover:text-primary'
                                    }`}>
                                        {(conv.patient_name || "P")[0].toUpperCase()}
                                    </div>
                                    <div className="flex-1 text-left overflow-hidden">
                                        <div className="flex items-center justify-between mb-0.5">
                                            <span className="font-bold truncate">{conv.patient_name || "New Patient"}</span>
                                            {conv.unread_count > 0 && selectedConv?.id !== conv.id && (
                                                <span className="bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                                                    {conv.unread_count}
                                                </span>
                                            )}
                                        </div>
                                        <div className={`text-xs truncate font-medium ${selectedConv?.id === conv.id ? 'text-primary/50' : 'text-slate-400'}`}>
                                            {conv.last_message || "No messages yet"}
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>

                {/* Chat Window */}
                <div className={`flex-1 flex flex-col bg-white ${!selectedConv ? 'hidden md:flex' : 'flex'}`}>
                    {selectedConv ? (
                        <>
                            {/* Chat Header */}
                            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white/50 backdrop-blur-md sticky top-0 z-10">
                                <div className="flex items-center gap-4">
                                    <button 
                                        onClick={() => setSelectedConv(null)}
                                        className="md:hidden p-2 hover:bg-slate-100 rounded-xl transition-colors"
                                    >
                                        <ChevronLeft className="w-5 h-5 text-slate-600" />
                                    </button>
                                    <div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center font-black">
                                        {(selectedConv.patient_name || "P")[0].toUpperCase()}
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-900 leading-none">{selectedConv.patient_name}</h3>
                                        <div className="flex items-center gap-1.5 text-[10px] font-black text-green-600 uppercase tracking-widest mt-1">
                                            <Phone className="w-3 h-3" /> {selectedConv.patient_phone}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button variant="ghost" size="icon" className="rounded-xl"><MoreVertical className="w-5 h-5 text-slate-400" /></Button>
                                </div>
                            </div>

                            {/* Messages Area */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
                                {msgsLoading ? (
                                    <div className="flex flex-col items-center justify-center h-full gap-4">
                                        <Loader2 className="w-8 h-8 text-primary animate-spin" />
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Loading Conversation...</p>
                                    </div>
                                ) : (
                                    <>
                                        {messages.map((msg, i) => {
                                            const isOutbound = msg.direction === 'outbound';
                                            return (
                                                <div 
                                                    key={msg.id}
                                                    className={`flex ${isOutbound ? 'justify-end' : 'justify-start'}`}
                                                >
                                                    <div className={`max-w-[80%] space-y-1`}>
                                                        <div className={`p-4 rounded-2xl text-sm font-medium shadow-sm ${
                                                            isOutbound 
                                                                ? 'bg-primary text-white rounded-tr-none' 
                                                                : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none'
                                                        }`}>
                                                            {msg.content}
                                                        </div>
                                                        <div className={`flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest ${isOutbound ? 'justify-end text-slate-400' : 'text-slate-300'}`}>
                                                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                            {isOutbound && (
                                                                msg.status === 'read' ? <CheckCheck className="w-3 h-3 text-green-500" /> :
                                                                msg.status === 'delivered' ? <CheckCheck className="w-3 h-3 text-slate-300" /> :
                                                                msg.status === 'sent' ? <Check className="w-3 h-3 text-slate-300" /> :
                                                                <Clock className="w-3 h-3 text-slate-300" />
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        <div ref={chatEndRef} />
                                    </>
                                )}
                            </div>

                            {/* Chat Input */}
                            <div className="p-6 bg-white border-t border-slate-100">
                                <form onSubmit={handleSendMessage} className="flex items-center gap-4">
                                    <Button type="button" variant="ghost" size="icon" className="rounded-xl shrink-0"><Paperclip className="w-5 h-5 text-slate-400" /></Button>
                                    <div className="flex-1 relative">
                                        <Input 
                                            placeholder="Type your message..." 
                                            className="h-14 bg-slate-50/50 border-slate-200 rounded-2xl pr-12 focus:ring-4 focus:ring-primary/10 focus:border-primary/20 transition-all font-bold text-sm"
                                            value={newMessage}
                                            onChange={e => setNewMessage(e.target.value)}
                                            disabled={sending}
                                        />
                                        <button 
                                            type="button"
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
                                        >
                                            <Smile className="w-5 h-5" />
                                        </button>
                                    </div>
                                    <Button 
                                        type="submit" 
                                        disabled={!newMessage.trim() || sending}
                                        className="h-14 w-14 rounded-2xl bg-primary hover:bg-primary shadow-sm p-0"
                                    >
                                        {sending ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-6 h-6" />}
                                    </Button>
                                </form>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-slate-50/30">
                            <div className="w-24 h-24 bg-primary/10 rounded-[2.5rem] flex items-center justify-center mb-6">
                                <MessageSquare className="w-10 h-10 text-primary" />
                            </div>
                            <h3 className="text-2xl font-black text-slate-900 mb-2">Select a Conversation</h3>
                            <p className="text-sm text-slate-500 font-medium max-w-xs mx-auto">Click on a patient from the list to start chatting via WhatsApp.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
