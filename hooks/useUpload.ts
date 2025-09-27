"use client";

import { generateEmbeddings } from "@/actions/generateEmbeddings";
import { db, storage } from "@/firebase";
import { useUser } from "@clerk/nextjs";
import { doc, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { v4 as uuidv4 } from "uuid";

export enum StatusText {
  UPLOADING = "Uploading file...",
  UPLOADED = "File uploaded successfully",
  SAVING = "Saving file to database...",
  GENERATING = "Generating AI Embeddings, This will only take a few seconds...",
}

export type Status = StatusText[keyof StatusText];

function useUpload() {
  const [progress, setProgress] = useState<number | null>(null);
  const [fileId, setFileId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { user } = useUser();
  const router = useRouter();

  const resetState = () => {
    setProgress(null);
    setFileId(null);
    setStatus(null);
    setError(null);
  };

  const handleUpload = async (file: File) => {
    if (!file || !user) {
      setError("No file selected or user not authenticated");
      return;
    }

    // Reset previous state
    resetState();

    try {
      console.log("Starting upload process...");
      const fileIdToUploadTo = uuidv4();

      // Check if Firebase is properly initialized
      if (!storage) {
        throw new Error("Firebase storage not initialized");
      }

      const storageRef = ref(
        storage,
        `users/${user.id}/files/${fileIdToUploadTo}`
      );

      console.log("Created storage reference:", storageRef.fullPath);

      const uploadTask = uploadBytesResumable(storageRef, file);

      return new Promise((resolve, reject) => {
        uploadTask.on(
          "state_changed",
          (snapshot) => {
            const percent = Math.round(
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100
            );
            console.log(`Upload progress: ${percent}%`);
            setStatus(StatusText.UPLOADING);
            setProgress(percent);
          },
          (uploadError) => {
            console.error("Upload error:", uploadError);
            let errorMessage = "Upload failed. ";
            
            switch (uploadError.code) {
              case 'storage/unauthorized':
                errorMessage += "You don't have permission to upload files.";
                break;
              case 'storage/canceled':
                errorMessage += "Upload was cancelled.";
                break;
              case 'storage/quota-exceeded':
                errorMessage += "Storage quota exceeded.";
                break;
              case 'storage/invalid-format':
                errorMessage += "Invalid file format.";
                break;
              case 'storage/no-default-bucket':
                errorMessage += "No default bucket found. Check Firebase config.";
                break;
              default:
                errorMessage += uploadError.message;
            }
            
            setError(errorMessage);
            setProgress(null);
            setStatus(null);
            reject(uploadError);
          },
          async () => {
            try {
              console.log("Upload completed, getting download URL...");
              setStatus(StatusText.UPLOADED);

              const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
              console.log("Download URL obtained:", downloadUrl);

              setStatus(StatusText.SAVING);
              
              // Save to Firestore
              await setDoc(doc(db, "users", user.id, "files", fileIdToUploadTo), {
                name: file.name,
                size: file.size,
                type: file.type,
                downloadUrl: downloadUrl,
                ref: uploadTask.snapshot.ref.fullPath,
                createdAt: new Date(),
              });

              console.log("Document saved to Firestore");

              setStatus(StatusText.GENERATING);
              
              // Generate embeddings
              try {
                await generateEmbeddings(fileIdToUploadTo);
                console.log("Embeddings generated successfully");
              } catch (embeddingError) {
                console.error("Embedding generation failed:", embeddingError);
                // Don't fail the entire upload if embeddings fail
                // User can still view the document
              }

              setFileId(fileIdToUploadTo);
              setProgress(100);
              resolve(fileIdToUploadTo);
              
            } catch (processingError) {
              console.error("Post-upload processing error:", processingError);
              setError("Upload completed but processing failed: " + processingError);
              reject(processingError);
            }
          }
        );
      });

    } catch (error) {
      console.error("Upload initialization error:", error);
      setError("Failed to start upload: " + error);
      setProgress(null);
      setStatus(null);
    }
  };

  return { 
    progress, 
    status, 
    fileId, 
    error, 
    handleUpload, 
    resetState 
  };
}

export default useUpload;