export const pageContainerClass =
  "container-page";

export default function PageContainer({ className = "", children }) {
  return <div className={`${pageContainerClass} ${className}`}>{children}</div>;
}
