"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle, Clock, AlertTriangle, Home, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/store/authStore";
import { useTestStore } from "@/store/testStore";
import { useTimerStore } from "@/store/timerStore";

export default function CompletedPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, logout } = useAuthStore();
  const { clearTest } = useTestStore();
  const { clearTimerState } = useTimerStore();

  const reason = searchParams.get("reason");

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  const handleLogout = () => {
    clearTest();
    clearTimerState();
    logout();
    router.push("/login");
  };

  const getCompletionMessage = () => {
    switch (reason) {
      case "timeout":
        return {
          icon: <Clock className="h-16 w-16 text-amber-500" />,
          title: "Time's Up!",
          description:
            "Your test has been automatically submitted as the time limit was reached.",
          variant: "warning" as const,
        };
      case "violation":
        return {
          icon: <AlertTriangle className="h-16 w-16 text-red-500" />,
          title: "Test Terminated",
          description:
            "Your test has been terminated due to multiple violations of the test policies.",
          variant: "destructive" as const,
        };
      default:
        return {
          icon: <CheckCircle className="h-16 w-16 text-green-500" />,
          title: "Test Completed Successfully",
          description:
            "Thank you for completing the assessment. Your responses have been recorded.",
          variant: "success" as const,
        };
    }
  };

  const message = getCompletionMessage();

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <Card className="shadow-lg text-center">
          <CardHeader className="space-y-4">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="mx-auto"
            >
              {message.icon}
            </motion.div>
            <CardTitle className="text-2xl font-bold text-slate-900">
              {message.title}
            </CardTitle>
            <CardDescription className="text-base">
              {message.description}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Badge
              variant={
                message.variant === "success"
                  ? "success"
                  : message.variant === "warning"
                  ? "warning"
                  : "destructive"
              }
              className="text-sm px-4 py-1"
            >
              {reason === "timeout"
                ? "Auto-Submitted"
                : reason === "violation"
                ? "Terminated"
                : "Submitted Successfully"}
            </Badge>

            <div className="bg-slate-50 rounded-lg p-4 text-left space-y-3">
              <h3 className="font-medium text-slate-900">What happens next?</h3>
              <ul className="text-sm text-slate-600 space-y-2">
                <li className="flex items-start gap-2">
                  <FileText className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>Your answers will be reviewed by our team</span>
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>Results will be available within 5-7 business days</span>
                </li>
                <li className="flex items-start gap-2">
                  <Home className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>You will receive an email notification</span>
                </li>
              </ul>
            </div>

            <div className="flex gap-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => router.push("/")}
              >
                <Home className="h-4 w-4 mr-2" />
                Home
              </Button>
              <Button
                variant="default"
                className="flex-1"
                onClick={handleLogout}
              >
                Logout
              </Button>
            </div>

            {reason === "violation" && (
              <p className="text-xs text-slate-500">
                If you believe this was an error, please contact our support team
                with your test ID.
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
