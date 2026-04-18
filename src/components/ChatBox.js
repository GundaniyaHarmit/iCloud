import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, MessageSquare, Search, Phone, User as UserIcon, ArrowLeft, MoreVertical, Edit2, Trash2, X, ChevronDown, Save, PhoneOutgoing, PhoneIncoming, PhoneMissed, Mic, Square, Image as ImageIcon, RotateCcw, Play, Pause, Paperclip, File as FileIcon, Download } from 'lucide-react';
import axios from 'axios';
import Alert from './Alert';
import EmojiPicker from 'emoji-picker-react';

const ChatBox = ({ currentUser, initialChat, onStartCall }) => {
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(initialChat || null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchNumber, setSearchNumber] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [view, setView] = useState('chats'); // 'chats', 'saved', or 'all'
  const [allUsers, setAllUsers] = useState([]);
  const [savedContacts, setSavedContacts] = useState([]);
  const [editingMessage, setEditingMessage] = useState(null);
  const [messageMenu, setMessageMenu] = useState(null); // stores msg._id
  const [alert, setAlert] = useState(null);
  const [callHistory, setCallHistory] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const isInitialLoad = useRef(true);
  const [playingAudioId, setPlayingAudioId] = useState(null);
  const audioPlayerRef = useRef(new Audio());
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const defaultBg = 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")';
  const [chatBg, setChatBg] = useState(defaultBg);

  useEffect(() => {
    if (activeChat) {
      const contactBgKey = `chatBg_${activeChat._id || activeChat.id}`;
      setChatBg(localStorage.getItem(contactBgKey) || localStorage.getItem('chatBg') || defaultBg);
    } else {
      setChatBg(localStorage.getItem('chatBg') || defaultBg);
    }
  }, [activeChat]);

  const presetThemes = [
    { name: "WhatsApp Light", url: defaultBg },
    { name: "WhatsApp Dark", url: 'url("https://i.pinimg.com/736x/8c/98/99/8c98994518b575bfd8c949e91d20548b.jpg")' },
    { name: "Sunset Waves", url: 'url("https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600")' },
    { name: "Deep Space", url: 'url("https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=600")' },
    { name: "Tranquil Forest", url: 'url("https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=600")' },
    { name: "Neon Vibes", url: 'url("https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop")' },
    { name: "Soft Gradient", url: 'url("https://images.unsplash.com/photo-1557683311-eac922347aa1?q=80&w=600&auto=format&fit=crop")' },
    { name: "Mountain Peak", url: 'url("https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600")' }
  ];

  const handleThemeChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const bgUrl = `url("${reader.result}")`;
        setChatBg(bgUrl);
        if (activeChat) {
          const contactBgKey = `chatBg_${activeChat._id || activeChat.id}`;
          localStorage.setItem(contactBgKey, bgUrl);
        } else {
          localStorage.setItem('chatBg', bgUrl);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const resetTheme = () => {
    if (activeChat) {
      const contactBgKey = `chatBg_${activeChat._id || activeChat.id}`;
      localStorage.removeItem(contactBgKey);
      setChatBg(localStorage.getItem('chatBg') || defaultBg);
    } else {
      localStorage.removeItem('chatBg');
      setChatBg(defaultBg);
    }
  };

  const playAudio = (msgId, audioData) => {
    if (!audioData) {
      showAlert("Audio data is missing");
      return;
    }

    if (playingAudioId === msgId) {
      audioPlayerRef.current.pause();
      setPlayingAudioId(null);
    } else {
      try {
        audioPlayerRef.current.src = audioData;
        audioPlayerRef.current.play().then(() => {
          setPlayingAudioId(msgId);
        }).catch(err => {
          console.error("Audio playback error:", err);
          showAlert("Error playing audio. Please try again.");
          setPlayingAudioId(null);
        });
        
        audioPlayerRef.current.onended = () => setPlayingAudioId(null);
        audioPlayerRef.current.onerror = () => {
          showAlert("Failed to load audio stream.");
          setPlayingAudioId(null);
        };
      } catch (err) {
        console.error("Audio setup error:", err);
        setPlayingAudioId(null);
      }
    }
  };

  const handleFileChange = async (e, type) => {
    if (!activeChat._id && !activeChat.id) {
       showAlert(`This contact hasn't registered an account yet. Invite them to join!`, 'warning');
       return;
    }

    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) { // Increased to 20MB
      showAlert('File is too large. Max 20MB allowed.', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = async () => {
      try {
        const payload = {
          senderId: currentUser.id || currentUser._id,
          receiverNumber: activeChat.phoneNumber || activeChat.phone,
          messageType: type,
          fileData: reader.result,
          fileName: file.name,
          fileSize: (file.size / (1024 * 1024)).toFixed(2) + ' MB'
        };
        
        await axios.post(`${API_URL}/send`, payload);
        fetchMessages();
        fetchConversations();
        // Clear input
        if (e.target) e.target.value = '';
      } catch (err) {
        console.error("Upload error detail:", err.response?.data || err.message);
        showAlert(err.response?.data?.message || `Failed to send ${type}`);
      }
    };
  };

  const formatRecordingTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const showAlert = (message, type = 'danger') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 5000);
  };

  const API_URL = 'http://localhost:5000/api/messages';

  const fetchCallHistory = useCallback(async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/calls/history/${currentUser.id}`);
      setCallHistory(res.data);
    } catch (err) {
      console.error("Error fetching call history:", err);
    }
  }, [currentUser.id]);

  const scrollToBottom = (isSmooth = true) => {
    if (scrollContainerRef.current) {
      const { scrollHeight, clientHeight } = scrollContainerRef.current;
      scrollContainerRef.current.scrollTo({
        top: scrollHeight - clientHeight,
        behavior: isSmooth ? 'smooth' : 'auto'
      });
    }
  };

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
      // Show button if we're more than 300px away from bottom
      const isNearBottom = scrollHeight - scrollTop <= clientHeight + 300;
      setShowScrollButton(!isNearBottom);
    }
  };

  const fetchConversations = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/conversations/${currentUser.id}`);
      setConversations(response.data);
    } catch (err) {
      console.error('Error fetching conversations:', err);
    }
  }, [API_URL, currentUser.id]);

  const fetchAllUsers = useCallback(async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/auth/users');
      // Filter out current user
      setAllUsers(response.data.filter(u => u._id !== currentUser.id));
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  }, [currentUser.id]);

  const fetchSavedContacts = useCallback(async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/contacts/${currentUser.id}`);
      setSavedContacts(response.data);
    } catch (err) {
      console.error('Error fetching saved contacts:', err);
    }
  }, [currentUser.id]);

  const fetchMessages = useCallback(async () => {
    if (!activeChat) return;
    try {
      const response = await axios.get(`${API_URL}/${currentUser.id}/${activeChat._id}`);
      setMessages(response.data);
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  }, [activeChat, currentUser.id, API_URL]);

  useEffect(() => {
    fetchConversations();
    fetchAllUsers();
    fetchSavedContacts();
    fetchCallHistory();
    if (initialChat) {
      setActiveChat(initialChat);
      setShowSidebar(false);
    }
  }, [currentUser, initialChat, fetchConversations, fetchAllUsers, fetchSavedContacts, fetchCallHistory]);

  useEffect(() => {
    if (activeChat) {
      isInitialLoad.current = true;
      fetchMessages();
      const interval = setInterval(fetchMessages, 3000); // Poll for new messages every 3s
      return () => clearInterval(interval);
    }
  }, [activeChat, fetchMessages]);

  useEffect(() => {
    if (messages.length > 0) {
      if (isInitialLoad.current) {
        scrollToBottom(false);
        isInitialLoad.current = false;
        
        // Secondary scroll after a short delay to account for dynamic content/images
        setTimeout(() => scrollToBottom(false), 100);
        setTimeout(() => scrollToBottom(false), 500);
      } else {
        const container = scrollContainerRef.current;
        if (container) {
          const isNearBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 400;
          const lastMessage = messages[messages.length - 1];
          const isMyMessage = lastMessage?.senderId === currentUser.id;

          if (isNearBottom || isMyMessage) {
            scrollToBottom(true);
          }
        }
      }
    }
  }, [messages, currentUser.id]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    if (!activeChat._id && !activeChat.id) {
       showAlert(`This contact hasn't registered an account yet. Invite them to join!`, 'warning');
       return;
    }

    setShowEmojiPicker(false);

    try {
      if (editingMessage) {
        await axios.put(`${API_URL}/edit/${editingMessage._id}`, { text: newMessage });
        setEditingMessage(null);
      } else {
        await axios.post(`${API_URL}/send`, {
          senderId: currentUser.id || currentUser._id,
          receiverNumber: activeChat.phoneNumber || activeChat.phone,
          text: newMessage
        });
      }
      setNewMessage('');
      fetchMessages();
      fetchConversations();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Error sending message');
    }
  };

  const onEmojiClick = (emojiObject) => {
    setNewMessage(prevInput => prevInput + emojiObject.emoji);
  };

  const handleEditClick = (msg) => {
    setEditingMessage(msg);
    setNewMessage(msg.text || '');
    setMessageMenu(null);
  };

  const handleDeleteMessage = async (msgId) => {
    if (window.confirm("Delete this message?")) {
      try {
        await axios.delete(`${API_URL}/delete/${msgId}`);
        fetchMessages();
        setMessageMenu(null);
      } catch (err) {
        showAlert("Error deleting message");
      }
    }
  };

  const handleClearChat = async () => {
    if (window.confirm(`Are you sure you want to clear all messages with ${activeChat.fullname}?`)) {
      try {
        await axios.delete(`${API_URL}/clear/${currentUser.id}/${activeChat._id || activeChat.id}`);
        setMessages([]);
        fetchConversations();
        showAlert('Chat history cleared', 'success');
      } catch (err) {
        showAlert('Failed to clear chat history');
      }
    }
  };

  const cancelEdit = () => {
    setEditingMessage(null);
    setNewMessage('');
  };

  const startRecording = async () => {
    if (!activeChat._id && !activeChat.id) {
       showAlert(`This contact hasn't registered an account yet. Invite them to join!`, 'warning');
       return;
    }
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          try {
            await axios.post(`${API_URL}/send`, {
              senderId: currentUser.id || currentUser._id,
              receiverNumber: activeChat.phoneNumber || activeChat.phone,
              messageType: 'audio',
              fileData: reader.result,
              audioDuration: recordingTime
            });
            fetchMessages();
            fetchConversations();
          } catch (err) {
            showAlert('Failed to send voice message');
          }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      showAlert('Microphone access denied or not available');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
  };

  const handleStartChat = async (e) => {
    e.preventDefault();
    if (!searchNumber.trim()) return;
    
    setIsSearching(true);
    
    // 1. Try to find in registered users
    const registeredUser = allUsers.find(u => u.phoneNumber === searchNumber) || conversations.find(u => u.phoneNumber === searchNumber);
    
    if (registeredUser) {
      setActiveChat(registeredUser);
      setSearchNumber('');
      setIsSearching(false);
      setShowSidebar(false);
      return;
    }

    // Last resort: Check if it's in allUsers
    const searchFound = allUsers.find(u => u.phoneNumber === searchNumber);
    if (searchFound) {
      setActiveChat(searchFound);
      setSearchNumber('');
      setShowSidebar(false);
    } else {
      showAlert(`The number ${searchNumber} was not found in your contacts or as a registered user.`);
    }
    setIsSearching(false);
  };

  return (
    <div className="chat-container d-flex bg-white rounded-4 shadow-sm overflow-hidden" style={{ height: 'calc(100vh - 120px)', minHeight: '500px' }}>
      {/* Sidebar */}
      <div className={`chat-sidebar border-end ${!showSidebar ? 'd-none d-md-block' : 'w-100 w-md-25'}`} style={{ minWidth: '300px' }}>
        <div className="p-3 border-bottom bg-light">
          <h5 className="mb-3 fw-bold d-flex align-items-center justify-content-between">
            <span className="d-flex align-items-center gap-2">
              <MessageSquare size={20} className="text-primary" /> {view === 'chats' ? 'Messages' : 'Contacts'}
            </span>
            <div className="btn-group btn-group-sm">
              <button 
                className={`btn btn-sm ${view === 'chats' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setView('chats')}
              >Chats</button>
              <button 
                className={`btn btn-sm ${view === 'saved' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setView('saved')}
              >Saved</button>
              <button 
                className={`btn btn-sm ${view === 'calls' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setView('calls')}
              >Calls</button>
              <button 
                className={`btn btn-sm ${view === 'all' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setView('all')}
              >All</button>
            </div>
          </h5>
          <form onSubmit={handleStartChat} className="input-group input-group-sm">
            <span className="input-group-text bg-white border-end-0">
              <Search size={14} className="text-muted" />
            </span>
            <input
              type="text"
              className="form-control border-start-0"
              placeholder="Search by phone number..."
              value={searchNumber}
              onChange={(e) => setSearchNumber(e.target.value)}
            />
            <button className="btn btn-primary" type="submit" disabled={isSearching}>
              {isSearching ? '...' : 'Go'}
            </button>
          </form>
        </div>

        <div className="overflow-auto" style={{ height: 'calc(100% - 110px)' }}>
          {view === 'chats' ? (
            conversations.filter(u => 
              u.fullname.toLowerCase().includes(searchNumber.toLowerCase()) || 
              (u.phoneNumber && u.phoneNumber.includes(searchNumber))
            ).length === 0 ? (
              <div className="text-center p-5 text-muted">
                <p className="small">No conversations found.</p>
                {searchNumber.match(/^\+?[0-9]{5,15}$/) && (
                  <button 
                    className="btn btn-sm btn-primary mt-2"
                    onClick={handleStartChat}
                  >
                    Start new chat with {searchNumber}
                  </button>
                )}
              </div>
            ) : (
              conversations
                .filter(u => 
                  u.fullname.toLowerCase().includes(searchNumber.toLowerCase()) || 
                  (u.phoneNumber && u.phoneNumber.includes(searchNumber))
                )
                .map(user => (
                <div
                  key={user._id}
                  className={`p-3 d-flex align-items-center gap-3 border-bottom transition-all cursor-pointer ${activeChat?._id === user._id ? 'bg-primary text-dark' : 'hover-bg-light text-dark'}`}
                  onClick={() => {
                    setActiveChat(user);
                    setShowSidebar(false);
                  }}
                >
                  <div className="avatar rounded-circle bg-secondary d-flex align-items-center justify-content-center text-white" style={{ width: '45px', height: '45px', flexShrink: 0 }}>
                    {user.profilePhoto ? (
                      <img src={user.profilePhoto} alt={user.fullname} className="w-100 h-100 rounded-circle object-fit-cover" />
                    ) : (
                      <UserIcon size={20} />
                    )}
                  </div>
                  <div className="overflow-hidden flex-grow-1">
                    <div className="d-flex justify-content-between align-items-center">
                      <h6 className="mb-0 text-truncate">{user.fullname}</h6>
                      {user.lastMessage && (
                        <small className="opacity-50" style={{ fontSize: '10px' }}>
                          {new Date(user.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </small>
                      )}
                    </div>
                    <p className={`mb-0 small text-truncate text-dark`}>
                      {user.lastMessage ? user.lastMessage.text : user.phoneNumber}
                    </p>
                  </div>
                </div>
              ))
            )
          ) : view === 'saved' ? (
            savedContacts.filter(c => 
              c.name.toLowerCase().includes(searchNumber.toLowerCase()) || 
              c.phone.includes(searchNumber)
            ).length === 0 ? (
              <div className="text-center p-5 text-muted">
                <p className="small">No saved contacts found.</p>
              </div>
            ) : (
              savedContacts
                .filter(c => 
                  c.name.toLowerCase().includes(searchNumber.toLowerCase()) || 
                  c.phone.includes(searchNumber)
                )
                .map(contact => (
                <div
                  key={contact._id}
                  className={`p-3 d-flex align-items-center gap-3 border-bottom transition-all cursor-pointer ${activeChat?.phoneNumber === contact.phone ? 'bg-primary text-dark' : 'hover-bg-light text-dark'}`}
                  onClick={async () => {
                    // Try to find the actual user in 'allUsers' by phone number
                    let actualUser = allUsers.find(u => u.phoneNumber === contact.phone) || conversations.find(u => u.phoneNumber === contact.phone);
                    
                    if (actualUser) {
                      setActiveChat(actualUser);
                    } else {
                      // If not found in loaded lists
                      setActiveChat({
                        _id: null,
                        fullname: contact.name,
                        phoneNumber: contact.phone,
                        email: contact.email
                      });
                    }
                    setShowSidebar(false);
                  }}
                >
                  <div className="avatar rounded-circle bg-info d-flex align-items-center justify-content-center text-white" style={{ width: '45px', height: '45px', flexShrink: 0 }}>
                    <UserIcon size={20} />
                  </div>
                  <div className="overflow-hidden">
                    <h6 className="mb-0 text-truncate">{contact.name}</h6>
                    <p className={`mb-0 small text-truncate text-dark`}>
                      {contact.phone}
                    </p>
                  </div>
                </div>
              ))
            )
          ) : view === 'calls' ? (
             callHistory.length === 0 ? (
               <div className="text-center p-5 text-muted small">No recent calls</div>
             ) : (
                callHistory.map(call => {
                  const isOutgoing = call.callerId._id === currentUser.id;
                  const otherUser = isOutgoing ? call.receiverId : call.callerId;
                  return (
                    <div key={call._id} className="p-3 d-flex align-items-center gap-3 border-bottom hover-bg-light transition-all cursor-pointer">
                      <div className="avatar rounded-circle bg-secondary d-flex align-items-center justify-content-center text-white" style={{ width: '45px', height: '45px', flexShrink: 0 }}>
                        {otherUser?.profilePhoto ? (
                          <img src={otherUser.profilePhoto} alt="" className="w-100 h-100 rounded-circle object-fit-cover" />
                        ) : (
                          <UserIcon size={20} />
                        )}
                      </div>
                      <div className="flex-grow-1 overflow-hidden">
                        <div className="d-flex justify-content-between align-items-center">
                          <h6 className="mb-0 fw-bold text-truncate">{otherUser?.fullname || 'Unknown'}</h6>
                          <div className="text-end ms-2" style={{ whiteSpace: 'nowrap' }}>
                            <div className="tiny text-muted">{new Date(call.createdAt).toLocaleDateString()}</div>
                            <div className="tiny text-primary fw-bold">{new Date(call.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2 mt-1">
                          {call.status === 'missed' ? <PhoneMissed size={14} className="text-danger" /> : 
                           isOutgoing ? <PhoneOutgoing size={14} className="text-success" /> : 
                           <PhoneIncoming size={14} className="text-primary" />}
                          <span className="small text-muted text-truncate">
                            {call.status === 'missed' ? 'Missed' : isOutgoing ? 'Outgoing' : 'Incoming'} 
                            {call.duration > 0 && ` (${Math.floor(call.duration/60)}m ${call.duration%60}s)`}
                          </span>
                        </div>
                      </div>
                      <button 
                        className="btn btn-link p-0 text-success ms-auto" 
                        onClick={() => { setActiveChat(otherUser); onStartCall(otherUser); }}
                      >
                        <Phone size={18}/>
                      </button>
                    </div>
                  );
                })
             )
          ) : (
             allUsers.filter(u => 
               u.fullname.toLowerCase().includes(searchNumber.toLowerCase()) || 
               (u.phoneNumber && u.phoneNumber.includes(searchNumber))
             ).length === 0 ? (
               <div className="text-center p-5 text-muted">
                 <p className="small">No users found.</p>
               </div>
             ) : (
               allUsers
                 .filter(u => 
                   u.fullname.toLowerCase().includes(searchNumber.toLowerCase()) || 
                   (u.phoneNumber && u.phoneNumber.includes(searchNumber))
                 )
                 .map(user => (
                 <div
                   key={user._id}
                   className={`p-3 d-flex align-items-center gap-3 border-bottom transition-all cursor-pointer ${activeChat?._id === user._id ? 'bg-primary text-dark' : 'hover-bg-light text-dark'}`}
                   onClick={() => {
                     setActiveChat(user);
                     setShowSidebar(false);
                   }}
                 >
                   <div className="avatar rounded-circle bg-secondary d-flex align-items-center justify-content-center text-white" style={{ width: '45px', height: '45px', flexShrink: 0 }}>
                     {user.profilePhoto ? (
                       <img src={user.profilePhoto} alt={user.fullname} className="w-100 h-100 rounded-circle object-fit-cover" />
                     ) : (
                       <UserIcon size={20} />
                     )}
                   </div>
                   <div className="overflow-hidden">
                     <h6 className="mb-0 text-truncate">{user.fullname}</h6>
                     <p className={`mb-0 small text-truncate text-dark`}>
                       {user.phoneNumber}
                     </p>
                   </div>
                 </div>
               ))
             )
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={`chat-main d-flex flex-column flex-grow-1 position-relative ${showSidebar ? 'd-none d-md-flex' : 'w-100'}`}>
        {/* Floating Alert */}
        <div className="position-absolute top-0 start-50 translate-middle-x p-3 w-100" style={{ zIndex: 11000, maxWidth: '400px' }}>
             {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}
        </div>
        {activeChat ? (
          <>
            <div className="p-3 border-bottom d-flex align-items-center justify-content-between bg-light">
              <div className="d-flex align-items-center gap-3">
                <button className="btn btn-sm d-md-none p-0" onClick={() => setShowSidebar(true)}>
                  <ArrowLeft size={20} />
                </button>
                <div className="avatar rounded-circle bg-secondary d-flex align-items-center justify-content-center text-white" style={{ width: '40px', height: '40px' }}>
                   {activeChat.profilePhoto ? (
                    <img src={activeChat.profilePhoto} alt={activeChat.fullname} className="w-100 h-100 rounded-circle object-fit-cover" />
                  ) : (
                    <UserIcon size={18} />
                  )}
                </div>
                <div>
                  <h6 className="mb-0 fw-bold">{activeChat.fullname}</h6>
                  <span className="small text-success">Online</span>
                </div>
              </div>
           <div className="d-flex gap-2">
                 <button 
                  className="btn btn-outline-primary btn-sm rounded-pill px-3 d-flex align-items-center gap-1 shadow-sm" 
                  onClick={async () => {
                    try {
                      await axios.post('http://localhost:5000/api/contacts/add', {
                        userId: currentUser.id,
                        name: activeChat.fullname,
                        phone: activeChat.phoneNumber || activeChat.phone,
                        email: activeChat.email || ''
                      });
                      showAlert('Saved to Contacts!', 'success');
                    } catch (err) {
                      showAlert('Error saving contact: ' + (err.response?.data?.message || err.message));
                    }
                  }}
                 >
                   <UserIcon size={14} /> Save
                 </button>
                 <button className="btn btn-light btn-sm rounded-circle" onClick={() => onStartCall(activeChat)}><Phone size={16} /></button>
                 <div className="dropdown">
                   <button className="btn btn-light btn-sm rounded-circle" data-bs-toggle="dropdown"><MoreVertical size={16} /></button>
                   <ul className="dropdown-menu dropdown-menu-end shadow border-0 rounded-3">
                     <li>
                        <button className="dropdown-item d-flex align-items-center gap-2" onClick={() => setShowThemeModal(true)}>
                          <ImageIcon size={14} /> Theme & Wallpaper
                        </button>
                     </li>
                     {(chatBg !== defaultBg || (activeChat && localStorage.getItem(`chatBg_${activeChat._id || activeChat.id}`))) && (
                        <li>
                          <button className="dropdown-item d-flex align-items-center gap-2" onClick={resetTheme}>
                            <RotateCcw size={14} /> Reset Theme
                          </button>
                        </li>
                     )}
                     <li><hr className="dropdown-divider" /></li>
                     <li>
                       <button className="dropdown-item text-danger d-flex align-items-center gap-2" onClick={handleClearChat}>
                         <Trash2 size={14}/> Clear Chat
                       </button>
                     </li>
                   </ul>
                 </div>
              </div>
            </div>

            <div 
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="flex-grow-1 p-3 overflow-auto d-flex flex-column gap-2 position-relative" style={{ 
              backgroundColor: '#e5ddd5',
              backgroundImage: chatBg,
              backgroundRepeat: chatBg === defaultBg ? 'repeat' : 'no-repeat',
              backgroundSize: chatBg === defaultBg ? '400px' : 'cover',
              backgroundPosition: 'center'
            }}>
              {messages.map((msg, idx) => {
                const isMine = msg.senderId === currentUser.id;
                return (
                  <div
                    key={msg._id || idx}
                    className={`d-flex mb-1 ${isMine ? 'justify-content-end' : 'justify-content-start'}`}
                    onClick={() => messageMenu && setMessageMenu(null)}
                  >
                    <div
                      className={`whatsapp-bubble shadow-sm ${isMine ? 'sent' : 'received'} ${msg.isDeleted ? 'deleted' : ''}`}
                      style={{
                        position: 'relative',
                        padding: msg.messageType === 'image' ? '4px' : '8px 12px',
                        maxWidth: '75%',
                        fontSize: '0.95rem',
                        lineHeight: '1.4',
                        borderRadius: '7.5px',
                        backgroundColor: msg.isDeleted ? (isMine ? '#e1f5fe' : '#f0f0f0') : (isMine ? '#dcf8c6' : '#ffffff'),
                        boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)',
                        alignSelf: isMine ? 'flex-end' : 'flex-start',
                        borderTopRightRadius: isMine ? '0' : '7.5px',
                        borderTopLeftRadius: isMine ? '7.5px' : '0',
                        color: msg.isDeleted ? 'rgba(0,0,0,0.4)' : '#000000',
                        fontStyle: msg.isDeleted ? 'italic' : 'normal',
                        overflow: 'hidden'
                      }}
                    >
                      {/* Message Menu */}
                      {isMine && !msg.isDeleted && (
                        <div className="position-absolute top-0 end-0 mt-1 me-1" style={{ zIndex: 10 }}>
                          <button 
                            className="btn btn-link p-0 text-muted transition-all bubble-chevron" 
                            style={{ 
                              opacity: messageMenu === msg._id ? 1 : 0, 
                              transform: 'scale(1.1)' 
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setMessageMenu(messageMenu === msg._id ? null : msg._id);
                            }}
                          >
                            <ChevronDown size={18} />
                          </button>
                          
                          {messageMenu === msg._id && (
                            <div 
                              className="position-absolute top-100 end-0 mt-1 shadow-lg bg-white rounded-3 overflow-hidden animate-in" 
                              style={{ minWidth: '120px', border: '1px solid #eee' }}
                            >
                              <button 
                                className="w-100 text-start btn btn-light rounded-0 py-2 px-3 d-flex align-items-center gap-2 border-bottom" 
                                style={{ fontSize: '0.85rem' }}
                                onClick={() => handleEditClick(msg)}
                              >
                                <Edit2 size={14} className="text-primary"/> Edit
                              </button>
                              <button 
                                className="w-100 text-start btn btn-light rounded-0 py-2 px-3 d-flex align-items-center gap-2 text-danger" 
                                style={{ fontSize: '0.85rem' }}
                                onClick={() => handleDeleteMessage(msg._id)}
                              >
                                <Trash2 size={14}/> Delete
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="message-content pr-5">
                        {msg.isDeleted ? (
                           <span className="d-flex align-items-center gap-1">
                             <X size={14} /> This message was deleted
                           </span>
                        ) : msg.messageType === 'call' ? (
                           <div className="d-flex align-items-center gap-2 py-1">
                              <div className={`p-2 rounded-circle ${msg.callStatus === 'missed' ? 'bg-danger-subtle' : 'bg-primary-subtle'}`}>
                                 {msg.callStatus === 'missed' ? (
                                    <PhoneMissed size={18} className="text-danger" />
                                 ) : isMine ? (
                                    <PhoneOutgoing size={18} className="text-primary" />
                                 ) : (
                                    <PhoneIncoming size={18} className="text-primary" />
                                 )}
                              </div>
                              <div className="d-flex flex-column">
                                 <span className="fw-bold" style={{ fontSize: '0.9rem' }}>
                                    {msg.callStatus === 'missed' ? 'Missed voice call' : isMine ? 'Outgoing voice call' : 'Incoming voice call'}
                                 </span>
                                 <small className="text-muted">
                                    {msg.callStatus !== 'missed' && `${Math.floor(msg.callDuration / 60)}:${(msg.callDuration % 60).toString().padStart(2, '0')}`}
                                 </small>
                              </div>
                           </div>
                        ) : msg.messageType === 'audio' ? (
                           <div className="d-flex align-items-center gap-2 py-1" style={{ minWidth: '200px' }}>
                              <div 
                                className="rounded-circle bg-success d-flex align-items-center justify-content-center text-white p-2 shadow-sm cursor-pointer hover-scale"
                                onClick={() => playAudio(msg._id, msg.fileData || msg.audioData || "")}
                              >
                                 {playingAudioId === msg._id ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                              </div>
                              <div className="flex-grow-1 position-relative">
                                 <div className="rounded-pill bg-dark opacity-10 w-100" style={{ height: '3px' }}></div>
                                 <div className="position-absolute d-flex justify-content-between w-100 mt-1" style={{ fontSize: '10px', color: 'rgba(0,0,0,0.5)' }}>
                                    <span>{formatRecordingTime(msg.audioDuration || 0)}</span>
                                 </div>
                              </div>
                              <Mic size={14} className="text-secondary" />
                           </div>
                        ) : msg.messageType === 'image' ? (
                           <div className="py-1">
                              <img 
                                src={msg.fileData} 
                                alt="sent" 
                                className="img-fluid rounded-3 shadow-sm cursor-pointer hover-scale" 
                                style={{ maxHeight: '250px', objectFit: 'cover', minWidth: '150px' }} 
                                onClick={() => window.open(msg.fileData, '_blank')} 
                                onError={(e) => { e.target.src = 'https://placehold.co/400?text=Image+Load+Error'; }}
                              />
                           </div>
                        ) : msg.messageType === 'document' ? (
                           <div className="d-flex align-items-center gap-3 p-2 rounded-3 bg-white border shadow-sm" style={{ minWidth: '220px' }}>
                              <div className="p-2 rounded-3 bg-primary text-white d-flex align-items-center justify-content-center">
                                 <FileIcon size={24} />
                              </div>
                              <div className="overflow-hidden flex-grow-1">
                                 <div className="text-truncate fw-bold mb-0 text-dark" style={{ fontSize: '0.85rem' }} title={msg.fileName}>{msg.fileName || 'Document'}</div>
                                 <div className="text-muted" style={{ fontSize: '0.7rem' }}>{msg.fileSize || 'Unknown Size'}</div>
                              </div>
                              <a href={msg.fileData} download={msg.fileName || 'file'} className="btn btn-sm btn-link p-0 text-primary">
                                 <Download size={18} />
                              </a>
                           </div>
                        ) : msg.text}
                      </div>
                      
                      <div className="d-flex align-items-center justify-content-end gap-1 mt-1" style={{ fontSize: '0.65rem', color: 'rgba(0,0,0,0.45)' }}>
                        {msg.isEdited && !msg.isDeleted && <span className="me-1">edited</span>}
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</span>
                        {isMine && !msg.isDeleted && (
                          <div className="d-flex align-items-center" style={{ color: '#53bdeb' }}>
                            <svg viewBox="0 0 16 11" width="16" height="11" fill="currentColor"><path d="M15.01 3.316l-.478-.372a.365.365 0 00-.51.063L8.666 9.88a.32.32 0 01-.484.032l-.358-.325a.32.32 0 00-.484.032l-.378.483a.418.418 0 00.036.541l1.32 1.267a.418.418 0 00.608-.036l5.62-6.987a.363.363 0 00-.03-.541zM9.41 3.316l-.478-.372a.365.365 0 00-.51.063L3.066 9.88a.32.32 0 01-.484.032l-.358-.325a.32.32 0 00-.484.032l-.378.483a.418.418 0 00.036.541l1.32 1.267a.418.418 0 00.608-.036l5.62-6.987a.363.363 0 00-.03-.541z"></path></svg>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />

              {/* WhatsApp-style Scroll to Bottom Button */}
              {showScrollButton && (
                <button 
                  onClick={() => scrollToBottom(true)}
                  className="position-absolute bottom-0 end-0 mb-4 me-4 btn btn-light rounded-circle shadow-sm d-flex align-items-center justify-content-center animate-in"
                  style={{ width: '42px', height: '42px', zIndex: 100, border: '1px solid #ddd' }}
                >
                  <ChevronDown size={24} className="text-muted" />
                </button>
              )}
            </div>

            {/* Input Area */}
            <div className="border-top bg-white position-relative">
              {showEmojiPicker && (
                <div style={{ position: 'absolute', bottom: '100%', left: '10px', zIndex: 1000, paddingBottom: '10px' }}>
                  <EmojiPicker onEmojiClick={onEmojiClick} />
                </div>
              )}
              {editingMessage && (
                <div className="p-2 px-3 bg-light border-bottom d-flex justify-content-between align-items-center animate-in">
                  <div className="d-flex align-items-center gap-2 text-primary small">
                    <Edit2 size={14} /> <span>Editing message...</span>
                  </div>
                  <button className="btn btn-link p-0 text-muted" onClick={cancelEdit}><X size={18}/></button>
                </div>
              )}
              {isRecording ? (
                <div className="p-2 d-flex align-items-center justify-content-between gap-3 px-3 animate-in" style={{ backgroundColor: '#f0f2f5' }}>
                  <div className="d-flex align-items-center gap-3 text-danger fw-bold flex-grow-1">
                    <div className="recording-pulse">
                      <Mic size={20} />
                    </div>
                    <span className="small">{formatRecordingTime(recordingTime)}</span>
                    <div className="mx-2 flex-grow-1 d-flex gap-1 align-items-center">
                       {[...Array(12)].map((_, i) => (
                         <div key={i} className="bg-danger rounded-pill wave-bar" style={{ 
                           width: '3px', 
                           height: `${Math.random() * 20 + 5}px`,
                           animationDelay: `${i * 0.1}s`
                         }}></div>
                       ))}
                    </div>
                    <span className="tiny text-muted fw-normal animate-pulse">Slide to cancel</span>
                  </div>
                  <button className="btn btn-danger rounded-pill px-4 py-1 btn-sm shadow-sm d-flex align-items-center gap-2" onClick={stopRecording}>
                    <Square size={14}/> Stop & Send
                  </button>
                </div>
              ) : (
                <>
                  {/* Quick Reach Emojis Row */}
                  <div className="px-3 py-1 d-flex gap-3 bg-light border-bottom animate-in" style={{ backgroundColor: '#f0f2f5' }}>
                    {['👍', '❤️', '😂', '😮', '😢', '🙏', '🔥', '👏'].map(emoji => (
                      <button 
                        key={emoji} 
                        type="button" 
                        className="btn btn-link p-0 text-decoration-none hover-scale color-text" 
                        style={{ fontSize: '1.2rem' }}
                        onClick={() => setNewMessage(prev => prev + emoji)}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  <form onSubmit={handleSendMessage} className="p-2 d-flex align-items-center gap-2 px-3" style={{ backgroundColor: '#f0f2f5' }}>
                  <div className="d-flex gap-1">
                    <button type="button" className="btn btn-link text-muted p-0" onClick={() => setShowEmojiPicker(prev => !prev)}>
                      <svg viewBox="0 0 24 24" width="24" height="24" className="text-warning">
                        <path fill="currentColor" d="M12,2C6.47,2,2,6.47,2,12s4.47,10,10,10s10-4.47,10-10S17.53,2,12,2z M12,20c-4.42,0-8-3.58-8-8s3.58-8,8-8s8,3.58,8,8 S16.42,20,12,20z M7,9.5C7,8.67,7.67,8,8.5,8S10,8.67,10,9.5S9.33,11,8.5,11S7,10.33,7,9.5z M14,9.5c0-0.83,0.67-1.5,1.5-1.5 s1.5,0.67,1.5,1.5S16.33,11,15.5,11S14,10.33,14,9.5z M12,17.5c-2.33,0-4.39-1.45-5.27-3.5h10.55C16.39,16.05,14.33,17.5,12,17.5z"/>
                      </svg>
                    </button>
                    <button type="button" className="btn btn-link text-muted p-0" onClick={() => imageInputRef.current?.click()}>
                      <ImageIcon size={22} className="text-secondary" />
                    </button>
                    <button type="button" className="btn btn-link text-muted p-0" onClick={() => fileInputRef.current?.click()}>
                      <Paperclip size={22} className="text-secondary" />
                    </button>
                  </div>
                  <input type="file" hidden ref={imageInputRef} accept="image/*" onChange={(e) => handleFileChange(e, 'image')} />
                  <input type="file" hidden ref={fileInputRef} accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" onChange={(e) => handleFileChange(e, 'document')} />
                  <input
                    type="text"
                    className="form-control rounded-pill border-0 flex-grow-1 shadow-sm px-4"
                    style={{ fontSize: '15px', padding: '10px 15px' }}
                    placeholder={editingMessage ? "Update message..." : "Type a message"}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                  />
                  {newMessage.trim() || editingMessage ? (
                    <button className="btn btn-link text-primary p-0" type="submit">
                      {editingMessage ? <Save size={24} /> : <Send size={24} />}
                    </button>
                  ) : (
                    <button className="btn btn-link text-muted p-0" type="button" onClick={startRecording}>
                      <Mic size={24} />
                    </button>
                  )}
                  </form>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="h-100 d-flex flex-column align-items-center justify-content-center text-center p-5" style={{ backgroundColor: '#f0f2f5' }}>
            <div className="p-4 bg-white rounded-circle mb-4 shadow-sm">
              <MessageSquare size={80} className="text-success opacity-75" />
            </div>
            <h4 className="fw-light text-secondary">Note App</h4>
            <p className="text-muted small max-w-75 mx-auto">Send and receive messages without keeping your phone online.<br/>Use Note App on up to 4 linked devices and 1 phone at the same time.</p>
          </div>
        )}
      </div>

      <style>{`
        .cursor-pointer { cursor: pointer; }
        .hover-bg-light:hover { background-color: #f8f9fa; }
        .transition-all { transition: all 0.2s ease; }
        @keyframes flash {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        .flash-animation { animation: flash 1.5s infinite ease-in-out; }
        
        .recording-pulse {
          color: #dc3545;
          animation: pulse-red 1s infinite;
        }
        
        @keyframes pulse-red {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.7; }
          100% { transform: scale(1); opacity: 1; }
        }

        .wave-bar {
          animation: wave 1s infinite ease-in-out;
        }

        @keyframes wave {
          0%, 100% { height: 5px; }
          50% { height: 20px; }
        }

        .animate-pulse {
          animation: pulse-text 2s infinite;
        }

        @keyframes pulse-text {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        .whatsapp-bubble:hover .bubble-chevron {
          opacity: 1 !important;
        }
        .whatsapp-bubble.sent::after {
          content: "";
          position: absolute;
          top: 0;
          right: -8px;
          width: 0;
          height: 0;
          border: 4px solid transparent;
          border-top-color: #dcf8c6;
          border-left-color: #dcf8c6;
        }
        .whatsapp-bubble.received::after {
          content: "";
          position: absolute;
          top: 0;
          left: -8px;
          width: 0;
          height: 0;
          border: 4px solid transparent;
          border-top-color: #ffffff;
          border-right-color: #ffffff;
        }
        .animate-in {
          animation: fadeInScale 0.15s ease-out;
        }
        @keyframes fadeInScale {
          from { opacity: 0; transform: scale(0.95) translateY(-10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .whatsapp-bubble.sent.deleted::after { border-top-color: #e1f5fe; border-left-color: #e1f5fe; }
        .whatsapp-bubble.received.deleted::after { border-top-color: #f0f0f0; border-right-color: #f0f0f0; }
        .max-w-75 { max-width: 75%; }
        .tiny { font-size: 10px; }
        .pr-5 { padding-right: 40px; }
      `}</style>
      
      {/* Theme Suggestions Modal Overlay */}
      {showThemeModal && (
        <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style={{ zIndex: 12000, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)' }}>
          <div className="bg-white rounded-4 shadow-lg overflow-hidden animate-in" style={{ width: '90%', maxWidth: '500px' }}>
             <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-light">
                <div>
                   <h6 className="mb-0 fw-bold d-flex gap-2 align-items-center"><ImageIcon size={18} className="text-primary"/> Chat Wallpaper</h6>
                   {activeChat && (
                     <small className="text-muted d-block mt-1" style={{ fontSize: '11px' }}>
                       For: {activeChat.fullname} (ID: {activeChat._id || activeChat.id})
                     </small>
                   )}
                </div>
                <button className="btn btn-sm btn-light rounded-circle p-1 d-flex align-items-center" onClick={() => setShowThemeModal(false)}><X size={18}/></button>
             </div>
             <div className="p-3">
               <h6 className="small text-muted mb-3 fw-bold ps-1 text-uppercase">HD Suggestions</h6>
               <div className="row g-3">
                 {presetThemes.map((theme, i) => (
                    <div className="col-4 text-center" key={i}>
                       <div 
                         className="rounded-3 shadow-sm cursor-pointer" 
                         style={{ 
                           height: '100px', 
                           backgroundImage: theme.url, 
                           backgroundSize: theme.url === defaultBg ? '150px' : 'cover', 
                           backgroundPosition: 'center',
                           border: chatBg === theme.url ? '3px solid #0076fe' : '2px solid transparent',
                           transition: 'all 0.2s',
                           opacity: chatBg !== theme.url ? 0.9 : 1
                         }}
                         onClick={() => { 
                           setChatBg(theme.url); 
                           if (activeChat) {
                             const contactBgKey = `chatBg_${activeChat._id || activeChat.id}`;
                             localStorage.setItem(contactBgKey, theme.url);
                           } else {
                             localStorage.setItem('chatBg', theme.url); 
                           }
                           setShowThemeModal(false); 
                         }}
                         title={theme.name}
                       ></div>
                       <small className="d-block mt-2 text-dark fw-medium" style={{ fontSize: '11px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                         {theme.name}
                       </small>
                    </div>
                 ))}
                 <div className="col-4 text-center">
                   <label className="rounded-3 shadow-sm cursor-pointer d-flex flex-column align-items-center justify-content-center bg-light h-100 w-100 border hover-bg-light" style={{ minHeight: '100px', transition: 'all 0.2s' }}>
                      <ImageIcon size={24} className="text-secondary mb-2" />
                      <span className="fw-medium text-dark" style={{ fontSize: '11px' }}>Custom Photo...</span>
                      <input type="file" accept="image/*" className="d-none" onChange={(e) => { handleThemeChange(e); setShowThemeModal(false); }} />
                   </label>
                 </div>
               </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatBox;
