"use client";

import { Clock, Flag, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useTestStore } from "@/store/testStore";

interface RightPanelProps {
  sectionName: string;
  sectionTimeDisplay: string;
  isSectionTimeLow: boolean;
  isMarkedForReview: boolean;
  onMarkForReview: () => void;
  onSubmit: () => void;
}

export function RightPanel({
  sectionName,
  sectionTimeDisplay,
  isSectionTimeLow,
  isMarkedForReview,
  onMarkForReview,
  onSubmit,
}: RightPanelProps) {
  const { getAllQuestions, answers } = useTestStore();
  
  const allQuestions = getAllQuestions();
  const answeredCount = Object.keys(answers).filter((id) => {
    const answer = answers[id];
    return (
      (answer.selectedOptions && answer.selectedOptions.length > 0) ||
      (answer.code && answer.code.trim().length > 0)
    );
  }).length;
  
  const markedForReviewCount = Object.values(answers).filter(
    (a) => a.markedForReview
  ).length;

  return (
    <div className="w-72 bg-white border-l flex flex-col overflow-hidden">
      {/* Section Timer */}
      <div className="p-4 border-b bg-slate-50">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-700">
            Section Time
          </span>
          <Badge variant="outline" className="text-xs">
            {sectionName}
          </Badge>
        </div>
        <div
          className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border ${
            isSectionTimeLow
              ? "bg-red-50 border-red-200 text-red-700 timer-warning"
              : "bg-white border-slate-200 text-slate-700"
          }`}
        >
          <Clock className="h-4 w-4" />
          <span className="font-mono font-semibold text-xl">
            {sectionTimeDisplay}
          </span>
        </div>
      </div>

      {/* Question Stats */}
      <div className="p-4 border-b">
        <h3 className="text-sm font-medium text-slate-700 mb-3">
          Question Summary
        </h3>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Total Questions</span>
            <span className="font-medium">{allQuestions.length}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Answered</span>
            <span className="font-medium text-green-600">{answeredCount}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Unanswered</span>
            <span className="font-medium text-slate-500">
              {allQuestions.length - answeredCount}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Marked for Review</span>
            <span className="font-medium text-purple-600">
              {markedForReviewCount}
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex-1 p-4 space-y-3">
        <Button
          variant={isMarkedForReview ? "secondary" : "outline"}
          className="w-full justify-start gap-2"
          onClick={onMarkForReview}
        >
          <Flag className={`h-4 w-4 ${isMarkedForReview ? "fill-current" : ""}`} />
          {isMarkedForReview ? "Unmark Review" : "Mark for Review"}
        </Button>

        <Separator className="my-4" />

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
          <p className="font-medium mb-1">Before submitting:</p>
          <ul className="space-y-1 text-xs list-disc list-inside">
            <li>Review all marked questions</li>
            <li>Ensure all answers are saved</li>
            <li>Submit once you are confident</li>
          </ul>
        </div>

        <Button
          variant="default"
          className="w-full gap-2 mt-4"
          onClick={onSubmit}
        >
          <Send className="h-4 w-4" />
          Submit Test
        </Button>
      </div>
    </div>
  );
}
