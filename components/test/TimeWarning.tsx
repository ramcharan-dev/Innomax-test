"use client";

import { Clock, AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface TimeWarningProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "global" | "section";
  timeRemaining: string;
}

export function TimeWarning({
  open,
  onOpenChange,
  type,
  timeRemaining,
}: TimeWarningProps) {
  const isGlobal = type === "global";

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className={isGlobal ? "border-red-200" : "border-amber-200"}>
        <AlertDialogHeader>
          <AlertDialogTitle
            className={`flex items-center gap-2 ${
              isGlobal ? "text-red-700" : "text-amber-700"
            }`}
          >
            <Clock className="h-5 w-5" />
            {isGlobal ? "Test Time Running Low" : "Section Time Running Low"}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4">
              <div
                className={`rounded-lg p-4 ${
                  isGlobal
                    ? "bg-red-50 border border-red-200 text-red-800"
                    : "bg-amber-50 border border-amber-200 text-amber-800"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="font-medium">Time Remaining: {timeRemaining}</span>
                </div>
                <div className="text-sm">
                  {isGlobal
                    ? "Your test will be automatically submitted when time runs out. Please complete your answers quickly."
                    : "This section will end soon. Make sure to answer all questions in this section."}
                </div>
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogAction
          onClick={() => onOpenChange(false)}
          className={isGlobal ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"}
        >
          Continue Test
        </AlertDialogAction>
      </AlertDialogContent>
    </AlertDialog>
  );
}
