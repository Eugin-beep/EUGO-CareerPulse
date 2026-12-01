type CompanyLogoProps = {
  company: string;
  size?: 'sm' | 'md';
};

const COMPANY_STYLES: Record<string, { code: string; bg: string; fg: string }> = {
  TCS: { code: 'TCS', bg: '#1f2a1d', fg: '#ffffff' },
  Infosys: { code: 'INF', bg: '#2f533c', fg: '#ffffff' },
  Wipro: { code: 'WIP', bg: '#3d5638', fg: '#ffffff' },
  Zoho: { code: 'ZOH', bg: '#336443', fg: '#ffffff' },
  Freshworks: { code: 'FRW', bg: '#2a4b35', fg: '#ffffff' },
  Accenture: { code: 'ACN', bg: '#253324', fg: '#ffffff' },
  Cognizant: { code: 'CTS', bg: '#34523d', fg: '#ffffff' },
  Capgemini: { code: 'CAP', bg: '#2d3a2a', fg: '#ffffff' },
  HCLTech: { code: 'HCL', bg: '#1f2a1d', fg: '#e5efe3' },
  Amazon: { code: 'AMZ', bg: '#283625', fg: '#ffffff' },
  Microsoft: { code: 'MSF', bg: '#33523b', fg: '#ffffff' },
  Google: { code: 'GOG', bg: '#385c42', fg: '#ffffff' },
  Deloitte: { code: 'DEL', bg: '#1f2a1d', fg: '#a9c7ad' },
  'NIC India': { code: 'NIC', bg: '#1e3a2f', fg: '#e5efe3' },
  'C-DAC': { code: 'CDC', bg: '#2c493a', fg: '#ffffff' },
  'Apollo Hospitals': { code: 'APL', bg: '#244b3c', fg: '#ffffff' },
  'State Bank of India': { code: 'SBI', bg: '#1f362d', fg: '#ffffff' },
  'Larsen & Toubro': { code: 'LNT', bg: '#2c3d29', fg: '#ffffff' },
  'ITC Limited': { code: 'ITC', bg: '#33523b', fg: '#ffffff' },
  "Dr. Reddy's": { code: 'DRL', bg: '#2a483a', fg: '#ffffff' },
  'Kendriya Vidyalaya': { code: 'KVS', bg: '#3d5638', fg: '#ffffff' },
  'Taj Hotels': { code: 'TAJ', bg: '#1f2a1d', fg: '#d8ead5' },
  'HDFC Bank': { code: 'HDF', bg: '#253c2f', fg: '#ffffff' },
  Delhivery: { code: 'DLV', bg: '#2d3a2a', fg: '#ffffff' },
};

export default function CompanyLogo({ company, size = 'md' }: CompanyLogoProps) {
  const style = COMPANY_STYLES[company] ?? {
    code: company
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'JOB',
    bg: '#2d3a2a',
    fg: '#ffffff',
  };

  const dims = size === 'sm' ? 'w-9 h-9 text-[11px]' : 'w-11 h-11 text-xs';

  return (
    <div
      className={`${dims} shrink-0 rounded-xl flex items-center justify-center font-semibold tracking-tight select-none border border-[#1f2a1d]/10 dark:border-white/15`}
      style={{ backgroundColor: style.bg, color: style.fg }}
      aria-hidden="true"
    >
      {style.code}
    </div>
  );
}
