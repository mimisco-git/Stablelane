import { AppEntryPanel } from "@/components/app-entry-panel";

export default function StartPage() {
  return (
    <main id="main" tabIndex={-1} className="flex min-h-dvh items-center px-4 py-12 sm:px-6">
      <AppEntryPanel />
    </main>
  );
}
