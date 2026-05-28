export function PaperIllustration({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="20" y="15" width="80" height="90" rx="4" stroke="#88C0D0" strokeWidth="2" fill="#2E3440" />
      <line x1="35" y1="40" x2="85" y2="40" stroke="#4C566A" strokeWidth="2" strokeLinecap="round" />
      <line x1="35" y1="55" x2="75" y2="55" stroke="#434C5E" strokeWidth="2" strokeLinecap="round" />
      <line x1="35" y1="65" x2="80" y2="65" stroke="#434C5E" strokeWidth="2" strokeLinecap="round" />
      <line x1="35" y1="75" x2="70" y2="75" stroke="#434C5E" strokeWidth="2" strokeLinecap="round" />
      <circle cx="90" cy="90" r="15" fill="#5E81AC" fillOpacity="0.3" stroke="#5E81AC" strokeWidth="1.5" />
      <path d="M86 90h8M90 86v8" stroke="#5E81AC" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ChatIllustration({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="15" y="25" width="90" height="55" rx="8" stroke="#88C0D0" strokeWidth="2" fill="#2E3440" />
      <line x1="30" y1="45" x2="65" y2="45" stroke="#81A1C1" strokeWidth="2" strokeLinecap="round" />
      <line x1="30" y1="58" x2="55" y2="58" stroke="#4C566A" strokeWidth="2" strokeLinecap="round" />
      <line x1="30" y1="68" x2="80" y2="68" stroke="#4C566A" strokeWidth="2" strokeLinecap="round" />
      <path d="M60 80l-10-8H25" stroke="#88C0D0" strokeWidth="2" fill="none" />
      <circle cx="85" cy="50" r="20" fill="#A3BE8C" fillOpacity="0.15" stroke="#A3BE8C" strokeWidth="1.5" />
      <path d="M81 50h8M85 46v8" stroke="#A3BE8C" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function CompareIllustration({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="20" width="45" height="75" rx="4" stroke="#5E81AC" strokeWidth="2" fill="#2E3440" />
      <rect x="67" y="20" width="45" height="75" rx="4" stroke="#88C0D0" strokeWidth="2" fill="#2E3440" />
      <line x1="18" y1="40" x2="43" y2="40" stroke="#4C566A" strokeWidth="2" strokeLinecap="round" />
      <line x1="18" y1="50" x2="38" y2="50" stroke="#434C5E" strokeWidth="2" strokeLinecap="round" />
      <line x1="18" y1="60" x2="40" y2="60" stroke="#434C5E" strokeWidth="2" strokeLinecap="round" />
      <line x1="77" y1="40" x2="102" y2="40" stroke="#4C566A" strokeWidth="2" strokeLinecap="round" />
      <line x1="77" y1="50" x2="95" y2="50" stroke="#434C5E" strokeWidth="2" strokeLinecap="round" />
      <line x1="77" y1="60" x2="100" y2="60" stroke="#434C5E" strokeWidth="2" strokeLinecap="round" />
      <path d="M53 55h14" stroke="#B48EAD" strokeWidth="2" strokeLinecap="round" />
      <path d="M60 48v14" stroke="#B48EAD" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function UploadIllustration({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="25" y="15" width="70" height="85" rx="6" stroke="#88C0D0" strokeWidth="2" fill="#2E3440" strokeDasharray="4 3" />
      <path d="M60 35v30M48 47l12-12 12 12" stroke="#88C0D0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="35" y1="85" x2="85" y2="85" stroke="#4C566A" strokeWidth="2" strokeLinecap="round" />
      <circle cx="90" cy="35" r="18" fill="#A3BE8C" fillOpacity="0.15" stroke="#A3BE8C" strokeWidth="1.5" />
      <path d="M86 35h8M90 31v8" stroke="#A3BE8C" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
