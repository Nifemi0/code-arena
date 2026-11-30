// Every page except the landing page sits in the usual centred column.
export default function PagesLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-6xl px-4 py-10">{children}</div>;
}
