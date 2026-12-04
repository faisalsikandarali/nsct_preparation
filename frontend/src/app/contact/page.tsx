'use client';

import React, { useEffect, useState } from 'react';
import { Send, CheckCircle2, Mail } from 'lucide-react';
import { sendContactMessage } from '@/lib/api-client';
import { useAuth } from '@/components/providers/AuthProvider';

export default function ContactPage() {
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Question Feedback');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setSubmitting(true);

    try {
      const res = await sendContactMessage({ name, email, subject, message });
      setStatusMessage(res.message);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5 space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FFEDD5] border border-orange-200 px-3.5 py-1 text-xs font-bold text-[#9A3412]">
            <Mail className="h-3.5 w-3.5 text-[#EA580C]" />
            Support &amp; Errata
          </span>
          <h1 className="h2-spec text-[#1C1917]">Get in touch</h1>
          <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
            Spotted an ambiguous MCQ, want to suggest a topic explanation, or need help with your nsctpreparation account? Send us a note.
          </p>
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4 text-xs text-stone-600 space-y-1 shadow-sm">
            <p className="font-bold text-[#1C1917]">Direct Email</p>
            <p>support@nsctpreparation.com</p>
          </div>
        </div>

        <div className="md:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-sm space-y-5"
          >
            <div className="space-y-1.5">
              <label htmlFor="contact-name" className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                Full Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ayesha Khan"
                className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-3 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-email" className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ayesha@example.com"
                className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-3 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-subject" className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                Topic
              </label>
              <select
                id="contact-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-3 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              >
                <option value="Question Feedback">Question Feedback / Correction</option>
                <option value="Password Reset / Change">Password Reset / Change</option>
                <option value="Account Support">Account Support</option>
                <option value="Syllabus Inquiry">Syllabus Inquiry</option>
                <option value="General Inquiry">General Inquiry</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-message" className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share the question ID or details..."
                className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-3 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-[#DC2626]">
                {error}
              </p>
            )}

            {statusMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-[#CCFBF1] px-4 py-3 text-xs font-bold text-[#115E59]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
                <span>{statusMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3.5 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Sending...' : 'Send Message'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
