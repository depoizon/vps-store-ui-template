export default function SkeletonGrid() {
  return (
    <div className="products-grid">
      {Array.from({ length: 6 }).map((_, index) => <div className="skeleton-card" key={index} />)}
    </div>
  );
}
