import { Loader2, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { Expert } from '../types/expert';

interface DeleteConfirmModalProps {
  expert: Expert | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteConfirmModal({
  expert,
  deleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  useEffect(() => {
    if (!expert) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expert, deleting, onCancel]);

  if (!expert) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ubu-delete-confirm-title"
      onClick={() => !deleting && onCancel()}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-[4px]"
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[440px] flex-col items-center gap-3 rounded-[22px] border border-[#E5EBF5] bg-white px-6 py-7 text-center shadow-[var(--ubu-shadow-lg)]"
      >
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600">
          <Trash2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <h2
          id="ubu-delete-confirm-title"
          className="text-[1.16rem] font-semibold text-[#21409A]"
        >
          ยืนยันการลบข้อมูลวิทยากร
        </h2>

        <p className="text-[0.9rem] leading-relaxed text-slate-600">
          ต้องการลบรายชื่อ{' '}
          <strong className="font-semibold text-slate-900">{expert.fullName}</strong>{' '}
          <span className="font-mono text-[0.82rem] text-slate-500">({expert.id})</span>{' '}
          ออกจากฐานข้อมูลใช่หรือไม่?
        </p>

        <div className="mt-2 flex w-full gap-2.5">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full border border-[#E5EBF5] bg-white px-4 py-2 text-[0.9rem] font-medium text-slate-700 transition-colors hover:border-[#21409A] hover:text-[#21409A] disabled:opacity-50"
          >
            ยกเลิก
          </button>

          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-[0.9rem] font-medium text-white shadow-xs transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>กำลังลบ...</span>
              </>
            ) : (
              <span>ยืนยันการลบ</span>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
