import React, { useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useOsa } from '../context/OsaContext';
import { ASSETS } from '../data/initialData';

export function ContactPage() {
  const { navigateTo, personnel, submitPortalRequest } = useOsa();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [category, setCategory] = useState('General OSA Inquiry');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const refCode = `INQ-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    submitPortalRequest(category, `${subject} (${name})`);
    setFeedbackMsg(
      `Reference ${refCode} logged for ${name.trim()} (${category}). Our coordinator will reply via cafosa@wvsu.edu.ph.`,
    );
    setName('');
    setEmail('');
    setStudentId('');
    setCategory('General OSA Inquiry');
    setSubject('');
    setMessage('');
    setConsent(false);
  };

  return (
    <div>
      {/* Page Header Banner */}
      <section className="bg-primary text-on-primary border-b border-primary-container">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-xs text-golden-yellow font-body text-label-md">
            <button type="button" onClick={() => navigateTo('home')} className="hover:underline cursor-pointer">
              Home
            </button>
            <span aria-hidden="true">/</span>
            <span>Contact Us</span>
          </div>
          <div className="max-w-3xl flex flex-col gap-gutter-sm">
            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-primary text-balance">
              Contact the Office of Student Affairs
            </h1>
            <p className="font-body text-body-lg text-golden-tint max-w-prose text-pretty">
              Reach out for student services inquiries, scholarship assistance, dormitory concerns, or official campus appointments in Lambunao, Iloilo.
            </p>
          </div>
        </div>
      </section>

      {/* Main Contact Grid */}
      <section className="py-section-sm lg:py-section-lg bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
          {/* Left Column: Office Details, Personnel Directory & Campus Location */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            {/* Office Contact Details */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-secondary uppercase tracking-wider">
                  Official Desk
                </span>
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
                  Office Information
                </h2>
              </div>

              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-start gap-gutter-sm">
                  <div className="w-10 h-10 rounded bg-surface-variant text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      location_on
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg text-on-surface">Campus Address</span>
                    <span className="font-body text-body-md text-on-surface-variant">
                      WVSU College of Agriculture and Forestry, Barangay Jayobo, Lambunao, Iloilo
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-gutter-sm">
                  <div className="w-10 h-10 rounded bg-surface-variant text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      schedule
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg text-on-surface">Office Hours</span>
                    <span className="font-body text-body-md text-on-surface-variant">
                      Monday – Friday, 8:00 AM – 5:00 PM (Excluding national &amp; institutional holidays)
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-gutter-sm">
                  <div className="w-10 h-10 rounded bg-surface-variant text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      mail
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg text-on-surface">Official Email</span>
                    <a href="mailto:cafosa@wvsu.edu.ph" className="font-mono text-mono-sm text-primary hover:underline">
                      cafosa@wvsu.edu.ph
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Key Personnel Directory */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-title-lg text-primary">OSA Personnel Directory</h2>
                <button
                  type="button"
                  onClick={() => navigateTo('about')}
                  className="font-body text-label-md text-primary hover:underline cursor-pointer"
                >
                  Full Profile
                </button>
              </div>
              <ul className="divide-y divide-outline-variant">
                {personnel.map((person) => (
                  <li key={person.id} className="py-gutter-sm flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg text-on-surface">{person.name}</span>
                    <span className="font-body text-body-md text-on-surface-variant">{person.roleTitle}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Campus Location Visual */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden shadow-sm flex flex-col">
              <SafeImage
                src={ASSETS.galleryCampusQuad}
                alt="WVSU College of Agriculture and Forestry Campus Grounds in Barangay Jayobo, Lambunao, Iloilo"
                className="w-full h-48 object-cover"
              />
              <div className="p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-primary">Barangay Jayobo, Lambunao, Iloilo</span>
                <span className="font-body text-body-md text-on-surface-variant">
                  Located along the Lambunao–Jayobo provincial road. Walk-in student consultations are accommodated during regular office hours.
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Online Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="border-b border-outline-variant pb-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-secondary uppercase tracking-wider">
                  Direct Inquiry
                </span>
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
                  Send a Message to OSA
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Submit your question or appointment request below. Our coordinators respond to official inquiries via cafosa@wvsu.edu.ph.
                </p>
              </div>

              {feedbackMsg && (
                <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                    mark_email_read
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg">Inquiry Received</span>
                    <span className="font-body text-body-md">{feedbackMsg}</span>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="inq-name" className="font-body text-label-lg text-on-surface">
                      Full Name
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Juan Dela Cruz"
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="inq-email" className="font-body text-label-lg text-on-surface">
                      Email Address
                    </label>
                    <input
                      id="inq-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g., juan.delacruz@wvsu.edu.ph"
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="inq-student-id" className="font-body text-label-lg text-on-surface">
                      Student ID (Optional)
                    </label>
                    <input
                      id="inq-student-id"
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="e.g., 2026-CAF-0142"
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-mono text-mono-sm px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <label htmlFor="inq-category" className="font-body text-label-lg text-on-surface">
                      Inquiry Topic
                    </label>
                    <select
                      id="inq-category"
                      required
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full max-w-full min-w-0 rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="General OSA Inquiry">General OSA Inquiry</option>
                      <option value="Scholarships & Grants">Scholarships &amp; Grants</option>
                      <option value="Student Welfare & Guidance">Student Welfare &amp; Guidance</option>
                      <option value="Dormitory & Housing">Dormitory &amp; Housing</option>
                      <option value="Student ID & Clearances">Student ID &amp; Clearances</option>
                      <option value="Student Organizations">Student Organizations</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="inq-subject" className="font-body text-label-lg text-on-surface">
                    Subject
                  </label>
                  <input
                    id="inq-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your inquiry or appointment request"
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="inq-message" className="font-body text-label-lg text-on-surface">
                    Message
                  </label>
                  <textarea
                    id="inq-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Provide complete details so our coordinator can assist you promptly..."
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <label className="flex items-center gap-gutter-sm cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="rounded border-outline-variant text-primary focus:ring-primary shrink-0"
                  />
                  <span className="font-body text-body-md text-on-surface-variant">
                    I consent to WVSU-CAF OSA processing this inquiry under the Philippine Data Privacy Act of 2012 (RA 10173).
                  </span>
                </label>

                <div className="pt-gutter-xs">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary px-gutter-lg py-gutter-sm rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      send
                    </span>
                    <span>Send Inquiry</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
