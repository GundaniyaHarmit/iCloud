import React, { useRef, useState, useEffect } from 'react';
import { Camera as CameraIcon, ArrowLeft, RefreshCw, Check } from 'lucide-react';
import axios from 'axios';

const Camera = ({ user, onBack }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [isCameraStarted, setIsCameraStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const API_URL = 'http://localhost:5000/api/services/photos';

  useEffect(() => {
    if (stream && videoRef.current && !capturedImage) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, capturedImage]);

  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported in this browser or insecure context.");
      }

      // Try with ideal constraints first
      let mediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } 
        });
      } catch (e) {
        console.warn("Failed with ideal constraints, trying basic video...", e);
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      
      setStream(mediaStream);
      setIsCameraStarted(true);
      setAlert(null);
    } catch (err) {
      console.error("Error accessing camera:", err);
      let errorMessage = "Could not access camera. Please ensure you have given permission.";
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMessage = "Camera access denied. Please click the camera icon in your browser's address bar to allow access, then refresh the page.";
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorMessage = "No camera found on this device.";
      } else if (err.name === 'NotReadableError') {
        errorMessage = "Camera is already in use by another application.";
      } else if (window.location.protocol !== 'https:' && 
                 window.location.hostname !== 'localhost' && 
                 window.location.hostname !== '127.0.0.1') {
        errorMessage = "Camera access requires a secure connection (HTTPS). Please use localhost or an HTTPS URL.";
      }

      setAlert({ type: 'danger', message: errorMessage });
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraStarted(false);
  };

  const capturePhoto = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (canvas && video) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      // Mirror the context to match the mirrored video feed
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = canvas.toDataURL('image/jpeg');
      setCapturedImage(imageData);
      stopCamera();
    }
  };

  const savePhoto = async () => {
    if (!capturedImage) return;

    setLoading(true);
    try {
      // Convert data URL to Blob
      const response = await fetch(capturedImage);
      const blob = await response.blob();
      
      const formData = new FormData();
      formData.append('userId', user.id);
      formData.append('image', blob, `camera_${Date.now()}.jpg`);
      formData.append('caption', 'Captured via Camera');

      await axios.post(`${API_URL}/add`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setAlert({ type: 'success', message: 'Photo saved to your gallery!' });
      setCapturedImage(null);
      setTimeout(() => setAlert(null), 3000);
    } catch (err) {
      console.error("Error saving photo:", err);
      setAlert({ type: 'danger', message: "Failed to save photo." });
    } finally {
      setLoading(false);
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    startCamera();
  };

  const handleBack = () => {
    stopCamera();
    onBack();
  };

  return (
    <div className="container py-4 min-vh-100 d-flex flex-column">
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div className="d-flex align-items-center gap-3">
          <button className="btn btn-outline-light rounded-circle shadow-sm" onClick={handleBack}>
            <ArrowLeft />
          </button>
          <h2 className="text-white mb-0 d-flex align-items-center gap-2 fw-light">
            <CameraIcon /> Camera
          </h2>
        </div>
      </div>

      <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center">
        {alert && (
          <div className={`alert alert-${alert.type} w-100 mb-4 shadow-lg rounded-4 animate-in`} style={{ maxWidth: '800px' }}>
            {alert.message}
          </div>
        )}

        {!isCameraStarted && !capturedImage ? (
          <div className="glass-card p-5 text-center shadow-lg border border-white border-opacity-20 animate-in rounded-5" style={{ maxWidth: '500px' }}>
            <div className="bg-primary bg-opacity-10 p-4 rounded-circle d-inline-block mb-4">
              <CameraIcon size={64} className="text-primary" />
            </div>
            <h3 className="text-dark mb-3">Ready to Capture?</h3>
            <p className="text-muted mb-4 text-center">Take a photo and sync it instantly across all your devices with iCloud.</p>
            <button className="btn btn-primary btn-lg w-100 py-3 rounded-pill shadow-lg fw-bold" onClick={startCamera}>
              Enable Camera
            </button>
          </div>
        ) : (
          <div className="w-100 position-relative d-flex flex-column align-items-center" style={{ maxWidth: '800px' }}>
            <div 
              className="rounded-5 overflow-hidden shadow-2xl border-4 border-white border-opacity-20 bg-black w-100 mb-4 position-relative group" 
              style={{ aspectRatio: '16/9', cursor: 'pointer' }}
            >
               {!capturedImage ? (
                 <>
                   <video 
                     ref={videoRef} 
                     autoPlay 
                     playsInline 
                     muted
                     className="w-100 h-100" 
                     style={{ objectFit: 'cover', transform: 'scaleX(-1)' }} // Mirror view for user
                     onClick={capturePhoto}
                   />
                   <div className="position-absolute bottom-0 start-0 end-0 p-3 bg-dark bg-opacity-50 text-white text-center opacity-0 group-hover-opacity-100 transition-all">
                     <CameraIcon className="me-2" size={20} /> Click Screen to Capture Photo
                   </div>
                 </>
               ) : (
                 <>
                   {/* Capture Flash Effect */}
                   <div className="camera-flash" key={Date.now()}></div>
                   
                   <img 
                     src={capturedImage} 
                     alt="Captured" 
                     className="w-100 h-100" 
                     style={{ objectFit: 'cover' }} 
                     onClick={savePhoto}
                     title="Click image to save"
                   />
                   {loading ? (
                     <div className="position-absolute inset-0 d-flex flex-column align-items-center justify-content-center bg-black bg-opacity-50">
                        <RefreshCw className="text-white animate-spin mb-3" size={48} />
                        <span className="text-white fw-bold">Saving to Cloud...</span>
                     </div>
                   ) : (
                     <div className="position-absolute bottom-0 start-0 end-0 p-3 bg-primary bg-opacity-80 text-white text-center animate-in">
                       <Check size={20} className="me-2" /> Captured! Click the Photo again to <b>Save to Cloud</b>
                     </div>
                   )}
                 </>
               )}
               <canvas ref={canvasRef} style={{ display: 'none' }} />
            </div>

            <div className="d-flex gap-3 mt-2">
              {!capturedImage ? (
                <button 
                  className="btn btn-light btn-lg rounded-circle shadow-lg p-4 d-flex align-items-center justify-content-center" 
                  onClick={capturePhoto}
                  style={{ width: '80px', height: '80px', border: '5px solid #007AFF' }}
                >
                  <div className="bg-primary rounded-circle" style={{ width: '40px', height: '40px' }}></div>
                </button>
              ) : (
                <>
                  <button 
                    className="btn btn-outline-light btn-lg rounded-pill px-4 shadow-lg d-flex align-items-center gap-2" 
                    onClick={retakePhoto}
                    disabled={loading}
                  >
                    <RefreshCw size={20} /> Retake
                  </button>
                  <button 
                    className="btn btn-primary btn-lg rounded-pill px-5 shadow-lg d-flex align-items-center gap-2" 
                    onClick={savePhoto}
                    disabled={loading}
                  >
                    {loading ? <RefreshCw className="animate-spin" size={20} /> : <><Check size={20} /> Save to Cloud</>}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Camera;
