import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import Mail from './components/Mail';
import Photos from './components/Photos';
import Notes from './components/Notes';
import Calendar from './components/Calendar';
import Drive from './components/Drive';
import SettingsView from './components/Settings';
import ChatBox from './components/ChatBox';
import Contacts from './components/Contacts';
import { 
  Cloud, 
  Mail as MailIcon, 
  Settings, 
  Image as ImageIcon, 
  StickyNote, 
  Calendar as CalendarIcon, 
  Camera as CameraIcon,
  MessageSquare,
  Users,
  Bell
} from 'lucide-react';
import Camera from './components/Camera';
import AudioCall from './components/AudioCall';

import { socket } from './socket';

const Dashboard = ({ user, onLogout, onUpdate, theme, setTheme }) => {
  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [lastMsgCount, setLastMsgCount] = useState(0);
  const [showNotification, setShowNotification] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null); // { from, name, signal, type }
  const [activeCallUser, setActiveCallUser] = useState(null);

  const handleStartCall = (targetUser) => {
    setActiveCallUser(targetUser);
  };

  useEffect(() => {
    socket.connect();
    socket.emit("join", user.id);

    socket.on("callUser", (data) => {
        setIncomingCall(data);
    });

    return () => {
        socket.off("callUser");
        socket.disconnect();
    };
  }, [user.id]);

  const checkNewMessages = useCallback(async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/messages/conversations/${user.id}`);
      if (res.data.length > lastMsgCount) {
          const newContact = res.data[0]; 
          if (currentView !== 'chat') {
              setShowNotification({
                  title: 'New Message',
                  text: `You have a new message from ${newContact.fullname}`,
                  user: newContact
              });
              setTimeout(() => setShowNotification(null), 5000);
          }
      }
      setLastMsgCount(res.data.length);
    } catch (err) {
      console.error("Notification check error:", err);
    }
  }, [user.id, lastMsgCount, currentView]);

  useEffect(() => {
    const interval = setInterval(checkNewMessages, 5000);
    return () => clearInterval(interval);
  }, [checkNewMessages]);

  const apps = [
    { id: 'mail', name: 'Mail', icon: <MailIcon size={32} color="#fff" />, bg: 'linear-gradient(180deg, #5AC8FA 0%, #007AFF 100%)' },
    { id: 'photos', name: 'Photos', icon: <ImageIcon size={32} color="#fff" />, bg: 'linear-gradient(180deg, #FF2D55 0%, #FF3B30 100%)' },
    { id: 'icloud', name: 'iCloud Drive', icon: <Cloud size={32} color="#fff" />, bg: 'linear-gradient(180deg, #4CD964 0%, #28CD41 100%)' },
    { id: 'notes', name: 'Notes', icon: <StickyNote size={32} color="#fff" />, bg: 'linear-gradient(180deg, #FFCC00 0%, #FF9500 100%)' },
    { id: 'calendar', name: 'Calendar', icon: <CalendarIcon size={32} color="#fff" />, bg: 'linear-gradient(180deg, #FF3B30 0%, #FF9500 100%)' },
    { id: 'camera', name: 'Camera', icon: <CameraIcon size={32} color="#fff" />, bg: 'linear-gradient(180deg, #5856D6 0%, #AF52DE 100%)' },
    { id: 'settings', name: 'Settings', icon: <Settings size={32} color="#fff" />, bg: 'linear-gradient(180deg, #8E8E93 0%, #636366 100%)' },
    { id: 'chat', name: 'Messages', icon: <MessageSquare size={32} color="#fff" />, bg: 'linear-gradient(180deg, #34C759 0%, #248A3D 100%)' },
    { id: 'contacts', name: 'Contacts', icon: <Users size={32} color="#fff" />, bg: 'linear-gradient(180deg, #FF9500 0%, #FF5E3A 100%)' },
  ];

  const handleAppClick = (appId) => {
    setCurrentView(appId);
    if (appId !== 'chat') {
        setSelectedChatUser(null);
    }
  };

  const renderView = () => {
    switch (currentView) {
      case 'mail': return <Mail user={user} onBack={() => setCurrentView('dashboard')} />;
      case 'photos': return <Photos user={user} onBack={() => setCurrentView('dashboard')} />;
      case 'notes': return <Notes user={user} onBack={() => setCurrentView('dashboard')} />;
      case 'calendar': return <Calendar user={user} onBack={() => setCurrentView('dashboard')} />;
      case 'icloud': return <Drive user={user} onBack={() => setCurrentView('dashboard')} />;
      case 'camera': return <Camera user={user} onBack={() => setCurrentView('dashboard')} />;
      case 'settings': return <SettingsView user={user} onBack={() => setCurrentView('dashboard')} onUpdate={onUpdate} theme={theme} setTheme={setTheme} />;
      case 'chat': return (
        <div className="container mt-5">
           <div className="d-flex justify-content-between align-items-center mb-3">
             <button className="btn btn-outline-light btn-sm" onClick={() => setCurrentView('dashboard')}>Back</button>
             <h3 className="mb-0 text-white">iMessage</h3>
           </div>
           <ChatBox currentUser={user} initialChat={selectedChatUser} onStartCall={handleStartCall} />
        </div>
      );
      case 'contacts': return <Contacts user={user} onBack={() => setCurrentView('dashboard')} onChat={(u) => {
        setSelectedChatUser(u);
        setCurrentView('chat');
      }} onCall={handleStartCall} />;
      default: return null;
    }
  };

  return (
    <div className="container-fluid min-vh-100 d-flex flex-column" style={{
      background: 'rgba(255, 255, 255, 0.1)',
      backdropFilter: 'blur(30px)',
      WebkitBackdropFilter: 'blur(30px)'
    }}>
      
      {/* Call Overlay */}
      {(incomingCall || activeCallUser) && (
          <AudioCall 
            currentUser={user}
            activeChat={activeCallUser || { fullname: incomingCall?.name, id: incomingCall?.from }}
            incomingCallData={incomingCall}
            onEndCall={() => {
                setIncomingCall(null);
                setActiveCallUser(null);
            }}
          />
      )}

      {currentView !== 'dashboard' ? renderView() : (
      <main className="flex-grow-1 d-flex flex-column align-items-center pt-5 text-white">
        <h1 className="display-4 fw-light mb-2">Welcome back, {(user?.fullname || user?.name || user?.email || 'User').split(' ')[0]}😎</h1>
        <p className="text-white text-opacity-75 mb-5 lead">Everything you need, everywhere you go.</p>

        <div className="container px-xl-5">
          <div className="row row-cols-3 row-cols-md-4 row-cols-lg-6 g-4 justify-content-center">
            {apps.map((app, index) => (
              <div key={index} 
                className="col d-flex flex-column align-items-center gap-2 text-center" 
                style={{ cursor: 'pointer', transition: 'transform 0.2s ease' }}
                onClick={() => handleAppClick(app.id)}
              >
                <div 
                  className="rounded-4 d-flex justify-content-center align-items-center shadow-lg hover-scale" 
                  style={{
                    width: '80px',
                    height: '80px',
                    background: app.bg,
                  }}
                  onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                  onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  {app.icon}
                </div>
                <span className="small fw-semibold mt-1">{app.name}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
      )}

      {/* Notification Popup */}
      {showNotification && (
        <div className="position-fixed top-0 end-0 m-4 p-3 glass-card shadow-2xl animate-in" style={{ zIndex: 9999, maxWidth: '300px', cursor: 'pointer' }} onClick={() => {
            setSelectedChatUser(showNotification.user);
            setCurrentView('chat');
            setShowNotification(null);
        }}>
            <div className="d-flex align-items-center gap-3">
                <div className="bg-primary p-2 rounded-circle text-white">
                    <Bell size={20} />
                </div>
                <div>
                    <h6 className="mb-0 fw-bold">{showNotification.title}</h6>
                    <small className="text-dark-emphasis">{showNotification.text}</small>
                </div>
            </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-4 text-center text-white text-opacity-50 small">
          © {new Date().getFullYear()} iCloud Clone. All rights reserved.
      </footer>
    </div>
  );
};

export default Dashboard;
