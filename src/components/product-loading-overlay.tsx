import { Loader2 } from "lucide-react";

export default function ProductLoadingOverlay() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/70 backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-3 rounded-xl bg-background px-8 py-6 shadow-lg">
        <Loader2 className="size-9 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm font-medium">جارٍ تحميل بيانات المنتج...</p>
      </div>
      <span className="sr-only">جارٍ تحميل بيانات المنتج...</span>
    </div>
  );
}
