import React, { useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';

interface GeminiSearchDrawerProps {
  open: boolean;
  contextTitle?: string;
  onClose: () => void;
}

interface SearchResultState {
  text: string;
  sources: Array<{ title: string; uri: string }>;
}

const PRESET_QUERIES = [
  'เกณฑ์การประเมิน PA ครู คศ.3 ว9/2564 ด้านที่ 1 การจัดการเรียนรู้',
  'แนวทางการเขียนรายงานวิจัยในชั้นเรียน 5 บท และ PLC 50 ชั่วโมง',
  'การเขียนรายงาน T-SAR และผลลัพธ์ผู้เรียน ระดับมัธยมศึกษา',
];

export const GeminiSearchDrawer: React.FC<GeminiSearchDrawerProps> = ({
  open,
  contextTitle,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<SearchResultState | null>(null);

  if (!open) return null;

  const runSearch = async (targetQuery: string) => {
    const trimmed = targetQuery.trim();
    if (!trimmed) {
      setError('กรุณากรอกหัวข้อหรือคำสำคัญที่ต้องการสืบค้น');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/search-km', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, contextTitle }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ไม่สามารถสืบค้นข้อมูลได้ในขณะนี้');
      }
      setResult({
        text: data.text,
        sources: Array.isArray(data.sources) ? data.sources : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสืบค้น');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="สืบค้นแนวทาง KM และเกณฑ์ ว9/2564"
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-black">
              สืบค้นข้อมูลเกณฑ์ คศ.3 และแนวทาง KM
            </h2>
            {contextTitle && (
              <p className="mt-0.5 text-xs text-zinc-600">
                หัวข้อปัจจุบัน: {contextTitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างสืบค้น"
            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-black"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <form onSubmit={handleSubmit} className="space-y-3">
            <label htmlFor="km-search-input" className="block text-sm font-medium text-black">
              คำถามหรือเกณฑ์ที่ต้องการอ้างอิงจาก Google Search
            </label>
            <div className="flex gap-2">
              <input
                id="km-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="เช่น เกณฑ์ประเด็นท้าทาย คศ.3 ว9/2564..."
                className="flex-1 rounded-lg border border-zinc-300 px-3.5 py-2 text-sm text-black focus:border-[#742B90] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#742B90] px-4 py-2 text-sm font-semibold text-white hover:bg-[#581E6E] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Search className="h-4 w-4" />
                {loading ? 'กำลังค้นหา...' : 'สืบค้น'}
              </button>
            </div>
          </form>

          <div className="mt-4">
            <div className="text-xs font-medium text-zinc-500">คำค้นแนะนำ</div>
            <div className="mt-2 flex flex-col gap-1.5">
              {PRESET_QUERIES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setQuery(preset);
                    runSearch(preset);
                  }}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-left text-xs text-black transition-colors hover:border-[#742B90] hover:bg-[#F7F1FA]"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading && (
            <div className="mt-6 space-y-3">
              <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200" />
              <div className="h-4 w-full animate-pulse rounded bg-zinc-200" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-zinc-200" />
            </div>
          )}

          {result && !loading && (
            <div className="mt-6 space-y-5">
              <div className="rounded-xl border border-zinc-200 bg-white p-5">
                <h3 className="text-sm font-bold text-[#742B90]">สรุปคำแนะนำอ้างอิง</h3>
                <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-800">
                  {result.text}
                </div>
              </div>

              {result.sources.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-zinc-600">
                    แหล่งข้อมูลอ้างอิงจาก Google Search ({result.sources.length})
                  </h4>
                  <ul className="mt-2 space-y-1.5">
                    {result.sources.map((src, idx) => (
                      <li key={`${src.uri}-${idx}`}>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-xs text-black hover:border-[#742B90] hover:text-[#742B90]"
                        >
                          <span className="truncate">{src.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
