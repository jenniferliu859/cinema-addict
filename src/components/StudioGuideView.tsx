import { useState } from 'react';
import { Calculator, Plus } from 'lucide-react';
import {
  addDays,
  formatMediumDate,
  getWindowDayBounds,
  parseLocalDate,
  snapToNearestTuesday,
  STUDIO_PROFILES,
} from '../data/studios';
import { BoxOfficeTier, StudioKey } from '../types/movie';

interface StudioGuideViewProps {
  onCreateFromEstimate: (preset: {
    studioKey: StudioKey;
    studioLabel: string;
    theatricalDate: string;
    boxOfficeTier: BoxOfficeTier;
    expectedStreamingService: string;
  }) => void;
}

const STUDIO_LIST = Object.values(STUDIO_PROFILES).filter((s) => s.key !== 'other');

export function StudioGuideView({ onCreateFromEstimate }: StudioGuideViewProps) {
  const [studioKey, setStudioKey] = useState<StudioKey>('universal');
  const [theatricalDate, setTheatricalDate] = useState<string>('2026-11-25');
  const [boxOfficeTier, setBoxOfficeTier] = useState<BoxOfficeTier>('moderate');

  const profile = STUDIO_PROFILES[studioKey];
  const { minDays, maxDays } = getWindowDayBounds(studioKey, boxOfficeTier);
  const theatricalObj = parseLocalDate(theatricalDate || '2026-11-25');
  const earliestVod = addDays(theatricalObj, minDays);
  const latestVod = addDays(theatricalObj, maxDays);
  const bestTuesday = snapToNearestTuesday(
    addDays(theatricalObj, Math.round((minDays + maxDays) / 2))
  );
  const svodDate = addDays(theatricalObj, profile.svodDays);

  return (
    <section aria-label="Studio release window guide" className="space-y-10">
      <div className="border-b border-[#EFE0E5] pb-5">
        <span className="text-xs font-medium text-[#BE185D]">Release Window Estimator</span>
        <h1
          className="font-display text-3xl font-semibold text-[#2C1A22] mt-1"
          style={{ textWrap: 'balance' }}
        >
          Studio Digital &amp; VOD Window Guide
        </h1>
        <p className="text-sm text-[#6B4E5A] mt-1 max-w-2xl">
          Test any theatrical release date and distributor below to predict its PVOD digital purchase window and subscription streaming date.
        </p>
      </div>

      {/* Interactive Calculator */}
      <div className="relative bg-white border border-[#ECD6DE] rounded-2xl p-6 sm:p-8 shadow-[0_8px_24px_rgba(104,45,69,0.05)]">
        <span
          aria-hidden="true"
          className="washi-tape-butter hidden sm:block absolute -top-2.5 right-8 w-20 h-5 rotate-2 rounded-[2px] pointer-events-none"
        />

        <div className="flex items-center gap-2 text-sm font-semibold text-[#2C1A22] mb-5">
          <Calculator className="w-4 h-4 text-[#BE185D]" aria-hidden="true" />
          <span>Quick Window Calculator</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-7">
          <div>
            <label
              htmlFor="calc-studio"
              className="block text-xs font-medium text-[#6B4E5A] mb-1.5"
            >
              Distributor / Studio
            </label>
            <select
              id="calc-studio"
              value={studioKey}
              onChange={(e) => setStudioKey(e.target.value as StudioKey)}
              className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E5C9D3] bg-[#FFFCFD] text-sm text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
            >
              {Object.values(STUDIO_PROFILES).map((studio) => (
                <option key={studio.key} value={studio.key}>
                  {studio.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="calc-date"
              className="block text-xs font-medium text-[#6B4E5A] mb-1.5"
            >
              Theatrical Release Date
            </label>
            <input
              id="calc-date"
              type="date"
              value={theatricalDate}
              onChange={(e) => setTheatricalDate(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E5C9D3] bg-[#FFFCFD] text-sm font-mono-nums text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#6B4E5A] mb-1.5">
              Opening Box Office Tier
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#FAF1F4] rounded-lg">
              {(
                [
                  { id: 'indie', label: 'Indie' },
                  { id: 'moderate', label: 'Standard' },
                  { id: 'blockbuster', label: 'Hit ($50M+)' },
                ] as { id: BoxOfficeTier; label: string }[]
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setBoxOfficeTier(tier.id)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    boxOfficeTier === tier.id
                      ? 'bg-white text-[#BE185D] shadow-xs'
                      : 'text-[#6B4E5A] hover:text-[#2C1A22]'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Calculator Output Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 py-5 border-y border-[#F3E4E9]">
          <div>
            <div className="text-xs text-[#8B5E6E] mb-1">Earliest Possible VOD</div>
            <div className="font-mono-nums text-base font-semibold text-[#2C1A22]">
              {formatMediumDate(earliestVod)}
            </div>
            <div className="font-mono-nums text-xs text-[#8B5E6E]">+{minDays} days</div>
          </div>

          <div>
            <div className="text-xs text-[#BE185D] font-medium mb-1">
              Best Tuesday Estimate
            </div>
            <div className="font-mono-nums text-lg font-semibold text-[#BE185D]">
              {formatMediumDate(bestTuesday)}
            </div>
            <div className="font-mono-nums text-xs text-[#8B5E6E]">Typical PVOD drop day</div>
          </div>

          <div>
            <div className="text-xs text-[#8B5E6E] mb-1">Latest Expected Window</div>
            <div className="font-mono-nums text-base font-semibold text-[#2C1A22]">
              {formatMediumDate(latestVod)}
            </div>
            <div className="font-mono-nums text-xs text-[#8B5E6E]">+{maxDays} days</div>
          </div>

          <div>
            <div className="text-xs text-[#8B5E6E] mb-1">Est. Subscription ({profile.svodHome})</div>
            <div className="font-mono-nums text-base font-semibold text-[#2C1A22]">
              {formatMediumDate(svodDate)}
            </div>
            <div className="font-mono-nums text-xs text-[#8B5E6E]">~{profile.svodDays} days</div>
          </div>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#6B4E5A] max-w-xl">{profile.patternNote}</p>
          <button
            type="button"
            onClick={() =>
              onCreateFromEstimate({
                studioKey,
                studioLabel: profile.shortName,
                theatricalDate,
                boxOfficeTier,
                expectedStreamingService: profile.svodHome,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#BE185D] text-white text-sm font-medium hover:bg-[#9D174D] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Track With These Dates</span>
          </button>
        </div>
      </div>

      {/* Reference Table */}
      <div className="bg-white border border-[#ECD6DE] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#F3E4E9]">
          <h2 className="font-display text-xl font-semibold text-[#2C1A22]">
            Major Studio Release Window Patterns
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F3E4E9] bg-[#FFFAFB] text-xs font-medium text-[#7D5A68]">
                <th className="py-3 px-6">Distributor</th>
                <th className="py-3 px-4">Standard PVOD</th>
                <th className="py-3 px-4">Blockbuster PVOD</th>
                <th className="py-3 px-4">Streaming Home</th>
                <th className="py-3 px-6">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5E8EC] text-sm">
              {STUDIO_LIST.map((studio) => (
                <tr key={studio.key} className="hover:bg-[#FFFAFB] transition-colors">
                  <td className="py-3.5 px-6 font-medium text-[#2C1A22] whitespace-nowrap">
                    {studio.shortName}
                  </td>
                  <td className="py-3.5 px-4 font-mono-nums text-[#4D343E] whitespace-nowrap">
                    {studio.standardMinDays}–{studio.standardMaxDays} days
                  </td>
                  <td className="py-3.5 px-4 font-mono-nums text-[#4D343E] whitespace-nowrap">
                    {studio.blockbusterMinDays}–{studio.blockbusterMaxDays} days
                  </td>
                  <td className="py-3.5 px-4 text-[#BE185D] font-medium whitespace-nowrap">
                    {studio.svodHome} (~{studio.svodDays}d)
                  </td>
                  <td className="py-3.5 px-6 text-xs text-[#6B4E5A] min-w-[260px]">
                    {studio.patternNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
