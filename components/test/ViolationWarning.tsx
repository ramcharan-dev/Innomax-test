"use client";

import { AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ViolationWarningProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message: string;
}

export function ViolationWarning({
  open,
  onOpenChange,
  message,
}: ViolationWarningProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md border-red-200">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Violation Detected
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
                {message}
              </div>
              <div className="text-sm text-muted-foreground">
                Please focus on your test. Further violations may result in
                automatic submission.
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogAction
          onClick={() => onOpenChange(false)}
          className="bg-red-600 hover:bg-red-700"
        >
          I Understand
        </AlertDialogAction>
      </AlertDialogContent>
    </AlertDialog>
  );
}
