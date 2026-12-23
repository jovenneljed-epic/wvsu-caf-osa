import React, { useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useOsa } from '../context/OsaContext';
import { ASSETS } from '../data/initialData';

type DormTab = 'apply' | 'admin';

export function DormitoryPage() {
  const { navigateTo, currentUser, dormitoryRooms, dormitoryApplications, submitDormitoryApplication } = useOsa();
  const [activeTab, setActiveTab] = useState<DormTab>('apply');

  const [studentId, setStudentId] = useState(currentUser?.studentId || '');
  const [applicantName, setApplicantName] = useState(currentUser?.fullName || '');
  const [municipality, setMunicipality] = useState('');
  const [preferredHall, setPreferredHall] = useState('Hall A — Female Dormitory');
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [dormConfirm, setDormConfirm] = useState<string | null>(null);

  const totalCapacity = 120;
  const occupiedBeds = 110;
  const availableSlots = totalCapacity - occupiedBeds;
  const pendingMoveIns = 6 + dormitoryApplications.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const refNo = await submitDormitoryApplication({
      studentId: studentId.trim(),
      applicantName: applicantName.trim(),
      municipality: municipality.trim(),
      preferredHall,
    });
    setDormConfirm(
      `Dormitory application received for ${applicantName.trim() || 'Applicant'}. Reference Number: ${refNo}.`,
    );
    setStudentId('');
    setApplicantName('');
    setMunicipality('');
    setPrivacyAgreed(false);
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
            <button type="button" onClick={() => navigateTo('services')} className="hover:underline cursor-pointer">
              Student Services
            </button>
            <span aria-hidden="true">/</span>
            <span>Dormitory</span>
          </div>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg">
            <div className="max-w-3xl flex flex-col gap-gutter-sm">
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-primary text-balance">
                Dormitory Management System
              </h1>
              <p className="font-body text-body-lg text-golden-tint max-w-prose text-pretty">
                Campus residential guidelines, admission requirements, online housing applications, room assignments, and occupancy monitoring for WVSU-CAF students.
              </p>
            </div>

            <div className="bg-primary-container border border-outline-variant rounded-md p-gutter-md flex items-center gap-gutter-md shrink-0">
              <div className="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  supervisor_account
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-golden-yellow">Dormitory Personnel In-Charge</span>
                <span className="font-body text-body-md text-on-primary">Carlo Laru-an — Dorm Matron</span>
                <span className="font-body text-body-md text-golden-tint">
                  Jhon Sthephen L. Larroza — Student Services Coordinator
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Tabs */}
      <section className="bg-surface-container-low border-b border-outline-variant">
        <div
          className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-md flex flex-wrap items-center gap-gutter-sm"
          role="tablist"
          aria-label="Dormitory views"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'apply'}
            onClick={() => setActiveTab('apply')}
            className={`inline-flex items-center gap-gutter-xs h-10 px-gutter-md rounded font-body text-label-lg cursor-pointer ${
              activeTab === 'apply'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              apartment
            </span>
            <span>Housing Info &amp; Apply Online</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'admin'}
            onClick={() => setActiveTab('admin')}
            className={`inline-flex items-center gap-gutter-xs h-10 px-gutter-md rounded font-body text-label-lg cursor-pointer ${
              activeTab === 'admin'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              meeting_room
            </span>
            <span>Occupancy &amp; Room Assignments</span>
          </button>
        </div>
      </section>

      {/* TAB 1: Housing Info & Online Application */}
      {activeTab === 'apply' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
            {/* Dormitory Overview Card */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
              <SafeImage
                src={ASSETS.galleryDormitoryHall}
                alt="WVSU-CAF Campus Student Dormitory Building"
                className="lg:col-span-5 w-full h-64 lg:h-full object-cover"
              />
              <div className="lg:col-span-7 p-gutter-xl flex flex-col justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-sm">
                  <span className="inline-flex items-center self-start px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-body text-label-md">
                    {availableSlots} Beds Available • AY 2026–2027
                  </span>
                  <h2 className="font-headline text-headline-md text-primary">
                    WVSU-CAF Campus Residence Halls
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Safe, accessible on-campus housing located in Barangay Jayobo, Lambunao, Iloilo. Priority is given to bonafide WVSU-CAF students from distant municipalities.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-xs">
                    <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
                      <h3 className="font-body text-title-md text-primary mb-gutter-xs">Admission Requirements</h3>
                      <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface-variant">
                        <li>• Accomplished Dormitory Application Form</li>
                        <li>• Certificate of Registration (COR)</li>
                        <li>• Medical Certificate &amp; Parent Consent</li>
                      </ul>
                    </div>
                    <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
                      <h3 className="font-body text-title-md text-primary mb-gutter-xs">Payment &amp; Clearances</h3>
                      <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface-variant">
                        <li>• Official University Cashier Receipt</li>
                        <li>• Signed House Rules Undertaking</li>
                        <li>• Move-in / Move-out Room Inspection</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Online Dormitory Application Form */}
            <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  Online Dormitory Application
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Submit your housing request for Second Semester AY 2026–2027.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Student ID Number</span>
                  <input
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g., 2024-0142-CAF"
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Full Name</span>
                  <input
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Last Name, First Name, Middle Initial"
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Home Municipality / Province</span>
                  <input
                    type="text"
                    required
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    placeholder="e.g., Calinog, Iloilo"
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Preferred Dormitory Hall</span>
                  <select
                    value={preferredHall}
                    onChange={(e) => setPreferredHall(e.target.value)}
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="Hall A — Female Dormitory">Hall A — Female Dormitory</option>
                    <option value="Hall B — Male Dormitory">Hall B — Male Dormitory</option>
                  </select>
                </label>

                <div className="md:col-span-2 flex items-center gap-gutter-sm">
                  <input
                    id="dorm-privacy"
                    type="checkbox"
                    required
                    checked={privacyAgreed}
                    onChange={(e) => setPrivacyAgreed(e.target.checked)}
                    className="rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <label htmlFor="dorm-privacy" className="font-body text-body-md text-on-surface-variant">
                    I agree to the dormitory house rules and RA 10173 Data Privacy Act processing of my housing records.
                  </label>
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-primary text-on-primary hover:bg-primary-container px-gutter-lg rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      send
                    </span>
                    <span>Submit Dormitory Application</span>
                  </button>
                </div>
              </form>

              {dormConfirm && (
                <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md font-body text-body-md">
                  {dormConfirm}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: Occupancy & Room Assignments (Admin Monitor) */}
      {activeTab === 'admin' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Room Assignments &amp; Occupancy Monitor
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Administrative tracking of bed capacity, room assignments, and move-in/move-out clearances.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-on-surface-variant">Total Capacity</span>
                <span className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary tabular-nums">
                  {totalCapacity}
                </span>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-on-surface-variant">Occupied Beds</span>
                <span className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary tabular-nums">
                  {occupiedBeds}
                </span>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-on-surface-variant">Available Slots</span>
                <span className="font-headline text-headline-lg-mobile lg:text-headline-lg text-success tabular-nums">
                  {availableSlots}
                </span>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-on-surface-variant">Pending Move-Ins</span>
                <span className="font-headline text-headline-lg-mobile lg:text-headline-lg text-secondary tabular-nums">
                  {pendingMoveIns}
                </span>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Room</th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Hall</th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Occupancy
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Move-In Date
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {dormitoryRooms.map((room) => {
                    const openSlots = room.capacity - room.occupied;
                    return (
                      <tr key={room.id}>
                        <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-primary tabular-nums">
                          {room.room}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface">
                          {room.hall}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          {room.occupied} / {room.capacity} Beds
                        </td>
                        <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          {room.moveInDate}
                        </td>
                        <td className="px-gutter-md py-gutter-md">
                          {openSlots > 0 ? (
                            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-body text-label-md">
                              {openSlots} Slot Open
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-surface-variant text-primary font-body text-label-md">
                              Full
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {dormitoryApplications.length > 0 && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
                <div className="px-gutter-md py-gutter-sm bg-surface-container-low border-b border-outline-variant font-body text-label-lg text-primary">
                  Recent Online Housing Applications
                </div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant">
                      <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Ref No.</th>
                      <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Applicant</th>
                      <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Municipality</th>
                      <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Preferred Hall</th>
                      <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {dormitoryApplications.map((app) => (
                      <tr key={app.id}>
                        <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-primary">{app.refNo}</td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface">
                          {app.applicantName} ({app.studentId})
                        </td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-variant">
                          {app.municipality}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-variant">
                          {app.preferredHall}
                        </td>
                        <td className="px-gutter-md py-gutter-md">
                          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-body text-label-md">
                            {app.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
