import type { CareerResource, CompanyInfo, FaqItem, QuickFilterType } from '../types/job';

export const ALL_INDUSTRY_CATEGORIES: string[] = [
  'Information Technology & Software',
  'Engineering & Manufacturing',
  'Banking & Finance',
  'Accounting & Commerce',
  'Government & Public Sector',
  'Healthcare & Medical',
  'Pharmaceutical',
  'Education & Teaching',
  'Business & Management',
  'Human Resources',
  'Marketing & Digital Marketing',
  'Sales & Customer Support',
  'Administration & Office Jobs',
  'Data Entry & Back Office',
  'Logistics & Supply Chain',
  'Hospitality & Hotel Management',
  'Retail & E-commerce',
  'Media & Journalism',
  'Design & Creative',
  'Legal & Law',
  'Research & Science',
  'Agriculture & Food Processing',
  'Construction & Civil Engineering',
  'Automotive',
  'Aviation',
  'Security & Defence',
  'Work From Home',
  'Other Jobs',
];

export const JOB_CATEGORIES: string[] = ALL_INDUSTRY_CATEGORIES;

const LEGACY_CATEGORY_MAP: Record<string, string> = {
  'Software Developer': 'Information Technology & Software',
  'Full Stack Developer': 'Information Technology & Software',
  'Frontend Developer': 'Information Technology & Software',
  'Backend Developer': 'Information Technology & Software',
  'Python Developer': 'Information Technology & Software',
  'Java Developer': 'Information Technology & Software',
  'Web Developer': 'Information Technology & Software',
  'Data Analyst': 'Information Technology & Software',
  'UI/UX Designer': 'Design & Creative',
  'Software Tester': 'Information Technology & Software',
  'DevOps Engineer': 'Information Technology & Software',
  'Internships': 'Information Technology & Software',
  'Graduate Trainee': 'Information Technology & Software',
};

export function normalizeIndustryCategory(rawCategory: string): string {
  const trimmed = rawCategory.trim();
  if (!trimmed) return 'Other Jobs';
  if (ALL_INDUSTRY_CATEGORIES.includes(trimmed)) return trimmed;
  return LEGACY_CATEGORY_MAP[trimmed] ?? trimmed;
}

export const EXAMPLE_SEARCH_ROLES: string[] = [
  'Accountant',
  'Nurse',
  'Teacher',
  'Mechanical Engineer',
  'Bank Clerk',
  'Software Developer',
  'HR Executive',
  'Data Entry Operator',
  'Marketing Executive',
  'Government Jobs',
];

export const QUALIFICATION_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'All Qualifications' },
  { value: 'Any Graduate', label: 'Any Graduate' },
  { value: 'B.Com', label: 'B.Com / M.Com / CA' },
  { value: 'MBA', label: 'BBA / MBA' },
  { value: 'B.Tech', label: 'B.Tech / B.E. / Diploma' },
  { value: 'MCA', label: 'MCA / BCA / B.Sc IT' },
  { value: 'Nursing', label: 'B.Sc Nursing / GNM / Medical' },
  { value: 'B.Pharm', label: 'B.Pharm / M.Pharm' },
  { value: 'B.Ed', label: 'B.Ed / Teaching' },
  { value: 'LLB', label: 'LLB / LLM (Law)' },
  { value: 'B.Sc', label: 'B.Sc / M.Sc' },
  { value: '12th', label: '12th Pass / HSC' },
];

export const INDIAN_STATES: string[] = [
  'Tamil Nadu',
  'Karnataka',
  'Kerala',
  'Telangana',
  'Andhra Pradesh',
  'Maharashtra',
  'Delhi',
  'West Bengal',
  'Gujarat',
  'Other Indian States',
];

export const POPULAR_CITIES: string[] = [
  'Chennai',
  'Madurai',
  'Coimbatore',
  'Bengaluru',
  'Hyderabad',
  'Kochi',
  'Mumbai',
  'Pune',
  'Delhi',
  'Kolkata',
  'Remote',
];

export const QUICK_FILTERS: QuickFilterType[] = [
  'All',
  'Fresher',
  'Experienced',
  'Internship',
  'Full-Time',
  'Remote',
  'Walk-in',
  'Recently Posted',
];

export const TOP_COMPANIES: CompanyInfo[] = [
  { name: 'Apollo Hospitals', shortCode: 'APL', hqIndia: 'Chennai, Hyderabad & Pan-India', focus: 'Healthcare, Nursing & Clinical Ops', careersUrl: 'https://www.apollohospitals.com/careers' },
  { name: 'State Bank of India', shortCode: 'SBI', hqIndia: 'Mumbai & Pan-India', focus: 'Banking, Clerks & Probationary Officers', careersUrl: 'https://sbi.co.in/web/careers' },
  { name: 'Larsen & Toubro', shortCode: 'LNT', hqIndia: 'Mumbai, Chennai & Pune', focus: 'Mechanical, Civil & Core Engineering', careersUrl: 'https://www.larsentoubro.com/corporate/careers/' },
  { name: 'Zoho', shortCode: 'ZOH', hqIndia: 'Chennai & Tenkasi', focus: 'Software, Support & SaaS Marketing', careersUrl: 'https://www.zoho.com/careers/' },
  { name: 'TCS', shortCode: 'TCS', hqIndia: 'Mumbai & Pan-India', focus: 'IT Services, Finance & BPO Operations', careersUrl: 'https://www.tcs.com/careers' },
  { name: 'ITC Limited', shortCode: 'ITC', hqIndia: 'Kolkata, Bengaluru & Pan-India', focus: 'Accounting, FMCG Supply Chain & Agri', careersUrl: 'https://www.itcportal.com/careers/' },
  { name: "Dr. Reddy's", shortCode: 'DRL', hqIndia: 'Hyderabad & Vizag', focus: 'Pharmaceutical QC, R&D & Regulatory', careersUrl: 'https://careers.drreddys.com/' },
  { name: 'Kendriya Vidyalaya', shortCode: 'KVS', hqIndia: 'Delhi & Pan-India', focus: 'PRT, TGT & PGT Teaching Recruitment', careersUrl: 'https://kvsangathan.nic.in/en/employment-notice' },
  { name: 'Taj Hotels', shortCode: 'TAJ', hqIndia: 'Mumbai, Kochi & Goa', focus: 'Hospitality, Front Office & Culinary', careersUrl: 'https://www.ihcltata.com/careers/' },
  { name: 'HDFC Bank', shortCode: 'HDF', hqIndia: 'Mumbai, Delhi & Pan-India', focus: 'Retail Banking, Finance & Relationship', careersUrl: 'https://www.hdfcbank.com/personal/about-us/careers' },
  { name: 'Delhivery', shortCode: 'DLV', hqIndia: 'Gurugram, Bengaluru & Mumbai', focus: 'Logistics, Fleet & Supply Chain Ops', careersUrl: 'https://www.delhivery.com/careers/' },
  { name: 'NIC India', shortCode: 'NIC', hqIndia: 'Delhi & State Centres', focus: 'Government IT & Scientific Cadre', careersUrl: 'https://www.nic.in/recruitment/' },
];

export const CAREER_RESOURCES: CareerResource[] = [
  {
    id: 'multi-industry-resume',
    category: 'Career Resources',
    title: '01. Industry-Ready Resume Guide (All Career Fields)',
    summary: 'Tailor your resume cleanly for corporate, banking, healthcare, engineering, teaching, or government applications so recruiters and ATS screeners spot your qualifications immediately.',
    estimatedRead: '4 min guide',
    checklist: [
      'Highlight relevant certifications or registrations up front (e.g., Tally/GST, Nursing Council registration, B.Ed, GATE, or technical stack).',
      'Quantify real outcomes from internships, ward rotations, plant training, audits, or classroom teaching.',
      'Keep layout single-column, 1–2 pages, with clear education, experience, and contact details.',
    ],
  },
  {
    id: 'govt-banking-exam-prep',
    category: 'Career Resources',
    title: '02. Government, Banking & Public Sector Application Kit',
    summary: 'Essential documents, eligibility checks, and official portal verification steps before applying to public sector banks, teaching boards, PSU engineering, and government drives.',
    estimatedRead: '5 min guide',
    checklist: [
      'Verify cut-off dates, age relaxation, and degree equivalence directly on the official recruitment notification PDF.',
      'Keep scanned passport photo, signature, degree certificates, and ID proof ready in required KB sizes.',
      'Only submit applications through official .gov.in, .nic.in, or verified employer career portals.',
    ],
  },
  {
    id: 'core-domain-interviews',
    category: 'Interview Preparation',
    title: '03. Domain & Functional Interview Preparation',
    summary: 'Prepare effectively for domain assessments across accounting, mechanical/civil engineering, HR, marketing, healthcare, and software engineering roles.',
    estimatedRead: '6 min guide',
    checklist: [
      'Review core subject fundamentals (e.g., accounting standards, clinical protocols, thermodynamics, HR compliance, or DSA/SQL).',
      'Prepare 2–3 structured STAR-method examples showing teamwork, accuracy under deadlines, and problem solving.',
      'Research the organization’s recent services, products, or public initiatives before attending.',
    ],
  },
  {
    id: 'remote-parttime-readiness',
    category: 'Interview Preparation',
    title: '04. Work From Home, Internship & Walk-in Readiness',
    summary: 'Best practices for remote assessments, back-office/data accuracy tests, customer communication rounds, and walk-in interviews.',
    estimatedRead: '5 min guide',
    checklist: [
      'Test webcam, microphone, stable internet, and typing/spreadsheet speed ahead of online screenings.',
      'Prepare a concise 60-second introduction covering your qualification, core strengths, and availability.',
      'Never pay registration or security deposits for any job or internship offer.',
    ],
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-free',
    question: 'Does EUGO CareerPulse cover fields outside IT and software?',
    answer: 'Yes. EUGO CareerPulse supports 28 career categories including Engineering & Manufacturing, Banking & Finance, Accounting, Government & Public Sector, Healthcare, Pharmaceutical, Education, HR, Marketing, Sales, Data Entry, Logistics, Hospitality, Legal, Aviation, and IT.',
  },
  {
    id: 'faq-apply',
    question: 'Where do the job application links take me?',
    answer: 'Listings link directly to official employer career portals, government recruitment portals, or verified public job feeds. When a salary, deadline, or external link is unavailable from the source, the platform explicitly displays "Not specified" instead of guessing.',
  },
  {
    id: 'faq-freshness',
    question: 'How are job listings sourced and updated?',
    answer: 'EUGO CareerPulse combines live Firestore listings managed by verified administrators, an optional public remote job feed (Remotive Public API) synced on load/refresh, and clearly labeled Sample / Demo listings. Demo records are always badged so they are never mistaken for live vacancies.',
  },
  {
    id: 'faq-vacancies',
    question: 'How does Smart Profile Matching work across different industries?',
    answer: 'Save your degree or qualification, graduation year, percentage, skills, preferred locations, and preferred industries in Profile & Matching. The matcher evaluates skill overlap, qualification fit, location, and industry alignment across every role.',
  },
  {
    id: 'faq-walkins',
    question: 'Can I filter by internships, part-time, work from home, or fresher jobs?',
    answer: 'Yes. Use the quick filter bar and detailed filters to combine job type (Full-Time, Internship, Part-Time, Apprenticeship, Government), work mode (On-Site, Hybrid, Work From Home), experience level (Fresher or Experienced), industry categories, qualification, location, and salary.',
  },
];
