"use client";

import { useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import {
  CheckCircleIcon,
  CircleArrowDown,
  HammerIcon,
  RocketIcon,
  SaveIcon,
  AlertCircle,
} from "lucide-react";
import useUpload, { StatusText } from "@/hooks/useUpload";
import { useRouter } from "next/navigation";
import useSubscription from "@/hooks/useSubscription";
import { useToast } from "./ui/use-toast";

function FileUploader() {
  const { progress, status, fileId, handleUpload, error } = useUpload();
  const { isOverFileLimit, filesLoading } = useSubscription();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (fileId) {
      toast({
        title: "Success!",
        description: "File uploaded and processed successfully!",
      });
      router.push(`/dashboard/files/${fileId}`);
    }
  }, [fileId, router, toast]);

  // Show error toast when upload fails
  useEffect(() => {
    if (error) {
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: error,
      });
    }
  }, [error, toast]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      
      if (!file) {
        toast({
          variant: "destructive",
          title: "No file selected",
          description: "Please select a PDF file to upload.",
        });
        return;
      }

      // File size check (50MB max)
      const maxSize = 50 * 1024 * 1024; // 50MB
      if (file.size > maxSize) {
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please select a file smaller than 50MB.",
        });
        return;
      }

      if (isOverFileLimit && !filesLoading) {
        toast({
          variant: "destructive",
          title: "Free Plan File Limit Reached",
          description:
            "You have reached the maximum number of files allowed for your account. Please upgrade to add more documents.",
        });
        return;
      }

      try {
        await handleUpload(file);
      } catch (error) {
        console.error("Upload error:", error);
        toast({
          variant: "destructive",
          title: "Upload failed",
          description: "Something went wrong during upload. Please try again.",
        });
      }
    },
    [handleUpload, isOverFileLimit, filesLoading, toast]
  );

  const statusIcons: {
    [key in StatusText]: JSX.Element;
  } = {
    [StatusText.UPLOADING]: (
      <RocketIcon className="h-20 w-20 text-indigo-600 animate-pulse" />
    ),
    [StatusText.UPLOADED]: (
      <CheckCircleIcon className="h-20 w-20 text-green-600" />
    ),
    [StatusText.SAVING]: <SaveIcon className="h-20 w-20 text-blue-600 animate-pulse" />,
    [StatusText.GENERATING]: (
      <HammerIcon className="h-20 w-20 text-indigo-600 animate-bounce" />
    ),
  };

  const { getRootProps, getInputProps, isDragActive, isFocused, isDragAccept, isDragReject } =
    useDropzone({
      onDrop,
      maxFiles: 1,
      accept: {
        "application/pdf": [".pdf"],
      },
      disabled: progress !== null && progress >= 0 && progress <= 100,
    });

  const uploadInProgress = progress !== null && progress >= 0 && progress <= 100;

  return (
    <div className="flex flex-col gap-4 items-center max-w-7xl mx-auto">
      {/* Upload Progress */}
      {uploadInProgress && (
        <div className="mt-32 flex flex-col justify-center items-center gap-5">
          <div
            className={`radial-progress bg-indigo-300 text-white border-indigo-600 border-4 ${
              progress === 100 && "hidden"
            }`}
            role="progressbar"
            style={{
              // @ts-ignore
              "--value": progress,
              "--size": "12rem",
              "--thickness": "1.3rem",
            }}
          >
            {progress} %
          </div>

          {/* Status Icon */}
          {status && statusIcons[status]}

          {/* Status Text */}
          <p className="text-indigo-600 animate-pulse font-medium">
            {status}
          </p>

          {/* Progress Details */}
          <div className="text-center max-w-md">
            <div className="text-sm text-gray-600">
              {progress < 100 ? (
                <span>Uploading your PDF...</span>
              ) : (
                <span>Processing document for AI chat...</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !uploadInProgress && (
        <div className="mt-10 flex flex-col items-center gap-4 max-w-md">
          <AlertCircle className="h-20 w-20 text-red-500" />
          <div className="text-center">
            <h3 className="text-lg font-semibold text-red-800">Upload Failed</h3>
            <p className="text-red-600 mt-2">{error}</p>
          </div>
        </div>
      )}

      {/* File Drop Zone */}
      {!uploadInProgress && (
        <div
          {...getRootProps()}
          className={`p-10 border-2 border-dashed mt-10 w-[90%] rounded-lg h-96 flex items-center justify-center transition-all duration-300 cursor-pointer
            ${isDragActive || isFocused || isDragAccept 
              ? "border-indigo-600 bg-indigo-50" 
              : "border-gray-300"
            }
            ${isDragReject ? "border-red-500 bg-red-50" : ""}
            ${isOverFileLimit ? "opacity-50 cursor-not-allowed" : "hover:border-indigo-500 hover:bg-indigo-50"}
          `}
        >
          <input {...getInputProps()} />

          <div className="flex flex-col items-center justify-center text-center">
            {isDragActive ? (
              <>
                <RocketIcon className="h-20 w-20 animate-bounce text-indigo-600" />
                <p className="text-indigo-600 font-medium">Drop the PDF here!</p>
              </>
            ) : isDragReject ? (
              <>
                <AlertCircle className="h-20 w-20 text-red-500" />
                <p className="text-red-500">Only PDF files are allowed</p>
              </>
            ) : isOverFileLimit ? (
              <>
                <AlertCircle className="h-20 w-20 text-orange-500" />
                <p className="text-orange-500 font-medium">File limit reached</p>
                <p className="text-sm text-gray-600 mt-2">
                  Upgrade to upload more documents
                </p>
              </>
            ) : (
              <>
                <CircleArrowDown className="h-20 w-20 animate-bounce text-indigo-600" />
                <p className="text-indigo-600 font-medium">
                  Drag & drop your PDF here, or click to select
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Maximum file size: 50MB
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default FileUploader;