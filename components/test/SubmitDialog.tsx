"use client";

import { AlertTriangle, CheckCircle, Flag } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";

interface SubmitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  answeredCount: number;
  totalCount: number;
  markedForReviewCount: number;
}

export function SubmitDialog({
  open,
  onOpenChange,
  onConfirm,
  answeredCount,
  totalCount,
  markedForReviewCount,
}: SubmitDialogProps) {
  const unansweredCount = totalCount - answeredCount;
  const canSubmit = answeredCount > 0;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Submit Test
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                You are about to submit your test. Please review the summary below:
              </div>

              <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Total Questions</span>
                  <Badge variant="outline">{totalCount}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    Answered
                  </span>
                  <Badge variant="success" className="bg-green-100 text-green-700">
                    {answeredCount}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Unanswered</span>
                  <Badge
                    variant={unansweredCount > 0 ? "destructive" : "secondary"}
                  >
                    {unansweredCount}
                  </Badge>
                </div>
                {markedForReviewCount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 flex items-center gap-2">
                      <Flag className="h-4 w-4 text-purple-500" />
                      Marked for Review
                    </span>
                    <Badge className="bg-purple-100 text-purple-700">
                      {markedForReviewCount}
                    </Badge>
                  </div>
                )}
              </div>

              {unansweredCount > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800 space-y-1">
                  <div className="font-medium">Warning:</div>
                  <div>
                    You have {unansweredCount} unanswered question
                    {unansweredCount > 1 ? "s" : ""}. These will be marked as
                    incorrect.
                  </div>
                </div>
              )}

              {markedForReviewCount > 0 && (
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm text-purple-800">
                  You have {markedForReviewCount} question
                  {markedForReviewCount > 1 ? "s" : ""} marked for review.
                  Consider reviewing them before submitting.
                </div>
              )}

              <div className="font-medium text-slate-900 text-sm">
                Are you sure you want to submit?
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={!canSubmit}
            className="bg-primary"
          >
            Yes, Submit Test
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
