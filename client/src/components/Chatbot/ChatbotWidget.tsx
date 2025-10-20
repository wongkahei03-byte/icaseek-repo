import React, { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Bot, User, ExternalLink } from "lucide-react";
import { chatbotEndpoints } from "../../services/api";
import toast from "react-hot-toast";

interface Message {
  id: string;
  message: string;
  response: string;
  timestamp: string;
  intent?: string;
  confidence?: number;
  links?: Array<{
    text: string;
    url: string;
  }>;
}

interface KeywordResponse {
  keywords: string[];
  response: string;
  links?: Array<{
    text: string;
    url: string;
  }>;
}

const KEYWORD_RESPONSES: KeywordResponse[] = [
  {
    keywords: ['permit', 'apply permit', 'request permit', 'permit application'],
    response: 'To apply for a permit, follow these steps:\n\n1. Log into your student portal\n2. Navigate to the Permits section\n3. Fill out the required application form\n4. Upload any necessary documents\n5. Submit your application\n\nYour application will be reviewed within 3-5 business days.',
    links: [
      { text: 'Go to Permit Page', url: '/student/permits' }
    ]
  },
  {
    keywords: ['appointment', 'schedule', 'book appointment', 'meeting'],
    response: 'To schedule an appointment:\n\n1. Visit the Appointments section in your portal\n2. Select your preferred date and time\n3. Choose the type of appointment needed\n4. Add any special notes or requirements\n5. Confirm your booking\n\nYou\'ll receive a confirmation email with the appointment details.',
    links: [
      { text: 'Schedule Appointment', url: '/appointments' }
    ]
  },
  {
    keywords: ['announcement', 'news', 'updates', 'notices'],
    response: 'Stay updated with the latest announcements:\n\n• Check the announcements section regularly\n• Important updates about classes, events, and deadlines\n• Emergency notifications and campus news\n• Academic calendar changes and reminders',
    links: [
      { text: 'View Announcements', url: '/announcements' }
    ]
  },
  {
    keywords: ['login', 'account', 'password', 'forgot password', 'reset password'],
    response: 'Having trouble with your account?\n\nFor login issues:\n• Make sure you\'re using the correct username/email\n• Check if Caps Lock is on\n• Clear your browser cache and cookies\n\nFor password issues:\n• Use the "Forgot Password" link on the login page\n• Check your email for reset instructions\n• Contact IT support if you need further assistance',
    links: [
      { text: 'Reset Password', url: '/forgot-password' },
      { text: 'Contact IT Support', url: '/support' }
    ]
  },
  {
    keywords: ['help', 'support', 'contact', 'assistance'],
    response: 'I\'m here to help! Here are your support options:\n\n• Use this chatbot for quick questions\n• Check our FAQ section for common answers\n• Contact our support team for technical issues\n• Visit the help center for detailed guides',
    links: [
      { text: 'FAQ Section', url: '/faq' },
      { text: 'Contact Support', url: '/support' },
      { text: 'Help Center', url: '/help' }
    ]
  },
  {
    keywords: ['hello', 'hi', 'good morning', 'good afternoon', 'good evening', 'hey'],
    response: 'Hello! 👋 Welcome to ICASeek! I\'m your virtual assistant and I\'m here to help you with:\n\n• Permit applications\n• Appointment scheduling\n• Announcements and updates\n• Account and login issues\n• General questions about the portal\n\nHow can I assist you today?'
  }
];

const ChatbotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  
  // Load messages from localStorage on component mount
  const loadMessages = (): Message[] => {
    try {
      const savedMessages = localStorage.getItem('icaseek-chat-messages');
      if (savedMessages) {
        const parsed = JSON.parse(savedMessages);
        return parsed.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp).toISOString()
        }));
      }
    } catch (error) {
      console.error('Error loading messages from localStorage:', error);
    }
    return [];
  };

  const [messages, setMessages] = useState<Message[]>(loadMessages);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inactivityTimer = useRef<NodeJS.Timeout | null>(null);

  // Save messages to localStorage whenever messages change
  useEffect(() => {
    try {
      localStorage.setItem('icaseek-chat-messages', JSON.stringify(messages));
    } catch (error) {
      console.error('Error saving messages to localStorage:', error);
    }
  }, [messages]);

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(() => scrollToBottom(), [messages]);

  // Keyword detection function
  const analyzeMessage = (message: string): { response: string; links?: Array<{ text: string; url: string }> } => {
    const lowerMessage = message.toLowerCase().trim();
    
    // Check for keyword matches
    for (const keywordResponse of KEYWORD_RESPONSES) {
      for (const keyword of keywordResponse.keywords) {
        if (lowerMessage.includes(keyword.toLowerCase())) {
          return {
            response: keywordResponse.response,
            links: keywordResponse.links
          };
        }
      }
    }
    
    // Fallback response for unmatched messages
    return {
      response: "I'm not sure I understand that, but I can connect you to support. Try asking about:\n\n• Permit applications\n• Appointment scheduling\n• Announcements\n• Login issues\n• General help",
      links: [
        { text: 'Contact Support', url: '/support' }
      ]
    };
  };

  // Auto-close after 8 minutes of inactivity
  useEffect(() => {
    if (!isOpen) return;
    const resetTimer = () => {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
      inactivityTimer.current = setTimeout(() => {
        setIsOpen(false);
        setMessages([]);
        setSessionId("");
        toast("Chatbot closed after 8 minutes of inactivity.");
      }, 8 * 60 * 1000);
    };
    resetTimer();
    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("keydown", resetTimer);
    return () => {
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("keydown", resetTimer);
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, [isOpen]);

  // Send message to backend with keyword fallback
  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = inputMessage.trim();
    setInputMessage("");
    setIsLoading(true);

    const userMsg: Message = {
      id: Date.now().toString(),
      message: userMessage,
      response: "",
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const response = await chatbotEndpoints.sendMessage({
        message: userMessage,
        sessionId: sessionId || undefined,
      });

      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        message: userMessage,
        response: response.data.response,
        timestamp: response.data.timestamp,
        intent: response.data.intent,
        confidence: response.data.confidence,
      };

      setMessages((prev) => [...prev.slice(0, -1), botMsg]);
      if (!sessionId) setSessionId(response.data.sessionId);
    } catch (err) {
      console.error("Chatbot API error:", err);
      
      // Use keyword detection as fallback
      const analysis = analyzeMessage(userMessage);
      const fallbackMsg: Message = {
        id: (Date.now() + 1).toString(),
        message: userMessage,
        response: analysis.response,
        timestamp: new Date().toISOString(),
        links: analysis.links,
      };

      setMessages((prev) => [...prev.slice(0, -1), fallbackMsg]);
      toast("Using keyword-based response. API temporarily unavailable.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setSessionId("");
    try {
      localStorage.removeItem('icaseek-chat-messages');
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  };

  const handlePrivacyAgree = () => {
    setShowPrivacy(false);
    setIsOpen(true);
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && !showPrivacy && (
        <button
          onClick={() => setShowPrivacy(true)}
          className="fixed bottom-6 right-6 h-14 w-14 bg-primary-500 hover:bg-primary-600 text-white rounded-full shadow-lg hover:shadow-xl flex items-center justify-center transition z-40"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}

      {/* Data Privacy Consent Modal */}
      {showPrivacy && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-xl max-w-sm text-center">
            <h2 className="text-lg font-semibold mb-2">Data Privacy Act of 2012</h2>
            <p className="text-sm text-gray-600 mb-4">
              By continuing, you consent to the collection and processing of
              information in compliance with the Data Privacy Act of 2012.
            </p>
            <button
              onClick={handlePrivacyAgree}
              className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition"
            >
              I Agree
            </button>
          </div>
        </div>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-80 h-96 bg-white rounded-xl shadow-xl border border-gray-200 flex flex-col z-50">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-primary-500 text-white rounded-t-xl">
            <div className="flex items-center">
              <Bot className="h-5 w-5 mr-2" />
              <h3 className="font-semibold text-sm">ICASeek Assistant</h3>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={clearChat}
                className="text-xs text-white hover:text-gray-200"
              >
                Clear
              </button>
              <button onClick={() => setIsOpen(false)} className="text-white hover:text-gray-200">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center text-gray-500 mt-8">
                <Bot className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm">Hello! I'm your ICASeek assistant.</p>
                <p className="text-xs mt-1">Ask me about tuition, schedules, grades, or permits.</p>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="space-y-2">
                  {/* User Message */}
                  <div className="flex justify-end">
                    <div className="bg-primary-500 text-white px-3 py-2 rounded-lg text-sm max-w-xs">
                      {msg.message}
                    </div>
                    <User className="h-5 w-5 text-gray-400 ml-2" />
                  </div>

                  {/* Bot Message */}
                  <div className="flex justify-start">
                    <Bot className="h-5 w-5 text-gray-400 mr-2" />
                    <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm max-w-xs">
                      <div className="whitespace-pre-line">{msg.response}</div>
                      {msg.links && msg.links.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {msg.links.map((link, index) => (
                            <a
                              key={index}
                              href={link.url}
                              className="inline-flex items-center px-2 py-1 bg-primary-500 text-white text-xs rounded hover:bg-primary-600 transition-colors"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {link.text}
                              <ExternalLink className="ml-1 h-3 w-3" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}

            {/* Typing Indicator */}
            {isLoading && (
              <div className="flex justify-start items-center space-x-2">
                <Bot className="h-5 w-5 text-gray-400" />
                <div className="bg-gray-100 px-3 py-2 rounded-lg">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100" />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Field */}
          <div className="p-3 border-t border-gray-200">
            <form onSubmit={handleSendMessage} className="flex space-x-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="px-3 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg disabled:opacity-50 transition"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatbotWidget;
