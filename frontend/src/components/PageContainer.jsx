export const pageContainerClass =
  "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

export default function PageContainer({ className = "", children }) {
  return <div className={`${pageContainerClass} ${className}`}>{children}</div>;
}
