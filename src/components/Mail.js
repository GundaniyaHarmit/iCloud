import React, { useState, useEffect, useRef } from 'react';
import { Send, AtSign, MessageCircle, ArrowLeft, Mail as MailIcon, Trash2 } from 'lucide-react';
import axios from 'axios';

const Mail = ({ user, onBack }) => {
  const [formData, setFormData] = useState({
    recipient: '',
    subject: '',
    body: ''
  });
  const [sentMails, setSentMails] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [alert, setAlert] = useState(null); // { type: 'success', message: '' }
  const scrollRef = useRef(null);

  const API_URL = 'http://localhost:5000/api/mail';

  useEffect(() => {
    fetchSentMails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [sentMails]);

  const fetchSentMails = async () => {
    try {
      const response = await axios.get(`${API_URL}/sent/${user.id}`);
      setSentMails(response.data);
    } catch (err) {
      console.error("Error fetching mails:", err);
    } finally {
      setFetching(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Permanently delete this mail from your history?")) return;
    try {
      await axios.delete(`${API_URL}/${id}`);
      setAlert({ type: 'warning', message: 'Mail record deleted found history.' });
      setTimeout(() => setAlert(null), 3000);
      fetchSentMails();
    } catch (err) {
      console.error("Error deleting mail:", err);
      if (err.response?.status === 404) {
          setAlert({ type: 'info', message: 'This record was already removed. Refreshing list...' });
          fetchSentMails();
      } else {
          setAlert({ type: 'danger', message: 'Failed to delete mail. Please check server.' });
      }
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${API_URL}/send`, {
        ...formData,
        senderId: user.id
      });
      setAlert({ type: 'success', message: 'Mail Sent Successfully!' });
      setTimeout(() => setAlert(null), 3000);
      setFormData({ recipient: '', subject: '', body: '' });
      fetchSentMails();
    } catch (err) {
      setAlert({ type: 'danger', message: 'Error sending mail.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-outline-light rounded-circle shadow-sm" onClick={onBack}>
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-white mb-0 d-flex align-items-center gap-3">
          <MailIcon size={32} /> Mail Service
        </h2>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show shadow-lg rounded-4 mb-4`} role="alert">
           <div className="fw-bold d-flex align-items-center gap-2">
             {alert.type === 'success' ? '✓' : 'ℹ'} {alert.message}
           </div>
           <button type="button" className="btn-close" onClick={() => setAlert(null)}></button>
        </div>
      )}

      <div className="row g-4 mt-2">
        {/* Compose Form */}
        <div className="col-lg-5">
          <div className="glass-card shadow-lg p-4">
            <h4 className="fw-bold mb-4 text-dark d-flex align-items-center gap-2">
              <Send size={20} className="text-primary" /> New Message
            </h4>

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small fw-medium">Recipient Email</label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 text-muted">
                    <AtSign size={18} />
                  </span>
                  <input
                    type="email"
                    name="recipient"
                    className="form-control border-start-0"
                    placeholder="to@example.com"
                    value={formData.recipient}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-medium">Subject</label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 text-muted">
                    <MessageCircle size={18} />
                  </span>
                  <input
                    type="text"
                    name="subject"
                    className="form-control border-start-0"
                    placeholder="Enter subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label small fw-medium">Message Body</label>
                <textarea
                  name="body"
                  className="form-control"
                  rows="5"
                  style={{ borderRadius: '12px' }}
                  placeholder="Type your message here..."
                  value={formData.body}
                  onChange={handleChange}
                  required
                ></textarea>
              </div>

              <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold" disabled={loading}>
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>

        {/* Sent Mails List */}
        <div className="col-lg-7">
          <div ref={scrollRef} className="glass-card shadow-lg p-4 h-100 overflow-auto" style={{ maxHeight: '600px' }}>
            <h4 className="fw-bold mb-4 text-dark">Sent History</h4>

            {fetching ? (
              <div className="text-center py-5 text-muted">Loading history...</div>
            ) : sentMails.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <MailIcon size={48} className="mb-3 opacity-25" />
                <p>Your inbox is empty. Start composing!</p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {sentMails.map((mail) => (
                  <div key={mail._id} className="p-3 bg-white bg-opacity-50 rounded-4 border border-light shadow-sm position-relative">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="fw-bold text-primary small">{mail.recipient}</span>
                      <div className="d-flex align-items-center gap-2">
                        <span className="text-muted" style={{ fontSize: '0.75rem' }}>{new Date(mail.createdAt).toLocaleString()}</span>
                        <button 
                          onClick={() => handleDelete(mail._id)}
                          className="btn btn-link text-danger p-0 border-0"
                          title="Delete Mail"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="fw-semibold text-dark mb-1">{mail.subject}</div>
                    <p className="text-muted small mb-0 text-truncate">{mail.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Mail;

