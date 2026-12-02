import type { Metadata } from "next";
import { SubmitRun } from "@/components/SubmitRun";

export const metadata: Metadata = { title: "Post a run · Code Arena" };

export default function SubmitPage() {
  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl">Post to the Top 10</h1>
        <p className="mt-4 text-lg leading-relaxed text-amber-50/75">
          The match you just played happened in your browser, so the chain hasn&apos;t seen it. Posting sends your recorded inputs,
          and Gno.land replays them itself before the score goes on the board.
        </p>
      </header>
      <SubmitRun />
    </div>
  );
}
