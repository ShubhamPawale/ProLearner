import { TopNav } from "@/components/TopNav";

export const dynamic = "force-dynamic";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <TopNav />
      <main className="animate-fade-in mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 pb-12 sm:px-6 lg:px-8 lg:py-10">
        {children}
      </main>
    </>
  );
}
