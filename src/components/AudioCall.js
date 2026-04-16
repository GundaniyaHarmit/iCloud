import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import Peer from 'simple-peer';
import { Phone, PhoneOff, Mic, MicOff, User as UserIcon, ShieldCheck } from 'lucide-react';
import { socket } from '../socket';
import { motion, AnimatePresence } from 'framer-motion';

const AudioCall = ({ currentUser, activeChat, incomingCallData, onEndCall }) => {
    const [callAccepted, setCallAccepted] = useState(false);
    const [callEnded, setCallEnded] = useState(false);
    const [stream, setStream] = useState(null);
    const [receivingCall, setReceivingCall] = useState(!!incomingCallData);
    const [caller] = useState(incomingCallData?.from || "");
    const [callerName] = useState(incomingCallData?.name || activeChat?.fullname || "iCloud User");
    const [callerSignal] = useState(incomingCallData?.signal || null);
    const [isMuted, setIsMuted] = useState(false);
    const [duration, setDuration] = useState(0);
    const [connectionStatus, setConnectionStatus] = useState(incomingCallData ? "Incoming Call" : "Calling...");

    const myAudio = useRef();
    const userAudio = useRef();
    const connectionRef = useRef();
    const timerRef = useRef();

    // --- Utility: Log Call ---
    const logCall = useCallback(async (status, finalDuration = 0) => {
        try {
            const receiverId = incomingCallData || receivingCall ? currentUser.id : (activeChat._id || activeChat.id);
            const callerId = incomingCallData || receivingCall ? caller : currentUser.id;
            
            await axios.post('http://localhost:5000/api/calls/log', {
                callerId,
                receiverId,
                status,
                duration: finalDuration,
                type: 'audio'
            });
        } catch (err) {
            console.error("Failed to log call:", err);
        }
    }, [activeChat, caller, currentUser.id, incomingCallData, receivingCall]);

    // --- Connection Logic: Start Stream ---
    useEffect(() => {
        const constraints = { audio: true, video: false };
        navigator.mediaDevices.getUserMedia(constraints)
            .then((currentStream) => {
                setStream(currentStream);
                if (myAudio.current) myAudio.current.srcObject = currentStream;

                // If we are starting the call
                if (!incomingCallData) {
                    initiateCall(currentStream);
                }
            })
            .catch(err => {
                console.error("Microphone Access Error:", err);
                alert("Microphone access is required for calls.");
                onEndCall();
            });

        socket.on("callAccepted", (signal) => {
            setConnectionStatus("Connected");
            setCallAccepted(true);
            if (connectionRef.current) {
                connectionRef.current.signal(signal);
            }
        });

        socket.on("callEnded", () => {
            handleCallEndedInternally();
        });

        return () => {
            socket.off("callAccepted");
            socket.off("callEnded");
            cleanup();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // --- Timer Logic ---
    useEffect(() => {
        if (callAccepted && !callEnded) {
            timerRef.current = setInterval(() => {
                setDuration(prev => prev + 1);
            }, 1000);
        } else {
            clearInterval(timerRef.current);
        }
        return () => clearInterval(timerRef.current);
    }, [callAccepted, callEnded]);

    const formatTime = (sec) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    // --- Core WebRTC Actions ---
    const initiateCall = (currentStream) => {
        const peer = new Peer({ initiator: true, trickle: false, stream: currentStream });

        peer.on("signal", (data) => {
            socket.emit("callUser", {
                userToCall: activeChat._id || activeChat.id,
                signalData: data,
                from: currentUser.id,
                name: currentUser.fullname
            });
        });

        peer.on("stream", (remoteStream) => {
            if (userAudio.current) userAudio.current.srcObject = remoteStream;
        });

        connectionRef.current = peer;
    };

    const answerCall = () => {
        setCallAccepted(true);
        setReceivingCall(false);
        setConnectionStatus("Connected");
        
        const peer = new Peer({ initiator: false, trickle: false, stream: stream });

        peer.on("signal", (data) => {
            socket.emit("answerCall", { signal: data, to: caller });
        });

        peer.on("stream", (remoteStream) => {
            if (userAudio.current) userAudio.current.srcObject = remoteStream;
        });

        if (callerSignal) peer.signal(callerSignal);
        connectionRef.current = peer;
    };

    const handleCallEndedInternally = () => {
        setCallEnded(true);
        cleanup();
        onEndCall();
    };

    const endCall = () => {
        const targetId = incomingCallData ? caller : (activeChat?._id || activeChat?.id);
        socket.emit("endCall", { to: targetId });
        logCall(callAccepted ? 'accepted' : 'missed', duration);
        handleCallEndedInternally();
    };

    const cleanup = () => {
        if (stream) stream.getTracks().forEach(t => t.stop());
        if (connectionRef.current) {
            try { connectionRef.current.destroy(); } catch (e) {}
        }
    };

    const toggleMute = () => {
        if (stream) {
            stream.getAudioTracks()[0].enabled = isMuted;
            setIsMuted(!isMuted);
        }
    };

    return (
        <AnimatePresence>
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="voice-call-overlay"
            >
                <div className="call-ambient-bg" />
                
                <div className="call-content-wrapper">
                    {/* Security Tag */}
                    <motion.div 
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="security-tag"
                    >
                        <ShieldCheck size={14} className="me-2" />
                        End-to-end encrypted
                    </motion.div>

                    {/* Avatar Section */}
                    <div className="avatar-section">
                        <motion.div 
                            className={`avatar-ring ${callAccepted ? 'talking' : 'calling'}`}
                            animate={callAccepted ? {} : { scale: [1, 1.1, 1] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                        >
                            <div className="call-avatar">
                                {activeChat?.profilePhoto || incomingCallData?.profilePhoto ? (
                                    <img src={activeChat?.profilePhoto || incomingCallData?.profilePhoto} alt="" />
                                ) : (
                                    <div className="avatar-placeholder">
                                        {callerName.charAt(0).toUpperCase()}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                        <motion.h2 className="caller-name">{callerName}</motion.h2>
                        <div className="call-status">
                            {callAccepted ? (
                                <span className="duration-timer">{formatTime(duration)}</span>
                            ) : (
                                <span className="status-text pulse-text">{connectionStatus}</span>
                            )}
                        </div>
                    </div>

                    {/* Controls Section */}
                    <div className="controls-section">
                        <div className="controls-backdrop">
                            {receivingCall && !callAccepted ? (
                                <div className="incoming-actions">
                                    <button className="control-btn end" onClick={endCall} title="Decline">
                                        <PhoneOff size={32} />
                                    </button>
                                    <button className="control-btn accept" onClick={answerCall} title="Accept">
                                        <Phone size={32} />
                                    </button>
                                </div>
                            ) : (
                                <div className="active-actions">
                                    <button 
                                        className={`control-btn secondary ${isMuted ? 'muted' : ''}`} 
                                        onClick={toggleMute}
                                    >
                                        {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
                                    </button>
                                    
                                    <button className="control-btn end" onClick={endCall} title="Hang up">
                                        <PhoneOff size={32} />
                                    </button>

                                    <div className="control-btn-spacer" />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Audio Elements */}
                <audio playsInline ref={myAudio} autoPlay muted style={{ display: 'none' }} />
                <audio playsInline ref={userAudio} autoPlay style={{ display: 'none' }} />

                <style>{`
                    .voice-call-overlay {
                        position: fixed;
                        top: 0;
                        left: 0;
                        width: 100vw;
                        height: 100vh;
                        z-index: 100000;
                        background: #0b141a;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        overflow: hidden;
                        color: white;
                        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                    }

                    .call-ambient-bg {
                        position: absolute;
                        top: -50%;
                        left: -50%;
                        width: 200%;
                        height: 200%;
                        background: radial-gradient(circle at center, #128c7e22 0%, #0b141a 70%);
                        z-index: -1;
                    }

                    .call-content-wrapper {
                        width: 100%;
                        max-width: 450px;
                        height: 100%;
                        padding: 60px 20px;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                        align-items: center;
                        position: relative;
                    }

                    .security-tag {
                        background: rgba(255, 255, 255, 0.05);
                        padding: 6px 16px;
                        border-radius: 20px;
                        font-size: 0.75rem;
                        color: #8696a0;
                        display: flex;
                        align-items: center;
                        backdrop-filter: blur(10px);
                    }

                    .avatar-section {
                        text-align: center;
                        margin-top: -40px;
                    }

                    .avatar-ring {
                        width: 160px;
                        height: 160px;
                        border-radius: 50%;
                        padding: 10px;
                        margin: 0 auto 30px;
                        background: rgba(255, 255, 255, 0.02);
                        border: 1px solid rgba(255, 255, 255, 0.05);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-ring.calling {
                        box-shadow: 0 0 60px rgba(18, 140, 126, 0.1);
                    }

                    .call-avatar {
                        width: 100%;
                        height: 100%;
                        border-radius: 50%;
                        overflow: hidden;
                        background: #202c33;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-placeholder {
                        font-size: 60px;
                        font-weight: 300;
                        color: #8696a0;
                    }

                    .call-avatar img {
                        width: 100%;
                        height: 100%;
                        object-fit: cover;
                    }

                    .caller-name {
                        font-size: 2rem;
                        font-weight: 500;
                        margin-bottom: 10px;
                    }

                    .call-status {
                        height: 24px;
                    }

                    .duration-timer {
                        font-size: 1.1rem;
                        color: #8696a0;
                        font-variant-numeric: tabular-nums;
                    }

                    .status-text {
                        color: #8696a0;
                        font-size: 1.1rem;
                    }

                    .pulse-text {
                        animation: opacityPulse 2s infinite;
                    }

                    @keyframes opacityPulse {
                        0%, 100% { opacity: 0.5; }
                        50% { opacity: 1; }
                    }

                    .controls-section {
                        width: 100%;
                        padding-bottom: 40px;
                    }

                    .controls-backdrop {
                        background: rgba(32, 44, 51, 0.8);
                        backdrop-filter: blur(20px);
                        border-radius: 40px;
                        padding: 24px;
                        border: 1px solid rgba(255, 255, 255, 0.05);
                    }

                    .incoming-actions {
                        display: flex;
                        justify-content: space-around;
                        align-items: center;
                    }

                    .active-actions {
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        gap: 30px;
                    }

                    .control-btn {
                        width: 64px;
                        height: 64px;
                        border-radius: 50%;
                        border: none;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        transition: all 0.2s ease;
                        box-shadow: 0 10px 20px rgba(0,0,0,0.2);
                    }

                    .control-btn:active {
                        transform: scale(0.9);
                    }

                    .control-btn.accept {
                        background: #00a884;
                    }

                    .control-btn.end {
                        background: #f15c5c;
                    }

                    .control-btn.secondary {
                        background: rgba(255, 255, 255, 0.1);
                        width: 54px;
                        height: 54px;
                    }

                    .control-btn.secondary.muted {
                        background: white;
                        color: #0b141a;
                    }

                    .control-btn-spacer {
                        width: 54px; /* Matches secondary btn for symmetry */
                    }
                `}</style>
            </motion.div>
        </AnimatePresence>
    );
};

export default AudioCall;
