export default function TeacherDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-canvas text-textPrimary">{children}</div>;
}
