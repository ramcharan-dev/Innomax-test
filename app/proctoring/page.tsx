"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Camera, Mic, Monitor, CheckCircle, XCircle, AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/store/authStore";

interface PermissionStatus {
  camera: "pending" | "granted" | "denied";
  microphone: "pending" | "granted" | "denied";
}

export default function ProctoringPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const [permissions, setPermissions] = useState<PermissionStatus>({
    camera: "pending",
    microphone: "pending",
  });
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  const requestPermissions = async () => {
    setIsChecking(true);
    setError(null);

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      setStream(mediaStream);
      setPermissions({
        camera: "granted",
        microphone: "granted",
      });

      // Display video preview
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Permission error:", err);
      setPermissions({
        camera: "denied",
        microphone: "denied",
      });
      setError(
        "Camera and microphone access is required to proceed with the test. " +
        "Please allow access and try again."
      );
    } finally {
      setIsChecking(false);
    }
  };

  const handleProceed = () => {
    // Stop the preview stream
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    router.push("/test");
  };

  const allGranted = permissions.camera === "granted" && permissions.microphone === "granted";

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl"
      >
        <Card className="shadow-lg">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-slate-900">
              Proctoring Setup
            </CardTitle>
            <CardDescription>
              We need to verify your camera and microphone before starting the test.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Video Preview */}
            <div className="relative bg-slate-900 rounded-lg overflow-hidden aspect-video">
              {permissions.camera === "granted" ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400">
                  <div className="text-center">
                    <Camera className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p>Camera preview will appear here</p>
                  </div>
                </div>
              )}
              
              {/* Status Overlay */}
              <div className="absolute top-4 right-4 flex gap-2">
                <Badge
                  variant={permissions.camera === "granted" ? "success" : "secondary"}
                  className="flex items-center gap-1"
                >
                  {permissions.camera === "granted" ? (
                    <CheckCircle className="h-3 w-3" />
                  ) : permissions.camera === "denied" ? (
                    <XCircle className="h-3 w-3" />
                  ) : null}
                  Camera
                </Badge>
                <Badge
                  variant={permissions.microphone === "granted" ? "success" : "secondary"}
                  className="flex items-center gap-1"
                >
                  {permissions.microphone === "granted" ? (
                    <CheckCircle className="h-3 w-3" />
                  ) : permissions.microphone === "denied" ? (
                    <XCircle className="h-3 w-3" />
                  ) : null}
                  Microphone
                </Badge>
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                <Monitor className="h-5 w-5" />
                Why do we need these permissions?
              </h3>
              <ul className="text-sm text-blue-800 space-y-2">
                <li className="flex items-start gap-2">
                  <Camera className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Camera:</strong> To ensure test integrity and prevent
                    unauthorized assistance during the assessment.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Mic className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Microphone:</strong> To monitor for any suspicious
                    background activity.
                  </span>
                </li>
              </ul>
            </div>

            {/* Privacy Notice */}
            <div className="bg-slate-100 rounded-lg p-4 text-sm text-slate-600">
              <p className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-600" />
                <span>
                  Your privacy is important to us. Video and audio are only used
                  for proctoring purposes during the test and are not stored
                  permanently.
                </span>
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-800">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              {!allGranted ? (
                <Button
                  onClick={requestPermissions}
                  className="flex-1"
                  disabled={isChecking}
                >
                  {isChecking ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Checking permissions...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Camera className="h-4 w-4" />
                      Enable Camera & Microphone
                    </span>
                  )}
                </Button>
              ) : (
                <Button
                  onClick={handleProceed}
                  className="flex-1"
                  variant="default"
                >
                  <span className="flex items-center gap-2">
                    Proceed to Test
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Button>
              )}
            </div>

            {/* Permission Status */}
            {permissions.camera !== "pending" && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Camera Permission</span>
                  <span
                    className={
                      permissions.camera === "granted"
                        ? "text-green-600"
                        : "text-red-600"
                    }
                  >
                    {permissions.camera === "granted" ? "Granted" : "Denied"}
                  </span>
                </div>
                <Progress
                  value={permissions.camera === "granted" ? 100 : 0}
                  className={
                    permissions.camera === "granted"
                      ? "bg-green-100"
                      : "bg-red-100"
                  }
                />
                <div className="flex justify-between text-sm">
                  <span>Microphone Permission</span>
                  <span
                    className={
                      permissions.microphone === "granted"
                        ? "text-green-600"
                        : "text-red-600"
                    }
                  >
                    {permissions.microphone === "granted" ? "Granted" : "Denied"}
                  </span>
                </div>
                <Progress
                  value={permissions.microphone === "granted" ? 100 : 0}
                  className={
                    permissions.microphone === "granted"
                      ? "bg-green-100"
                      : "bg-red-100"
                  }
                />
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
