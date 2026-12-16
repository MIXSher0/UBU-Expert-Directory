interface ExpertCardSkeletonProps {
  count?: number;
}

export function ExpertCardSkeleton({ count = 8 }: ExpertCardSkeletonProps) {
  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="กำลังโหลดข้อมูลวิทยากร"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="ubu-skeleton-shimmer h-[265px] rounded-2xl border border-[#E5EBF5]"
        />
      ))}
    </div>
  );
}
