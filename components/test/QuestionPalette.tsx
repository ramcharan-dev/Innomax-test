"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Section } from "@/types";
import { useTestStore } from "@/store/testStore";

interface QuestionPaletteProps {
  sections: Section[];
  currentQuestionId: string;
  onQuestionSelect: (questionId: string) => void;
}

const statusColors = {
  UNANSWERED: "bg-white border-slate-300 text-slate-600 hover:bg-slate-50",
  ANSWERED: "bg-green-100 border-green-400 text-green-700 hover:bg-green-200",
  MARKED_FOR_REVIEW: "bg-purple-100 border-purple-400 text-purple-700 hover:bg-purple-200",
  ANSWERED_AND_MARKED: "bg-amber-100 border-amber-400 text-amber-700 hover:bg-amber-200",
};

const statusIndicators = {
  UNANSWERED: null,
  ANSWERED: <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full" />,
  MARKED_FOR_REVIEW: <div className="absolute -top-1 -right-1 w-2 h-2 bg-purple-500 rounded-full" />,
  ANSWERED_AND_MARKED: <div className="absolute -top-1 -right-1 w-2 h-2 bg-amber-500 rounded-full" />,
};

export function QuestionPalette({
  sections,
  currentQuestionId,
  onQuestionSelect,
}: QuestionPaletteProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(sections.map((s) => s.id))
  );
  const { getQuestionStatus } = useTestStore();

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  const getQuestionNumber = (sectionIndex: number, questionIndex: number) => {
    let count = 0;
    for (let i = 0; i < sectionIndex; i++) {
      count += sections[i].questions.length;
    }
    return count + questionIndex + 1;
  };

  return (
    <div className="w-64 bg-white border-r flex flex-col overflow-hidden">
      <div className="p-4 border-b bg-slate-50">
        <h2 className="font-semibold text-slate-900">Question Palette</h2>
        <p className="text-xs text-slate-500 mt-1">
          Click to navigate between questions
        </p>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-4">
        {sections.map((section, sectionIndex) => (
          <div key={section.id} className="space-y-2">
            <button
              onClick={() => toggleSection(section.id)}
              className="flex items-center justify-between w-full text-left font-medium text-sm text-slate-700 hover:text-slate-900"
            >
              <span className="truncate">{section.name}</span>
              {expandedSections.has(section.id) ? (
                <ChevronDown className="h-4 w-4 flex-shrink-0" />
              ) : (
                <ChevronRight className="h-4 w-4 flex-shrink-0" />
              )}
            </button>

            {expandedSections.has(section.id) && (
              <div className="grid grid-cols-4 gap-2">
                {section.questions.map((question, questionIndex) => {
                  const status = getQuestionStatus(question.id);
                  const questionNumber = getQuestionNumber(sectionIndex, questionIndex);
                  const isCurrent = question.id === currentQuestionId;

                  return (
                    <button
                      key={question.id}
                      onClick={() => onQuestionSelect(question.id)}
                      className={cn(
                        "relative w-10 h-10 rounded-lg border-2 text-sm font-medium transition-all",
                        statusColors[status],
                        isCurrent && "ring-2 ring-primary ring-offset-2"
                      )}
                    >
                      {questionNumber}
                      {statusIndicators[status]}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="p-4 border-t bg-slate-50 space-y-2">
        <p className="text-xs font-medium text-slate-700">Legend:</p>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-white border border-slate-300" />
            <span className="text-slate-600">Not visited</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-100 border border-green-400" />
            <span className="text-slate-600">Answered</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-purple-100 border border-purple-400" />
            <span className="text-slate-600">For review</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-amber-100 border border-amber-400" />
            <span className="text-slate-600">Ans + Review</span>
          </div>
        </div>
      </div>
    </div>
  );
}
