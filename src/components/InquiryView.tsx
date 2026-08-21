import React, { useState, useEffect } from 'react';
import { SafeUser, InquiryItem } from '../types';
import { api } from '../lib/api';
import {
  MessageSquare,
  Plus,
  Send,
  CheckCircle2,
  Clock,
  HelpCircle,
  Paperclip,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

interface Props {
  user: SafeUser;
}

export function InquiryView({ user }: Props) {
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInquiry, setSelectedInquiry] = useState<InquiryItem | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // New ticket form states
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<'Deposit' | 'Withdrawal' | 'Mining' | 'Earnings' | 'Referral' | 'Security' | 'General'>('General');
  const [message, setMessage] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [replying, setReplying] = useState(false);

  const fetchInquiries = async () => {
    try {
      const res = await api.getInquiries();
      setInquiries(res.inquiries);
      if (selectedInquiry) {
        const updated = res.inquiries.find((i) => i.id === selectedInquiry.id);
        if (updated) setSelectedInquiry(updated);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  const handleCreateInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    setSubmitting(true);
    try {
      const res = await api.createInquiry({
        subject: subject.trim(),
        category,
        message: message.trim(),
        attachmentUrl: attachmentUrl.trim() || undefined,
      });

      setSubject('');
      setMessage('');
      setAttachmentUrl('');
      setShowNewModal(false);
      fetchInquiries();
      setSelectedInquiry(res.inquiry);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInquiry || !replyMessage.trim()) return;

    setReplying(true);
    try {
      const res = await api.replyInquiry(selectedInquiry.id, replyMessage.trim());
      setReplyMessage('');
      setSelectedInquiry(res.inquiry);
      fetchInquiries();
    } catch (err) {
      console.error(err);
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center space-x-2">
            <MessageSquare className="w-6 h-6 text-[#F0B90B]" />
            <span>Support & Inquiries</span>
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm mt-1">
            Direct communication channel with USDT_EARN administrators for deposit verification, account queries, and technical assistance.
          </p>
        </div>

        <button
          onClick={() => setShowNewModal(true)}
          className="px-4 py-2.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold font-mono rounded-xl text-xs uppercase tracking-wide flex items-center space-x-2 transition-all self-start sm:self-auto shadow-lg"
        >
          <Plus className="w-4 h-4" />
          <span>New Inquiry</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Side: Ticket List */}
        <div className="md:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-2 text-xs font-mono text-gray-400">
            <span>Your Tickets ({inquiries.length})</span>
            <button onClick={fetchInquiries} className="hover:text-white flex items-center space-x-1">
              <RefreshCw className="w-3 h-3" />
              <span>Sync</span>
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-gray-500 font-mono text-xs">Loading inquiries...</div>
          ) : inquiries.length === 0 ? (
            <div className="bg-[#161A1E] rounded-xl p-8 text-center border border-gray-800 text-gray-400 font-mono text-xs space-y-3">
              <HelpCircle className="w-8 h-8 mx-auto text-gray-600" />
              <p>No inquiries submitted yet.</p>
              <button
                onClick={() => setShowNewModal(true)}
                className="text-[#F0B90B] hover:underline"
              >
                Create your first ticket
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {inquiries.map((inq) => {
                const isSelected = selectedInquiry?.id === inq.id;
                return (
                  <button
                    key={inq.id}
                    onClick={() => setSelectedInquiry(inq)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-[#1E2329] border-[#F0B90B] shadow-lg'
                        : 'bg-[#161A1E] border-gray-800 hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0B0E11] text-[#F0B90B] border border-gray-800">
                        {inq.category}
                      </span>
                      <span
                        className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full ${
                          inq.status === 'resolved'
                            ? 'bg-[#00C076]/10 text-[#00C076]'
                            : inq.status === 'pending'
                            ? 'bg-[#F0B90B]/10 text-[#F0B90B]'
                            : 'bg-white/10 text-white'
                        }`}
                      >
                        {inq.status}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-white truncate mb-1">{inq.subject}</h4>
                    <p className="text-[11px] text-gray-400 line-clamp-1">{inq.message}</p>

                    <div className="flex items-center justify-between text-[10px] text-gray-500 font-mono mt-2 pt-2 border-t border-gray-800">
                      <span>{new Date(inq.createdAt).toLocaleDateString()}</span>
                      <span>{inq.replies.length} replies</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Conversation Thread */}
        <div className="md:col-span-7 bg-[#161A1E] rounded-xl border border-gray-800 shadow-xl p-6 flex flex-col h-[520px]">
          {selectedInquiry ? (
            <div className="flex flex-col h-full space-y-4">
              {/* Thread Header */}
              <div className="border-b border-gray-800 pb-3 flex justify-between items-start">
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#0B0E11] text-[#F0B90B]">
                      {selectedInquiry.category}
                    </span>
                    <span className="text-xs font-mono text-gray-400">Ticket #{selectedInquiry.id.slice(-6)}</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{selectedInquiry.subject}</h3>
                </div>
                <span
                  className={`text-xs font-mono uppercase font-bold px-2.5 py-1 rounded-full ${
                    selectedInquiry.status === 'resolved'
                      ? 'bg-[#00C076]/10 text-[#00C076] border border-[#00C076]/30'
                      : 'bg-[#F0B90B]/10 text-[#F0B90B] border border-[#F0B90B]/30'
                  }`}
                >
                  {selectedInquiry.status}
                </span>
              </div>

              {/* Message List */}
              <div className="flex-1 overflow-y-auto space-y-3.5 pr-2 font-mono text-xs">
                {/* Original User Message */}
                <div className="bg-[#0B0E11] p-4 rounded-xl border border-gray-800 space-y-1.5">
                  <div className="flex justify-between items-center text-[11px] text-gray-400">
                    <span className="font-bold text-[#00C076]">@{selectedInquiry.username} (You)</span>
                    <span>{new Date(selectedInquiry.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-gray-200 leading-relaxed font-sans text-xs">{selectedInquiry.message}</p>
                  {selectedInquiry.attachmentUrl && (
                    <div className="pt-2 text-[11px] text-[#F0B90B] flex items-center space-x-1">
                      <Paperclip className="w-3 h-3" />
                      <a href={selectedInquiry.attachmentUrl} target="_blank" rel="noreferrer" className="hover:underline">
                        View Attachment Link
                      </a>
                    </div>
                  )}
                </div>

                {/* Replies */}
                {selectedInquiry.replies.map((reply) => {
                  const isAdmin = reply.sender === 'admin';
                  return (
                    <div
                      key={reply.id}
                      className={`p-4 rounded-xl border ${
                        isAdmin
                          ? 'bg-[#1E2329] border-[#F0B90B]/30 ml-4'
                          : 'bg-[#0B0E11] border-gray-800 mr-4'
                      } space-y-1.5`}
                    >
                      <div className="flex justify-between items-center text-[11px]">
                        <span className={`font-bold ${isAdmin ? 'text-[#F0B90B]' : 'text-[#00C076]'}`}>
                          {reply.senderName} {isAdmin && '⭐ (Administrator)'}
                        </span>
                        <span className="text-gray-500">{new Date(reply.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-gray-200 leading-relaxed font-sans text-xs">{reply.message}</p>
                    </div>
                  );
                })}
              </div>

              {/* Reply Input */}
              <form onSubmit={handleSendReply} className="flex gap-2 pt-2 border-t border-gray-800">
                <input
                  type="text"
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Type your message reply..."
                  className="flex-1 bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#F0B90B] font-mono"
                />
                <button
                  type="submit"
                  disabled={replying || !replyMessage.trim()}
                  className="px-4 py-2.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl font-mono text-xs flex items-center space-x-1.5 transition-colors disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 font-mono text-xs space-y-2">
              <MessageSquare className="w-10 h-10 text-gray-700" />
              <p>Select an inquiry to view the conversation thread or submit a new inquiry.</p>
            </div>
          )}
        </div>
      </div>

      {/* New Inquiry Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#161A1E] border border-gray-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl font-mono relative">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <MessageSquare className="w-4 h-4 text-[#F0B90B]" />
                <span>Create Support Ticket</span>
              </h3>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-gray-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateInquiry} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Category</label>
                <select
                  value={category}
                  onChange={(e: any) => setCategory(e.target.value)}
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#F0B90B]"
                >
                  <option value="Deposit">Deposit (BEP-20 USDT)</option>
                  <option value="Withdrawal">Withdrawal Query</option>
                  <option value="Mining">3D Mining & Node Yield</option>
                  <option value="Earnings">Earnings Ledger</option>
                  <option value="Referral">Referral Program</option>
                  <option value="Security">Security & Account</option>
                  <option value="General">General Inquiry</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your inquiry"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#F0B90B]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Detailed Message</label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your issue or question in detail..."
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#F0B90B] resize-none font-sans"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Attachment / Tx Link (Optional)</label>
                <input
                  type="text"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="https://bscscan.com/tx/0x... or image URL"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-[#F0B90B]"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl text-xs uppercase tracking-wide"
                >
                  {submitting ? 'Submitting...' : 'Submit Inquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
