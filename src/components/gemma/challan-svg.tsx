"use client";

interface ChallanSvgProps {
  scanning?: boolean;
  className?: string;
}

export function ChallanSvg({ scanning = false, className = "" }: ChallanSvgProps) {
  return (
    <div className={`relative ${className}`}>
      <div className="relative -rotate-[1.1deg] overflow-hidden rounded-2xl border border-black/15 bg-[#f4f0e1] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]">
        <svg viewBox="0 0 900 1200" className="block h-auto w-full">
          <defs>
            <filter id="grain" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.30  0 0 0 0 0.20  0 0 0 0.08 0" />
            </filter>
            <linearGradient id="fold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(0,0,0,0.06)" />
              <stop offset="50%" stopColor="rgba(0,0,0,0)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.05)" />
            </linearGradient>
          </defs>
          <rect width="900" height="1200" fill="#f4f0e1" />
          <rect width="900" height="1200" filter="url(#grain)" opacity="0.9" />
          <rect width="900" height="1200" fill="url(#fold)" />

          {/* Header */}
          <text x="60" y="105" fontSize="36" fontFamily="Georgia, serif" fontWeight="700" fill="#0f172a" letterSpacing="2">
            DELIVERY CHALLAN
          </text>
          <text x="60" y="140" fontSize="13" fontFamily="Georgia, serif" fill="#6b7280" letterSpacing="3">
            JOB-WORK · SECTION 143
          </text>
          <line x1="60" y1="160" x2="840" y2="160" stroke="#0f172a" strokeWidth="2" />

          {/* Meta */}
          <g fontFamily="Georgia, serif" fontSize="20" fill="#1f2937">
            <text x="60" y="205">No.</text>
            <text x="140" y="205" fontFamily="'Courier New', monospace" fontWeight="700" fontSize="22" fill="#0f172a">
              CH-IN-2026-0842
            </text>
            <text x="500" y="205">Date</text>
            <text x="580" y="205" fontFamily="'Courier New', monospace" fontWeight="700" fontSize="22" fill="#0f172a">
              18/12/2026
            </text>

            <text x="60" y="245">Vehicle</text>
            <text x="180" y="245" fontFamily="'Courier New', monospace">MH-12-AB-1234</text>
            <text x="500" y="245">E-Way</text>
            <text x="580" y="245" fontFamily="'Courier New', monospace">EWB-3419-8821</text>

            <text x="60" y="290">Direction</text>
            <text x="180" y="290" fontFamily="'Courier New', monospace" fontWeight="700" fill="#b91c1c">
              INWARD
            </text>
          </g>

          <line x1="60" y1="320" x2="840" y2="320" stroke="#374151" strokeWidth="1" />

          {/* Party */}
          <g fontFamily="Georgia, serif" fontSize="20" fill="#1f2937">
            <text x="60" y="365">Party</text>
            <text x="180" y="365" fontWeight="700" fill="#0f172a">Shree Krishna Dyeing</text>
            <text x="60" y="405">GSTIN</text>
            <text x="180" y="405" fontFamily="'Courier New', monospace" fontWeight="700" fill="#0f172a">
              27AABCS1234H1Z5
            </text>
            <text x="500" y="405">State</text>
            <text x="580" y="405" fontFamily="'Courier New', monospace" fill="#0f172a">MH</text>
          </g>

          <line x1="60" y1="435" x2="840" y2="435" stroke="#374151" strokeWidth="1" />

          {/* Line items */}
          <text x="60" y="480" fontSize="13" fontFamily="Georgia, serif" fill="#6b7280" letterSpacing="3">
            LINE ITEMS
          </text>
          <g fontFamily="Georgia, serif" fontSize="20" fill="#1f2937">
            <text x="60" y="525">Lot</text>
            <text x="140" y="525" fontFamily="'Courier New', monospace" fontWeight="700" fill="#0f172a">
              LOT-GREY-4021
            </text>
            <text x="470" y="525">HSN</text>
            <text x="540" y="525" fontFamily="'Courier New', monospace" fontWeight="700" fill="#0f172a">
              5208
            </text>

            <text x="60" y="565">Description</text>
            <text x="230" y="565" fontWeight="600" fill="#0f172a">Cotton Poplin 60x60</text>

            <text x="60" y="620">Qty</text>
            <text x="140" y="620" fontFamily="'Courier New', monospace" fontWeight="700" fontSize="24" fill="#0f172a">
              2340.00
            </text>
            <text x="320" y="620" fontFamily="'Courier New', monospace" fill="#4b5563">MTR</text>

            <text x="470" y="620">Rate</text>
            <text x="550" y="620" fontFamily="'Courier New', monospace" fontWeight="700" fontSize="24" fill="#0f172a">
              142.00
            </text>
          </g>

          <line x1="60" y1="660" x2="840" y2="660" stroke="#374151" strokeWidth="1" />

          {/* Total */}
          <g fontFamily="Georgia, serif" fontSize="22">
            <text x="60" y="720" fontWeight="700" fill="#0f172a">Return Lot Value</text>
            <text x="230" y="720" fontFamily="'Courier New', monospace" fontWeight="700" fontSize="26" fill="#0f172a">
              Rs. 3,32,280.00  (2340 × ₹142)
            </text>
          </g>

          {/* Signature */}
          <g fontFamily="Georgia, serif" fontSize="18" fill="#4b5563">
            <text x="60" y="1120">Authorised Signatory:</text>
            <line x1="290" y1="1125" x2="700" y2="1125" stroke="#4b5563" strokeWidth="1" />
          </g>
        </svg>

        {scanning && <div className="gemma-scan-line" />}
      </div>
    </div>
  );
}
