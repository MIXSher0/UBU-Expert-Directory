import {
  BarChart3,
  Building2,
  ChevronDown,
  ChevronUp,
  Filter,
  Layers,
  Tag,
  Users,
} from 'lucide-react';
import { useState } from 'react';

export interface CategoryStat {
  name: string;
  count: number;
  percent: number;
}

interface ExecutiveDashboardProps {
  totalExperts: number;
  totalFaculties: number;
  totalCategories: number;
  filteredCount: number;
  categoryStats: CategoryStat[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  loading: boolean;
}

const BAR_SEGMENT_CLASSES = [
  'bg-[#21409A]',
  'bg-[#E6007E]',
  'bg-[#F4D03F]',
  'bg-[#3B62D1]',
  'bg-[#F052A6]',
  'bg-[#EAB308]',
  'bg-[#1D3B8B]',
  'bg-[#C4006B]',
  'bg-[#6082E8]',
  'bg-[#FACC15]',
];

export function ExecutiveDashboard({
  totalExperts,
  totalFaculties,
  totalCategories,
  filteredCount,
  categoryStats,
  selectedCategory,
  onSelectCategory,
  loading,
}: ExecutiveDashboardProps) {
  const [expanded, setExpanded] = useState(true);

  const kpiItems = [
    {
      label: 'วิทยากรทั้งหมด',
      value: totalExperts,
      unit: 'ราย',
      icon: Users,
      accent: false,
    },
    {
      label: 'คณะ / หน่วยงาน',
      value: totalFaculties,
      unit: 'แห่ง',
      icon: Building2,
      accent: false,
    },
    {
      label: 'หมวดหมู่วิทยากร',
      value: totalCategories,
      unit: 'หมวดหลัก',
      icon: Layers,
      accent: false,
    },
    {
      label: 'ผลลัพธ์ที่ตรงเงื่อนไข',
      value: filteredCount,
      unit: 'ราย',
      icon: Filter,
      accent: true,
    },
  ];

  return (
    <section
      aria-label="แดชบอร์ดภาพรวมฐานข้อมูลวิทยากร"
      className="sk-paper-panel overflow-hidden rounded-[22px]"
    >
      {/* Official UBU INCAS Signature Glossy Magenta-to-Warm-Gold Header Band */}
      <div className="ubu-incas-banner px-5 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/45 bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_6px_rgba(64,12,42,0.22)] backdrop-blur-xs">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[0.68rem] font-bold tracking-[0.14em] text-white/95 drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]">
                  INCAS UBU · EXECUTIVE DASHBOARD
                </span>
                {!expanded && !loading && (
                  <span className="rounded-full border border-white/25 bg-black/25 px-2.5 py-0.5 text-[0.76rem] font-medium tabular-nums text-white shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] backdrop-blur-xs">
                    {totalExperts.toLocaleString('th-TH')} ราย · {totalFaculties} คณะ ·{' '}
                    {totalCategories} หมวด · ตรงเงื่อนไข {filteredCount.toLocaleString('th-TH')} ราย
                  </span>
                )}
              </div>
              <h1 className="truncate text-[1.12rem] font-semibold leading-snug text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)] sm:text-[1.32rem]">
                ภาพรวมฐานข้อมูลวิทยากรและคณาจารย์ มหาวิทยาลัยอุบลราชธานี
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-controls="ubu-executive-dashboard-body"
            className="sk-btn-banner inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[0.83rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-4 w-4 text-[#F4D03F]" aria-hidden="true" />
                <span>พับ Dashboard</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 text-[#F4D03F]" aria-hidden="true" />
                <span>ขยาย Dashboard</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Warm Ivory Paper Executive Body */}
      {expanded && (
        <div id="ubu-executive-dashboard-body" className="flex flex-col gap-5 p-5 sm:p-6">
          {/* 4 KPI Recessed Paper Wells in a single row on desktop */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-4">
            {kpiItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={`flex items-center gap-3.5 rounded-2xl px-4 py-3.5 transition-colors ${
                    item.accent
                      ? 'border border-[#EDB6D5] bg-gradient-to-b from-[#FCECF5] via-[#FEF6FA] to-[#FFFDFC] shadow-[inset_0_2px_4px_rgba(184,0,99,0.09),0_1px_0_rgba(255,255,255,0.92)]'
                      : 'sk-paper-inset'
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      item.accent
                        ? 'sk-medallion-pink text-[#E6007E]'
                        : 'sk-medallion-blue text-[#21409A]'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.78rem] font-medium text-[#6B6558]">
                      {item.label}
                    </p>
                    {loading ? (
                      <div className="ubu-skeleton-shimmer mt-1.5 h-6 w-16 rounded-md border border-[#DFD6C3]" />
                    ) : (
                      <div className="mt-0.5 flex items-baseline gap-1.5">
                        <span
                          className={`text-xl font-semibold tabular-nums tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] sm:text-2xl ${
                            item.accent ? 'text-[#D80075]' : 'text-[#1E3B91]'
                          }`}
                        >
                          {item.value.toLocaleString('th-TH')}
                        </span>
                        <span className="text-[0.76rem] text-[#6B6558]">{item.unit}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Category Distribution Carved Groove + Glossy Quick Filter Pills */}
          <div className="sk-paper-inset rounded-2xl p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[0.83rem] font-semibold text-[#1E3B91]">
                <Tag className="h-3.5 w-3.5 text-[#E6007E]" aria-hidden="true" />
                <span>หมวดหมู่วิทยากรยอดนิยม — คลิกเพื่อกรองรายชื่อได้ทันที</span>
              </div>
              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => onSelectCategory('')}
                  className="text-[0.8rem] font-semibold text-[#E6007E] hover:underline"
                >
                  ดูทุกหมวดหมู่
                </button>
              )}
            </div>

            {/* Carved Proportional Distribution Groove */}
            {!loading && categoryStats.length > 0 && (
              <div
                aria-hidden="true"
                className="sk-groove-track mb-3.5 flex h-2.5 w-full overflow-hidden rounded-full p-[1px]"
              >
                {categoryStats.map((stat, idx) => {
                  const isDimmed = selectedCategory !== '' && selectedCategory !== stat.name;
                  return (
                    <button
                      key={stat.name}
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onSelectCategory(selectedCategory === stat.name ? '' : stat.name)
                      }
                      title={`${stat.name}: ${stat.count.toLocaleString('th-TH')} ราย (${stat.percent}%)`}
                      style={{ width: `${Math.max(stat.percent, 2)}%` }}
                      className={`h-full shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] transition-opacity ${
                        BAR_SEGMENT_CLASSES[idx % BAR_SEGMENT_CLASSES.length]
                      } ${isDimmed ? 'opacity-25 hover:opacity-70' : 'opacity-95 hover:opacity-100'}`}
                    />
                  );
                })}
              </div>
            )}

            {/* Glossy Tactile Category Pills */}
            {loading ? (
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="ubu-skeleton-shimmer h-8 w-28 rounded-full border border-[#DFD6C3]"
                  />
                ))}
              </div>
            ) : (
              <div
                role="group"
                aria-label="กรองด่วนตามหมวดหมู่วิทยากร"
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => onSelectCategory('')}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[0.8rem] font-medium ${
                    selectedCategory === '' ? 'sk-btn-blue' : 'sk-btn-ivory'
                  }`}
                >
                  <span>ทั้งหมด</span>
                  <span
                    className={`text-[0.72rem] tabular-nums ${
                      selectedCategory === '' ? 'text-[#F4D03F]' : 'text-[#7A7263]'
                    }`}
                  >
                    {totalExperts.toLocaleString('th-TH')}
                  </span>
                </button>

                {categoryStats.map((stat, idx) => {
                  const isSelected = selectedCategory === stat.name;
                  return (
                    <button
                      key={stat.name}
                      type="button"
                      onClick={() => onSelectCategory(isSelected ? '' : stat.name)}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[0.8rem] font-medium ${
                        isSelected ? 'sk-btn-blue' : 'sk-btn-ivory'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)] ${
                          isSelected
                            ? 'bg-[#F4D03F]'
                            : BAR_SEGMENT_CLASSES[idx % BAR_SEGMENT_CLASSES.length]
                        }`}
                      />
                      <span className="max-w-[210px] truncate">{stat.name}</span>
                      <span
                        className={`text-[0.72rem] tabular-nums ${
                          isSelected ? 'text-white/85' : 'text-[#7A7263]'
                        }`}
                      >
                        {stat.count.toLocaleString('th-TH')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
