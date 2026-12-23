import { useState } from 'react';
import { useOsa } from '../context/OsaContext';

type ServiceFilter = 'all' | 'organizations' | 'ids-clearances' | 'forms';

export function StudentServicesPage() {
  const { navigateTo } = useOsa();
  const [filter, setFilter] = useState<ServiceFilter>('all');

  const showItem = (cat: Exclude<ServiceFilter, 'all'>) => filter === 'all' || filter === cat;

  return (
    <div>
      {/* Page Header Banner */}
      <section className="bg-primary text-on-primary border-b border-primary-container">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-xs text-golden-yellow font-body text-label-md">
            <button type="button" onClick={() => navigateTo('home')} className="hover:underline cursor-pointer">
              Home
            </button>
            <span aria-hidden="true">/</span>
            <span>Student Services</span>
          </div>
          <div className="max-w-3xl flex flex-col gap-gutter-sm">
            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-primary text-balance">
              Student Services Hub
            </h1>
            <p className="font-body text-body-lg text-golden-tint max-w-prose text-pretty">
              Centralized access to scholarship assistance, student welfare and protection, campus dormitory housing, student organizations, IDs, and academic clearances.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Core Pillars: Scholarship, Welfare, Dormitory */}
      <section className="py-section-sm lg:py-section-lg bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              Core Student Support Pillars
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
              Direct gateways to financial aid, confidential student protection, and campus residential services.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {/* 1. Scholarship Assistance */}
            <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="w-12 h-12 rounded bg-surface-variant text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      school
                    </span>
                  </div>
                  <span
                    role="status"
                    className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-golden-tint text-on-secondary-container font-body text-label-md"
                  >
                    Financial Aid
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-headline text-headline-md text-primary">Scholarship Assistance</h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Explore government and institutional scholarships, check eligibility requirements, upload supporting documents, and monitor application statuses online.
                  </p>
                </div>

                <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface">
                  <li className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Online application &amp; renewal tracking</span>
                  </li>
                  <li className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Documentary checklists &amp; deadlines</span>
                  </li>
                  <li className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      person
                    </span>
                    <span>Coordinator: Ella Mae L. Larupay</span>
                  </li>
                </ul>
              </div>

              <footer className="pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigateTo('scholarships')}
                  className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-primary text-on-primary hover:bg-primary-container px-gutter-md rounded font-body text-label-lg transition-colors duration-150 ease-out cursor-pointer"
                >
                  <span>Open Scholarship Portal</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </footer>
            </article>

            {/* 2. Student Welfare & Protection Center */}
            <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="w-12 h-12 rounded bg-surface-variant text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      health_and_safety
                    </span>
                  </div>
                  <span
                    role="status"
                    className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-body text-label-md"
                  >
                    Confidential Support
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-headline text-headline-md text-primary">
                    Student Welfare &amp; Protection
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Access the Student Handbook, Code of Conduct, anti-hazing and anti-bullying policies, grievance procedures, and confidential guidance referrals.
                  </p>
                </div>

                <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface">
                  <li className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Protected reporting &amp; RA 10173 privacy</span>
                  </li>
                  <li className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Guidance counseling &amp; emergency info</span>
                  </li>
                  <li className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      person
                    </span>
                    <span>Facilitator: Chriztine E. Sibag</span>
                  </li>
                </ul>
              </div>

              <footer className="pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigateTo('welfare')}
                  className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-primary text-on-primary hover:bg-primary-container px-gutter-md rounded font-body text-label-lg transition-colors duration-150 ease-out cursor-pointer"
                >
                  <span>Visit Welfare Center</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </footer>
            </article>

            {/* 3. Dormitory & Housing Services */}
            <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="w-12 h-12 rounded bg-surface-variant text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      apartment
                    </span>
                  </div>
                  <span
                    role="status"
                    className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-surface-variant text-primary font-body text-label-md"
                  >
                    Campus Housing
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-headline text-headline-md text-primary">Dormitory &amp; Housing</h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    View campus dormitory facilities, admission requirements, room assignments, move-in/move-out guidelines, and submit online housing applications.
                  </p>
                </div>

                <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface">
                  <li className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Online dormitory slot applications</span>
                  </li>
                  <li className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Room assignments &amp; payment guidelines</span>
                  </li>
                  <li className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                      person
                    </span>
                    <span>Coordinator: Jhon Sthephen L. Larroza</span>
                  </li>
                </ul>
              </div>

              <footer className="pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigateTo('dormitory')}
                  className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-primary text-on-primary hover:bg-primary-container px-gutter-md rounded font-body text-label-lg transition-colors duration-150 ease-out cursor-pointer"
                >
                  <span>Explore Dormitory Services</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </footer>
            </article>
          </div>
        </div>
      </section>

      {/* All Student Services Directory with Category Filter */}
      <section className="py-section-sm lg:py-section-lg bg-surface-container-low border-y border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Additional OSA Services &amp; Transactions
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant">
                Filter by category to locate organizations, student IDs, clearances, and official forms.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-xs" role="tablist" aria-label="Service categories">
              {[
                { key: 'all', label: 'All Services' },
                { key: 'organizations', label: 'Organizations' },
                { key: 'ids-clearances', label: 'IDs & Clearances' },
                { key: 'forms', label: 'Forms & Guides' },
              ].map((btn) => {
                const active = filter === btn.key;
                return (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={() => setFilter(btn.key as ServiceFilter)}
                    className={`px-gutter-md py-gutter-xs rounded-full font-body text-label-md transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            {showItem('organizations') && (
              <button
                type="button"
                onClick={() => navigateTo('organizations')}
                className="group h-full text-left bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md transition-colors duration-150 ease-out cursor-pointer"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="w-11 h-11 rounded bg-surface-variant text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      groups
                    </span>
                  </div>
                  <h3 className="font-body text-title-md text-on-surface group-hover:text-primary">
                    Student Organizations
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Recognized org directory, accreditation renewal, officer rosters, and activity proposal submissions.
                  </p>
                </div>
                <span className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary">
                  <span>View Directory</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </span>
              </button>
            )}

            {showItem('ids-clearances') && (
              <button
                type="button"
                onClick={() => navigateTo('id-clearances', 'id-services')}
                className="group h-full text-left bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md transition-colors duration-150 ease-out cursor-pointer"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="w-11 h-11 rounded bg-surface-variant text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      badge
                    </span>
                  </div>
                  <h3 className="font-body text-title-md text-on-surface group-hover:text-primary">
                    Student ID Services
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    New student ID applications, lost or damaged ID replacements, and release schedules.
                  </p>
                </div>
                <span className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary">
                  <span>Request Student ID</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </span>
              </button>
            )}

            {showItem('ids-clearances') && (
              <button
                type="button"
                onClick={() => navigateTo('id-clearances', 'permits')}
                className="group h-full text-left bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md transition-colors duration-150 ease-out cursor-pointer"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="w-11 h-11 rounded bg-surface-variant text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      verified_user
                    </span>
                  </div>
                  <h3 className="font-body text-title-md text-on-surface group-hover:text-primary">
                    Permits &amp; Clearances
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Off-campus activity permits, research clearances, parental consent, and adviser endorsements.
                  </p>
                </div>
                <span className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary">
                  <span>Apply for Clearance</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </span>
              </button>
            )}

            {showItem('forms') && (
              <button
                type="button"
                onClick={() => navigateTo('downloads')}
                className="group h-full text-left bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md transition-colors duration-150 ease-out cursor-pointer"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="w-11 h-11 rounded bg-surface-variant text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      folder_open
                    </span>
                  </div>
                  <h3 className="font-body text-title-md text-on-surface group-hover:text-primary">
                    Downloads &amp; Forms
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Official PDF and DOCX templates for scholarships, dormitory, accreditation, and Student Handbook.
                  </p>
                </div>
                <span className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary">
                  <span>Browse All Forms</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </span>
              </button>
            )}

            {showItem('forms') && (
              <button
                type="button"
                onClick={() => navigateTo('contact')}
                className="group h-full text-left bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md transition-colors duration-150 ease-out cursor-pointer"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="w-11 h-11 rounded bg-surface-variant text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      medical_services
                    </span>
                  </div>
                  <h3 className="font-body text-title-md text-on-surface group-hover:text-primary">
                    Medical Services
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Campus clinic consultations, fit-to-travel medical clearances, and student health assistance.
                  </p>
                  <p className="font-body text-label-md text-primary">
                    Personnel: Darlen Alcantara, Nurse II
                  </p>
                </div>
                <span className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary">
                  <span>Contact Campus Clinic</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Student Portal & Direct Assistance Callout */}
      <section className="py-section-sm bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin">
          <div className="bg-primary text-on-primary rounded-lg p-gutter-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs max-w-2xl">
              <h2 className="font-headline text-headline-md text-on-primary">
                Track Your Applications &amp; Service Requests
              </h2>
              <p className="font-body text-body-md text-golden-tint">
                Sign in to the Student Portal to monitor scholarship evaluations, dormitory assignments, and clearance reference numbers, or contact OSA at cafosa@wvsu.edu.ph.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
              <button
                type="button"
                onClick={() => navigateTo('student-portal')}
                className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-surface-container-lowest text-primary hover:bg-surface-container-low px-gutter-md rounded font-body text-label-lg transition-colors duration-150 ease-out cursor-pointer"
              >
                <span>Open Student Portal</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('about')}
                className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-secondary-container text-on-secondary-container hover:bg-golden-yellow px-gutter-md rounded font-body text-label-lg transition-colors duration-150 ease-out cursor-pointer"
              >
                <span>Meet the OSA Team</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
