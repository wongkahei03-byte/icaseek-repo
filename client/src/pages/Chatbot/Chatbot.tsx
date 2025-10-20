import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useAuth } from '../../contexts/AuthContext';
import { Send, Bot, User, Minimize2, Maximize2, ExternalLink, Trash2, Settings, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  links?: Array<{
    text: string;
    url: string;
  }>;
  session_id?: string;
}

interface ChatbotResponse {
  id: number;
  keywords: string[];
  response: string;
  links?: Array<{
    text: string;
    url: string;
  }>;
}

const Chatbot: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Generate session ID on component mount
  useEffect(() => {
    const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setSessionId(newSessionId);
    
    // Load chat history from localStorage
    loadMessages();
  }, []);

  // Load messages from localStorage
  const loadMessages = () => {
    try {
      const savedMessages = localStorage.getItem('icaseek-chat-messages');
      if (savedMessages) {
        const parsed = JSON.parse(savedMessages);
        const loadedMessages = parsed.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
        setMessages(loadedMessages);
      } else {
        // Add welcome message if no saved messages
        setMessages([{
          id: 1,
          text: "Hello! I'm the ICASeek assistant. How can I help you today?",
          sender: 'bot',
          timestamp: new Date(),
          session_id: sessionId
        }]);
      }
    } catch (error) {
      console.error('Error loading messages from localStorage:', error);
      setMessages([{
        id: 1,
        text: "Hello! I'm the ICASeek assistant. How can I help you today?",
        sender: 'bot',
        timestamp: new Date(),
        session_id: sessionId
      }]);
    }
  };

  // Save messages to localStorage whenever messages change
  useEffect(() => {
    try {
      localStorage.setItem('icaseek-chat-messages', JSON.stringify(messages));
    } catch (error) {
      console.error('Error saving messages to localStorage:', error);
    }
  }, [messages]);

  // Fetch chatbot responses (admin only)
  const { data: chatbotResponses = [] } = useQuery({
    queryKey: ['chatbot-responses'],
    queryFn: async () => {
      const response = await api.get('/chatbot/responses');
      return response.data;
    },
    enabled: user?.role === 'admin',
  });

  // Chat mutation
  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await api.post('/chatbot/chat', {
        message,
        session_id: sessionId
      });
      return response.data;
    },
    onSuccess: (data: any) => {
      const botResponse: Message = {
        id: Date.now() + 1,
        text: data.response,
        sender: 'bot',
        timestamp: new Date(),
        session_id: sessionId,
        links: data.links
      };
      setMessages(prev => [...prev, botResponse]);
      setIsTyping(false);
    },
    onError: (error: any) => {
      console.error('Chatbot error:', error);
      const fallbackResponse: Message = {
        id: Date.now() + 1,
        text: "I'm sorry, I'm having trouble connecting right now. Please try again later or contact support for assistance.",
        sender: 'bot',
        timestamp: new Date(),
        session_id: sessionId
      };
      setMessages(prev => [...prev, fallbackResponse]);
      setIsTyping(false);
      toast.error('Failed to get response from chatbot');
    },
  });

  // Add chatbot response mutation (admin only)
  const addResponseMutation = useMutation({
    mutationFn: async (responseData: any) => {
      const response = await api.post('/chatbot/responses', responseData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatbot-responses'] });
      toast.success('Response added successfully!');
      setShowSettings(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add response');
    },
  });

  // Update chatbot response mutation (admin only)
  const updateResponseMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await api.put(`/chatbot/responses/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatbot-responses'] });
      toast.success('Response updated successfully!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update response');
    },
  });

  // Delete chatbot response mutation (admin only)
  const deleteResponseMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await api.delete(`/chatbot/responses/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatbot-responses'] });
      toast.success('Response deleted successfully!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete response');
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: Message = {
      id: Date.now(),
      text: inputMessage,
      sender: 'user',
      timestamp: new Date(),
      session_id: sessionId
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Send message to backend
    chatMutation.mutate(inputMessage);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Handle quick help button clicks
  const handleQuickHelp = (message: string) => {
    setInputMessage(message);
    // Trigger send message after setting input
    setTimeout(() => {
      handleSendMessage();
    }, 100);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const clearChat = () => {
    setMessages([{
      id: 1,
      text: "Hello! I'm the ICASeek assistant. How can I help you today?",
      sender: 'bot',
      timestamp: new Date(),
      session_id: sessionId
    }]);
    localStorage.removeItem('icaseek-chat-messages');
    toast.success('Chat cleared successfully!');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Chatbot Assistant</h1>
              <p className="mt-2 text-gray-600">Get instant help and answers to your questions</p>
            </div>
            {user?.role === 'admin' && (
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <Settings className="h-4 w-4" />
                <span>Manage Responses</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chat Interface */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-lg h-[600px] flex flex-col">
              {/* Chat Header */}
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-full">
                    <Bot className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">ICASeek Assistant</h3>
                    <p className="text-sm text-gray-500">Online</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={clearChat}
                    className="p-2 hover:bg-gray-100 rounded-md transition-colors"
                    title="Clear chat"
                  >
                    <Trash2 className="h-4 w-4 text-gray-500" />
                  </button>
                  <button
                    onClick={() => setIsMinimized(!isMinimized)}
                    className="p-2 hover:bg-gray-100 rounded-md transition-colors"
                  >
                    {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Messages */}
              {!isMinimized && (
                <>
                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`flex items-start space-x-2 max-w-xs lg:max-w-md ${message.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                          <div className={`p-2 rounded-full ${message.sender === 'user' ? 'bg-blue-600' : 'bg-gray-200'}`}>
                            {message.sender === 'user' ? (
                              <User className="h-4 w-4 text-white" />
                            ) : (
                              <Bot className="h-4 w-4 text-gray-600" />
                            )}
                          </div>
                          <div className={`px-4 py-2 rounded-lg ${message.sender === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'}`}>
                            <div className="text-sm whitespace-pre-line">{message.text}</div>
                            {message.links && message.links.length > 0 && (
                              <div className="mt-3 space-y-2">
                                {message.links.map((link, index) => (
                                  <button
                                    key={index}
                                    onClick={() => navigate(link.url)}
                                    className="inline-flex items-center px-3 py-1 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700 transition-colors"
                                  >
                                    {link.text}
                                    <ExternalLink className="ml-1 h-3 w-3" />
                                  </button>
                                ))}
                              </div>
                            )}
                            <p className={`text-xs mt-2 ${message.sender === 'user' ? 'text-blue-100' : 'text-gray-500'}`}>
                              {formatTime(message.timestamp)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {isTyping && (
                      <div className="flex justify-start">
                        <div className="flex items-start space-x-2">
                          <div className="p-2 bg-gray-200 rounded-full">
                            <Bot className="h-4 w-4 text-gray-600" />
                          </div>
                          <div className="px-4 py-2 bg-gray-100 rounded-lg">
                            <div className="flex space-x-1">
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Input */}
                  <div className="px-6 py-4 border-t border-gray-200">
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Type your message..."
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={isTyping}
                      />
                      <button
                        onClick={handleSendMessage}
                        disabled={!inputMessage.trim() || isTyping}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Help Section */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Help</h3>
              <div className="space-y-3">
                <button 
                  onClick={() => handleQuickHelp('How do I apply for a permit?')}
                  className="w-full text-left p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  How do I apply for a permit?
                </button>
                <button 
                  onClick={() => handleQuickHelp('How do I schedule an appointment?')}
                  className="w-full text-left p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  Schedule an appointment
                </button>
                <button 
                  onClick={() => handleQuickHelp('Where can I view announcements?')}
                  className="w-full text-left p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  View announcements
                </button>
                <button 
                  onClick={() => handleQuickHelp('I need help with my account')}
                  className="w-full text-left p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  Account help
                </button>
                <button 
                  onClick={() => handleQuickHelp('Contact support')}
                  className="w-full text-left p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  Contact support
                </button>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Tips</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <p>• Be specific with your questions</p>
                <p>• Try different keywords if you don't get the right answer</p>
                <p>• Use the quick help buttons for common topics</p>
                <p>• Contact support for complex issues</p>
              </div>
            </div>
          </div>
        </div>

        {/* Admin Settings Modal */}
        {showSettings && user?.role === 'admin' && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Manage Chatbot Responses</h3>
                  <button
                    onClick={() => setShowSettings(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Add New Response Form */}
                  <div className="border rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-3">Add New Response</h4>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      const formData = new FormData(e.target as HTMLFormElement);
                      addResponseMutation.mutate({
                        keywords: formData.get('keywords')?.toString().split(',').map(k => k.trim()) || [],
                        response: formData.get('response')?.toString() || '',
                        links: formData.get('links')?.toString() ? JSON.parse(formData.get('links')?.toString() || '[]') : []
                      });
                    }} className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Keywords (comma-separated)
                        </label>
                        <input
                          type="text"
                          name="keywords"
                          placeholder="permit, application, request"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Response
                        </label>
                        <textarea
                          name="response"
                          rows={4}
                          placeholder="Enter the bot's response..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Links (JSON format, optional)
                        </label>
                        <input
                          type="text"
                          name="links"
                          placeholder='[{"text": "Go to Permits", "url": "/permits"}]'
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={addResponseMutation.isLoading}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                      >
                        {addResponseMutation.isLoading ? 'Adding...' : 'Add Response'}
                      </button>
                    </form>
                  </div>

                  {/* Existing Responses */}
                  <div className="border rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-3">Existing Responses</h4>
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {chatbotResponses.map((response: ChatbotResponse) => (
                        <div key={response.id} className="border rounded p-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <span className="text-sm font-medium text-gray-900">Keywords:</span>
                                <span className="text-sm text-gray-600">{response.keywords.join(', ')}</span>
                              </div>
                              <p className="text-sm text-gray-700 mb-2">{response.response}</p>
                              {response.links && response.links.length > 0 && (
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-medium text-gray-900">Links:</span>
                                  <div className="flex space-x-2">
                                    {response.links.map((link, index) => (
                                      <span key={index} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                        {link.text}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                            <button
                              onClick={() => deleteResponseMutation.mutate(response.id)}
                              className="text-red-600 hover:text-red-800 p-1"
                              title="Delete response"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    onClick={() => setShowSettings(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chatbot;