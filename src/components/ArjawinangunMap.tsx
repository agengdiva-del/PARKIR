import React from 'react';
import type {ParkingLocation} from '../types/parking';

interface ArjawinangunMapProps {
  locations: ParkingLocation[];
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  compact?: boolean;
}

export function ArjawinangunMap({
  locations,
  selectedLocationId,
  onSelectLocation,
  compact = false,
}: ArjawinangunMapProps) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 bg-[#E9ECEF] ${
        compact ? 'h-48' : 'h-64'
      }`}
    >
      {/* Stylized Street Map Grid of Arjawinangun matching Screen 3 */}
      <svg
        viewBox="0 0 400 240"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
        aria-label="Peta Lokasi Parkir Arjawinangun"
      >
        <rect width="400" height="240" fill="#ECEFF1" />
        {/* Urban blocks */}
        <path d="M0 0H120L95 95H0V0Z" fill="#E1E6E9" />
        <path d="M135 0H265L245 85H115L135 0Z" fill="#E5EAED" />
        <path d="M280 0H400V105H260L280 0Z" fill="#DCE4E0" />
        <path d="M0 110H90L70 240H0V110Z" fill="#DCE4E0" />
        <path d="M108 102H240L215 240H88L108 102Z" fill="#E3E8EB" />
        <path d="M256 118H400V240H232L256 118Z" fill="#E5EAED" />

        {/* Green parks / Alun-alun zone */}
        <rect x="148" y="152" width="56" height="44" rx="8" fill="#CDE4D5" />

        {/* Main Roads (Jl. Pahlawan, By Pass Arjawinangun, Jl. Stasiun) */}
        <path d="M0 98L400 115" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M132 0L94 240" stroke="#FFFFFF" strokeWidth="9" />
        <path d="M275 0L234 240" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M20 35L380 58" stroke="#FFFFFF" strokeWidth="5" />
        <path d="M10 185L390 198" stroke="#FFFFFF" strokeWidth="6" />

        {/* Road labels */}
        <text
          x="154"
          y="96"
          fill="#64748B"
          fontSize="8"
          fontWeight="600"
          transform="rotate(2.4 154 96)"
        >
          Jl. Pahlawan Arjawinangun
        </text>
        <text
          x="260"
          y="165"
          fill="#64748B"
          fontSize="7.5"
          fontWeight="600"
          transform="rotate(-80 260 165)"
        >
          By Pass Arjawinangun
        </text>
      </svg>

      {/* Current User Blue Position Marker */}
      <div
        className="absolute left-[48%] top-[54%] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        title="Posisi Anda"
      >
        <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center">
          <div className="w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white shadow-sm" />
        </div>
      </div>

      {/* Interactive Green P Markers */}
      {locations.map((loc) => {
        const isSelected = loc.id === selectedLocationId;
        const available = Math.max(0, loc.totalSlots - loc.occupiedSlots);
        return (
          <button
            key={loc.id}
            type="button"
            onClick={() => onSelectLocation(loc.id)}
            style={{left: `${loc.mapX}%`, top: `${loc.mapY}%`}}
            className={`absolute -translate-x-1/2 -translate-y-full group transition-transform focus:outline-none ${
              isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
            }`}
            aria-label={`${loc.name} (${available} slot tersedia)`}
          >
            <div
              className={`flex flex-col items-center ${
                isSelected ? 'drop-shadow-md' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-display font-extrabold text-sm border-2 transition-colors ${
                  isSelected
                    ? 'bg-[#0D6B3F] text-white border-white ring-2 ring-[#0D6B3F]/40'
                    : 'bg-[#127D4B] text-white border-white'
                }`}
              >
                P
              </div>
              <div
                className={`w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] -mt-0.5 ${
                  isSelected ? 'border-t-[#0D6B3F]' : 'border-t-[#127D4B]'
                }`}
              />
              {isSelected && (
                <span className="mt-0.5 px-2 py-0.5 rounded bg-slate-900/90 text-white text-[10px] font-medium whitespace-nowrap">
                  {loc.name} · {available} slot
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
