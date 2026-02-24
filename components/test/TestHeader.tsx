"use client";

import { Clock, AlertTriangle } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";

interface TestHeaderProps {
  candidateName: string;
  globalTimeDisplay: string;
  isGlobalTimeLow: boolean;
  progress: number;
  violationCount: number;
}

export function TestHeader({
  candidateName,
  globalTimeDisplay,
  isGlobalTimeLow,
  progress,
  violationCount,
}: TestHeaderProps) {
  const initials = candidateName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="bg-white border-b shadow-sm">
      <div className="flex items-center justify-between px-6 py-3">
        {/* Left - Logo & Candidate */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">AP</span>
            </div>
            <span className="font-semibold text-slate-900">Assessment Platform</span>
          </div>
          
          <Separator orientation="vertical" className="h-8" />
          
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs bg-slate-100 text-slate-600">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-slate-900">{candidateName}</p>
              <p className="text-xs text-slate-500">Candidate</p>
            </div>
          </div>
        </div>

        {/* Center - Progress */}
        <div className="hidden md:flex flex-col items-center gap-1 flex-1 max-w-md mx-8">
          <div className="flex justify-between w-full text-xs text-slate-500">
            <span>Test Progress</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-2 w-full" />
        </div>

        {/* Right - Timer & Violations */}
        <div className="flex items-center gap-4">
          {violationCount > 0 && (
            <Badge variant="destructive" className="flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              {violationCount} Warning{violationCount > 1 ? "s" : ""}
            </Badge>
          )}
          
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${
              isGlobalTimeLow
                ? "bg-red-50 border-red-200 text-red-700 timer-warning"
                : "bg-slate-50 border-slate-200 text-slate-700"
            }`}
          >
            <Clock className="h-4 w-4" />
            <span className="font-mono font-semibold text-lg">
              {globalTimeDisplay}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
