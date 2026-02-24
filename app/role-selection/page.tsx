"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertTriangle, Clock, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { useAuthStore } from "@/store/authStore";
import { useTestStore } from "@/store/testStore";
import { useTimerStore } from "@/store/timerStore";
import * as api from "@/services/api";
import { Role } from "@/types";

const AVAILABLE_ROLES = [
  { id: "python", name: "Python", description: "Python Developer Assessment", duration: 60 },
  { id: "javascript", name: "JavaScript", description: "JavaScript Developer Assessment", duration: 60 },
  { id: "react", name: "React", description: "React Developer Assessment", duration: 60 },
  { id: "java", name: "Java", description: "Java Developer Assessment", duration: 60 },
  { id: "sql", name: "SQL", description: "SQL Developer Assessment", duration: 45 },
];

export default function RoleSelectionPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const { initializeTest } = useTestStore();
  const { initializeTimers } = useTimerStore();
  
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  const handleRoleSelect = (roleId: string) => {
    setSelectedRoleId(roleId);
    const role = AVAILABLE_ROLES.find((r) => r.id === roleId);
    if (role) {
      setSelectedRole({
        ...role,
        sections: [], // Will be populated from API
      } as Role);
    }
    setError(null);
  };

  const handleContinue = () => {
    if (!selectedRoleId) {
      setError("Please select a role to continue");
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirm = async () => {
    setIsLoading(true);
    setShowConfirmDialog(false);

    try {
      const response = await api.getRoleQuestions(selectedRoleId);
      
      if (response.success && response.role) {
        // Initialize test store
        initializeTest(response.role);
        
        // Initialize timers
        initializeTimers(
          response.role.duration,
          response.role.sections.map((s) => ({ id: s.id, duration: s.duration }))
        );
        
        // Navigate to proctoring
        router.push("/proctoring");
      } else {
        setError(response.error || "Failed to load questions");
        setIsLoading(false);
      }
    } catch {
      setError("An unexpected error occurred");
      setIsLoading(false);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <Card className="shadow-lg">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-slate-900">
              Select Your Role
            </CardTitle>
            <CardDescription>
              Welcome{user?.name ? `, ${user.name}` : ""}. Choose the assessment
              role that matches your expertise.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Assessment Role</label>
              <Select
                value={selectedRoleId}
                onValueChange={handleRoleSelect}
                disabled={isLoading}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a role..." />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_ROLES.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{role.name}</span>
                        <Badge variant="secondary" className="ml-2">
                          <Clock className="h-3 w-3 mr-1" />
                          {role.duration} min
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
            </div>

            {selectedRole && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-slate-100 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900">
                    {selectedRole.name}
                  </h3>
                  <Badge variant="outline">
                    <Clock className="h-3 w-3 mr-1" />
                    {selectedRole.duration} minutes
                  </Badge>
                </div>
                <p className="text-sm text-slate-600">
                  {selectedRole.description}
                </p>
                <div className="text-sm text-slate-500">
                  <p className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    Multiple choice questions
                  </p>
                  <p className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    Coding challenges
                  </p>
                  <p className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    SQL queries
                  </p>
                </div>
              </motion.div>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-800">
                <p className="font-medium">Important:</p>
                <p>
                  Once you select a role and proceed, you cannot change it. The
                  test will start immediately after proctoring setup.
                </p>
              </div>
            </div>

            <Button
              onClick={handleContinue}
              className="w-full"
              disabled={!selectedRoleId || isLoading}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Loading...
                </span>
              ) : (
                "Continue"
              )}
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Role Selection</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm text-muted-foreground">
                <div>
                  You have selected <strong>{selectedRole?.name}</strong> assessment.
                  This action cannot be undone.
                </div>
                <div>
                  The test duration is <strong>{selectedRole?.duration} minutes</strong>.
                  Once started, the timer cannot be paused.
                </div>
                <div>
                  Are you sure you want to proceed?
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm}>
              Yes, Proceed
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
