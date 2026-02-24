"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Code, Database, HelpCircle, List } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Question, QuestionType, Answer } from "@/types";
import { useTestStore } from "@/store/testStore";

// Dynamic import for Monaco Editor to avoid SSR issues
const MonacoEditor = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.default),
  { 
    ssr: false, 
    loading: () => (
      <div 
        className="h-96 bg-slate-100 animate-pulse rounded-lg flex items-center justify-center"
        role="status"
        aria-live="polite"
        aria-label="Loading code editor"
      >
        <span className="text-slate-500">Loading editor...</span>
      </div>
    )
  }
);

interface QuestionContentProps {
  question: Question;
  onAnswer: (answer: Partial<Answer>) => void;
}

const typeIcons: Record<QuestionType, React.ReactNode> = {
  MCQ_SINGLE: <HelpCircle className="h-5 w-5" />,
  MCQ_MULTIPLE: <List className="h-5 w-5" />,
  CODING: <Code className="h-5 w-5" />,
  SQL: <Database className="h-5 w-5" />,
};

const typeLabels: Record<QuestionType, string> = {
  MCQ_SINGLE: "Single Choice",
  MCQ_MULTIPLE: "Multiple Choice",
  CODING: "Coding",
  SQL: "SQL Query",
};

export function QuestionContent({ question, onAnswer }: QuestionContentProps) {
  // PERFORMANCE: Use selector to only subscribe to this question's answer
  const existingAnswer = useTestStore((state) => state.answers[question.id]);
  const prevQuestionIdRef = useRef<string>(question.id);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);

  // MCQ Single state
  const [singleSelected, setSingleSelected] = useState<string>(
    existingAnswer?.selectedOptions?.[0] || ""
  );

  // MCQ Multiple state
  const [multipleSelected, setMultipleSelected] = useState<string[]>(
    existingAnswer?.selectedOptions || []
  );

  // Coding/SQL state (CRITICAL: Keep local to prevent re-render on every keystroke)
  const [code, setCode] = useState<string>(
    existingAnswer?.code || question.codeTemplate || question.sqlTemplate || ""
  );

  // P0 FIX: Sync local state when existingAnswer changes (handles async restore)
  // This fixes the bug where restored answers don't render on current question
  useEffect(() => {
    if (question.type === "MCQ_SINGLE") {
      setSingleSelected(existingAnswer?.selectedOptions?.[0] || "");
    } else if (question.type === "MCQ_MULTIPLE") {
      setMultipleSelected(existingAnswer?.selectedOptions || []);
    } else {
      setCode(existingAnswer?.code || question.codeTemplate || question.sqlTemplate || "");
    }
  }, [existingAnswer, question.type, question.codeTemplate, question.sqlTemplate]);

  // Update local state when question changes (only when question ID changes)
  useEffect(() => {
    if (prevQuestionIdRef.current !== question.id) {
      prevQuestionIdRef.current = question.id;

      // ACCESSIBILITY: Move focus to question heading when question changes
      // Helps screen reader users know they're on a new question
      setTimeout(() => {
        questionHeadingRef.current?.focus();
      }, 100); // Small delay to let animation complete
    }
  }, [question.id]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Handle single choice
  const handleSingleSelect = (value: string) => {
    setSingleSelected(value);
    onAnswer({ selectedOptions: [value] });
  };

  // Handle multiple choice
  const handleMultipleSelect = (optionId: string, checked: boolean) => {
    const newSelected = checked
      ? [...multipleSelected, optionId]
      : multipleSelected.filter((id) => id !== optionId);
    setMultipleSelected(newSelected);
    onAnswer({ selectedOptions: newSelected });
  };

  // Handle code change - OPTIMIZED: Debounce store updates
  // Local state updates immediately (no input lag), store updates debounced
  const handleCodeChange = (value: string | undefined) => {
    const newCode = value || "";
    
    // Update local state immediately (no lag in Monaco editor)
    setCode(newCode);
    
    // Debounce the store update (reduce re-renders and auto-save calls)
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      onAnswer({ code: newCode });
    }, 500); // 500ms debounce - good balance between responsiveness and performance
  };

  return (
    <Card className="shadow-sm" role="article" aria-label="Question content">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div 
              className="p-2 bg-primary/10 rounded-lg text-primary" 
              aria-hidden="true"
            >
              {typeIcons[question.type]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" aria-label={`Question type: ${typeLabels[question.type]}`}>
                  {typeLabels[question.type]}
                </Badge>
                <Badge variant="outline" aria-label={`Points: ${question.points}`}>
                  {question.points} points
                </Badge>
              </div>
            </div>
          </div>
        </div>
        <h2 
          ref={questionHeadingRef}
          className="mt-4 text-lg font-medium text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded"
          id={`question-${question.id}`}
          tabIndex={-1}
        >
          {question.text}
        </h2>
      </CardHeader>

      <CardContent>
        {question.type === "MCQ_SINGLE" && question.options && (
          <RadioGroup
            value={singleSelected}
            onValueChange={handleSingleSelect}
            className="space-y-3"
            aria-labelledby={`question-${question.id}`}
          >
            {question.options.map((option, index) => (
              <motion.div
                key={option.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div
                  className={`flex items-center space-x-3 p-4 rounded-lg border-2 transition-all cursor-pointer focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 ${
                    singleSelected === option.id
                      ? "border-primary bg-primary/5"
                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                  onClick={() => handleSingleSelect(option.id)}
                  role="presentation"
                >
                  <RadioGroupItem 
                    value={option.id} 
                    id={option.id}
                    aria-label={option.text}
                  />
                  <Label
                    htmlFor={option.id}
                    className="flex-1 cursor-pointer font-normal"
                  >
                    {option.text}
                  </Label>
                </div>
              </motion.div>
            ))}
          </RadioGroup>
        )}

        {question.type === "MCQ_MULTIPLE" && question.options && (
          <div 
            className="space-y-3" 
            role="group" 
            aria-labelledby={`question-${question.id}`}
          >
            {question.options.map((option, index) => (
              <motion.div
                key={option.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div
                  className={`flex items-center space-x-3 p-4 rounded-lg border-2 transition-all cursor-pointer focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 ${
                    multipleSelected.includes(option.id)
                      ? "border-primary bg-primary/5"
                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                  onClick={() =>
                    handleMultipleSelect(
                      option.id,
                      !multipleSelected.includes(option.id)
                    )
                  }
                  role="presentation"
                >
                  <Checkbox
                    id={option.id}
                    checked={multipleSelected.includes(option.id)}
                    onCheckedChange={(checked) =>
                      handleMultipleSelect(option.id, checked as boolean)
                    }
                    aria-label={option.text}
                  />
                  <Label
                    htmlFor={option.id}
                    className="flex-1 cursor-pointer font-normal"
                  >
                    {option.text}
                  </Label>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {(question.type === "CODING" || question.type === "SQL") && (
          <Tabs defaultValue="editor" className="w-full">
            <TabsList className="mb-4" aria-label="Code editor tabs">
              <TabsTrigger value="editor">Editor</TabsTrigger>
              <TabsTrigger value="instructions">Instructions</TabsTrigger>
            </TabsList>
            
            <TabsContent value="editor" className="mt-0" role="tabpanel">
              <div 
                className="border rounded-lg overflow-hidden" 
                role="region" 
                aria-label="Code editor"
              >
                <MonacoEditor
                  height="400px"
                  language={question.type === "SQL" ? "sql" : "python"}
                  value={code}
                  onChange={handleCodeChange}
                  theme="vs-light"
                  options={{
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    fontSize: 14,
                    lineNumbers: "on",
                    roundedSelection: false,
                    padding: { top: 16, bottom: 16 },
                    automaticLayout: true,
                    accessibilitySupport: "on",
                    ariaLabel: `Code editor for ${question.type === "SQL" ? "SQL" : "coding"} question`,
                  }}
                />
              </div>
              <p className="text-sm text-slate-500 mt-2" role="status" aria-live="polite">
                Your code is automatically saved as you type.
              </p>
            </TabsContent>
            
            <TabsContent value="instructions" className="mt-0" role="tabpanel">
              <div className="bg-slate-50 p-4 rounded-lg border">
                <h4 className="font-medium text-slate-900 mb-2">Instructions:</h4>
                <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
                  <li>Write clean, efficient code</li>
                  <li>Your solution will be evaluated for correctness</li>
                  <li>You can use the editor to test your code</li>
                  <li>Your answer is automatically saved</li>
                  <li>Use Tab to indent, Shift+Tab to outdent</li>
                  <li>Ctrl+/ (Cmd+/) for line comments</li>
                </ul>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
