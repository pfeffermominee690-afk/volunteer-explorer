import { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./ui";

type Props = {
  title: string;
  children: ReactNode;
  onClose: () => void;
};

export function Modal({ title, children, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/35 p-4 backdrop-blur-sm">
      <section className="max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-lg bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <Button variant="quiet" onClick={onClose} className="px-3">
            <X className="size-5" />
          </Button>
        </header>
        <div className="max-h-[calc(92vh-70px)] overflow-y-auto p-5">{children}</div>
      </section>
    </div>
  );
}
