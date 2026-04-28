import React, { useState, useEffect, useRef } from 'react';
import { MessageSquareText, X, Send } from 'lucide-react';

const Chatbot = () => {
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const scrollRef = useRef(null);

    const botOptions = [
        { id: 1, label: "Doctor Login", guide: "To login as a Doctor, navigate to the /doctor page. Enter your registered email and password to access your dashboard." },
        { id: 2, label: "Patient Login", guide: "Patients can login at the /patient page using their mobile number and the password they set during registration." },
        { id: 3, label: "Book Appointment", guide: "Login as a Patient, go to the 'Specializations' section, browse or search for a doctor, and click 'Book' to schedule your visit." },
        { id: 4, label: "Schedule Session (Doctor)", guide: "Doctors can schedule sessions by going to 'Sessions' in their dashboard and clicking 'Create New Session' at the top right." },
        { id: 5, label: "Patient Registration", guide: "New patients can sign up by clicking 'Register' on the Patient Login page (/register). Fill in your details to create an account." },
        { id: 6, label: "Check Queue Status", guide: "Once you have a confirmed appointment, your live queue status (ahead count and wait time) will appear on your Patient Dashboard." },
        { id: 7, label: "View Prescriptions", guide: "Both Doctors and Patients can view prescription history in the 'Prescriptions' tab on their respective dashboards." },
        { id: 8, label: "Billing & Invoices", guide: "Patients can access their payment history and invoices by clicking the 'Billing' tab in their sidebar." },
        { id: 9, label: "Doctor Profile", guide: "Doctors can view their performance stats, upcoming sessions, and recent patient activities on their main Dashboard." },
        { id: 10, label: "Patient List", guide: "Doctors can view a complete list of their patients and their medical history in the 'Patients' section of the dashboard." },
        { id: 11, label: "Pharmacy & Medicines", guide: "Check available medicine stock and pharmacy locations across different branches in the 'Pharmacy' tab." },
        { id: 12, label: "Cancel Appointment", guide: "To cancel an appointment, go to your Patient Dashboard and click the 'Cancel' button on the upcoming appointment card." },
        { id: 13, label: "Doctor Registration", guide: "Healthcare professionals can join our platform by registering at /doctor/register with their credentials and license info." }
    ];

    useEffect(() => {
        if (isChatOpen && messages.length === 0) {
            const initialMessage = {
                id: Date.now(),
                text: "Hello! 👋 I'm your Behealthy Assistant. Type a number to learn more about our features:\n\n" + 
                      botOptions.map(opt => `${opt.id}. ${opt.label}`).join('\n') + 
                      "\n\nType the number and press Enter.",
                sender: 'bot'
            };
            setMessages([initialMessage]);
        }
    }, [isChatOpen]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = () => {
        if (!inputValue.trim()) return;

        const userMsg = { id: Date.now(), text: inputValue, sender: 'user' };
        setMessages(prev => [...prev, userMsg]);

        const input = inputValue.trim().toLowerCase();
        const optionId = parseInt(input);
        const selectedOption = botOptions.find(opt => opt.id === optionId);

        setTimeout(() => {
            let botResponse = "";

            if (selectedOption) {
                botResponse = `📌 **${selectedOption.label}**\n\n${selectedOption.guide}\n\nIs there anything else I can help you with? (Type another number or your question)`;
            } else if (input.includes('thank') || input.includes('thnk') || input.includes('thanks')) {
                botResponse = "You're very welcome! I'm happy to assist you. 😊 Is there anything else you'd like to know?";
            } else if (input === 'ok' || input === 'okay' || input === 'fine' || input === 'cool') {
                botResponse = "Great! Let me know if you need help with anything else. You can always type a number from the menu to learn more about our features.";
            } else if (input.includes('hi') || input.includes('hello') || input.includes('hey')) {
                botResponse = "Hello! 👋 How can I help you today? You can type a number from the list above to get started.";
            } else if (input.includes('bye')) {
                botResponse = "Goodbye! Have a wonderful and healthy day! 👋";
            } else {
                botResponse = "I'm sorry, I didn't quite catch that. Please type a number from the options below to get help with a specific feature:\n\n" + 
                              botOptions.map(opt => `${opt.id}. ${opt.label}`).join('\n');
            }

            const botMsg = {
                id: Date.now() + 1,
                text: botResponse,
                sender: 'bot'
            };
            setMessages(prev => [...prev, botMsg]);
        }, 500);

        setInputValue('');
    };

    return (
        <div className="fixed bottom-8 right-8 z-[9999] flex flex-col items-end font-sans">
            {isChatOpen && (
                <div className="bg-white w-[380px] h-[550px] rounded-2xl shadow-2xl border border-gray-100 mb-6 flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
                    {/* Chat Header */}
                    <div className="bg-[#0859df] text-white p-5 flex items-center justify-between shadow-lg">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white/20 flex items-center justify-center rounded-xl backdrop-blur-sm">
                                <MessageSquareText size={20} className="text-white" />
                            </div>
                            <div>
                                <h4 className="font-bold text-sm leading-tight tracking-wide">Behealthy AI Assistant</h4>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                                    <p className="text-[11px] text-blue-100 font-medium">Online & Ready to Help</p>
                                </div>
                            </div>
                        </div>
                        <button 
                            onClick={() => setIsChatOpen(false)} 
                            className="text-white/80 hover:text-white transition-all bg-white/10 p-2 rounded-lg hover:bg-white/20"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Chat Messages */}
                    <div 
                        ref={scrollRef}
                        className="flex-1 p-5 bg-slate-50 overflow-y-auto space-y-4 scroll-smooth"
                    >
                        {messages.map((msg) => (
                            <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                                <div className={`max-w-[85%] p-3.5 rounded-2xl text-sm shadow-sm ${
                                    msg.sender === 'user' 
                                    ? 'bg-[#0859df] text-white rounded-br-sm' 
                                    : 'bg-white border border-gray-100 text-gray-700 rounded-bl-sm'
                                }`}>
                                    <div className="whitespace-pre-line leading-relaxed">
                                        {msg.text}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Chat Input */}
                    <div className="p-4 bg-white border-t border-gray-100">
                        <div className="flex items-center gap-2 bg-slate-50 border border-gray-200 rounded-2xl pl-5 pr-2 py-2 focus-within:ring-2 focus-within:ring-[#0859df]/20 focus-within:border-[#0859df] transition-all shadow-inner">
                            <input 
                                type="text" 
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Type a number or message..." 
                                className="flex-1 bg-transparent border-none outline-none text-sm text-gray-700 py-1" 
                            />
                            <button 
                                onClick={handleSend}
                                className="w-10 h-10 flex items-center justify-center bg-[#0859df] rounded-xl text-white hover:bg-blue-700 transition-all shadow-md active:scale-95"
                            >
                                <Send size={18} />
                            </button>
                        </div>
                        <p className="text-[10px] text-gray-400 text-center mt-3 font-medium">Powered by Behealthy AI • Support 24/7</p>
                    </div>
                </div>
            )}

            {/* Chat Toggle Button */}
            <button
                onClick={() => setIsChatOpen(!isChatOpen)}
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl transition-all duration-300 active:scale-90 ${
                    isChatOpen 
                    ? 'bg-white text-gray-800 border border-gray-100 rotate-0' 
                    : 'bg-[#0859df] text-white rotate-0 hover:bg-blue-700 shadow-blue-500/40'
                }`}
            >
                {isChatOpen ? (
                    <X size={28} className="animate-in zoom-in duration-200" />
                ) : (
                    <div className="relative">
                        <MessageSquareText size={30} strokeWidth={2.5} className="animate-in zoom-in duration-200" />
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 border-2 border-[#0859df] rounded-full"></span>
                    </div>
                )}
            </button>
        </div>
    );
};

export default Chatbot;
