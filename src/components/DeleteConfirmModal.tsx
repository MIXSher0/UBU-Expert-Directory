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
        className="sk-paper-panel flex w-full max-w-[440px] flex-col items-center gap-3 rounded-[22px] px-6 py-7 text-center shadow-[var(--ubu-shadow-lg)]"
      >
        <div className="sk-medallion-pink inline-flex h-14 w-14 items-center justify-center rounded-full text-rose-600">
          <Trash2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <h2
          id="ubu-delete-confirm-title"
          className="text-[1.16rem] font-semibold text-[#1E3B91]"
        >
          ยืนยันการลบข้อมูลวิทยากร
        </h2>

        <p className="text-[0.9rem] leading-relaxed text-[#5D6470]">
          ต้องการลบรายชื่อ{' '}
          <strong className="font-semibold text-[#1F2633]">{expert.fullName}</strong>{' '}
          ออกจากฐานข้อมูลใช่หรือไม่?
        </p>

        <div className="mt-2 flex w-full gap-2.5">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="sk-btn-ivory inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full px-4 py-2 text-[0.9rem] font-semibold disabled:opacity-50"
          >
            ยกเลิก
          </button>

          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="sk-btn-danger inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[0.9rem] font-semibold disabled:cursor-not-allowed disabled:opacity-60"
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
