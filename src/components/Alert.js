import React from 'react';
import { CheckCircle, AlertCircle, Info, XCircle } from 'lucide-react';

const Alert = ({ type = 'info', message, onClose }) => {
  if (!message) return null;

  const getIcon = () => {
    switch (type) {
      case 'success': return <CheckCircle size={20} />;
      case 'danger':
      case 'error': return <XCircle size={20} />;
      case 'warning': return <AlertCircle size={20} />;
      default: return <Info size={20} />;
    }
  };

  const getBootstrapClass = () => {
    switch (type) {
      case 'success': return 'alert-success';
      case 'danger':
      case 'error': return 'alert-danger';
      case 'warning': return 'alert-warning';
      default: return 'alert-info';
    }
  };

  return (
    <div 
        className={`alert ${getBootstrapClass()} alert-dismissible fade show d-flex align-items-center shadow-sm border-0 rounded-4 animate-in-alert mb-3`} 
        role="alert"
        style={{ zIndex: 11000 }}
    >
      <div className="me-2 d-flex align-items-center">
        {getIcon()}
      </div>
      <div className="flex-grow-1 pe-3 text-break">
        {message}
      </div>
      {onClose && (
        <button 
            type="button" 
            className="btn-close shadow-none" 
            onClick={onClose} 
            aria-label="Close"
            style={{ fontSize: '0.65rem', top: '50%', transform: 'translateY(-50%)' }}
        ></button>
      )}
      <style>{`
          .animate-in-alert {
              animation: slideInRight 0.3s ease-out;
          }
          @keyframes slideInRight {
              from { transform: translateX(100%); opacity: 0; }
              to { transform: translateX(0); opacity: 1; }
          }
      `}</style>
    </div>
  );
};

export default Alert;
