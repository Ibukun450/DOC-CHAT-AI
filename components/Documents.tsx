import { adminDb } from "@/firebaseAdmin";
import PlaceholderDocument from "./PlaceholderDocument";
import { auth } from "@clerk/nextjs/server";
import Document from "./Document";
import { Suspense } from "react";
import { Loader2Icon } from "lucide-react";

// Loading component for better UX
function DocumentsLoading() {
  return (
    <div className="flex flex-wrap p-5 bg-gray-100 justify-center lg:justify-start rounded-sm gap-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-center w-full py-20">
        <div className="flex flex-col items-center gap-4">
          <Loader2Icon className="animate-spin h-12 w-12 text-indigo-600" />
          <p className="text-gray-600">Loading your documents...</p>
        </div>
      </div>
    </div>
  );
}

// Error component for better error handling
function DocumentsError({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div className="flex flex-wrap p-5 bg-gray-100 justify-center lg:justify-start rounded-sm gap-5 max-w-7xl mx-auto">
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
        <h3 className="text-red-800 font-semibold mb-2">Error Loading Documents</h3>
        <p className="text-red-600 text-sm mb-4">{error}</p>
        {retry && (
          <button 
            onClick={retry}
            className="bg-red-600 text-white px-4 py-2 rounded text-sm hover:bg-red-700 transition-colors"
          >
            Try Again
          </button>
        )}
      </div>
      <PlaceholderDocument />
    </div>
  );
}

async function DocumentsList() {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("User not found");
  }

  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout')), 10000);
    });

    // Add null check for adminDb
    if (!adminDb) {
      console.error("Firebase Admin DB not initialized");
      return (
        <DocumentsError error="Database not initialized. Please check your Firebase configuration." />
      );
    }

    const documentsPromise = adminDb
      .collection("users")
      .doc(userId)
      .collection("files")
      .orderBy("createdAt", "desc") // Show newest first
      .limit(50) // Limit for performance
      .get();

    // Race between timeout and actual request
    const documentsSnapshot = await Promise.race([documentsPromise, timeoutPromise]);

    const documents = documentsSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));

    if (documents.length === 0) {
      return (
        <div className="flex flex-wrap p-5 bg-gray-100 justify-center lg:justify-start rounded-sm gap-5 max-w-7xl mx-auto">
          <div className="text-center w-full py-20">
            <div className="bg-white rounded-lg shadow-sm p-8 max-w-md mx-auto">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">No Documents Yet</h3>
              <p className="text-gray-600 mb-4">
                Upload your first PDF document to start chatting with AI!
              </p>
              <div className="text-sm text-gray-500">
                Supported format: PDF files up to 50MB
              </div>
            </div>
          </div>
          <PlaceholderDocument />
        </div>
      );
    }

    return (
      <div className="flex flex-wrap p-5 bg-gray-100 justify-center lg:justify-start rounded-sm gap-5 max-w-7xl mx-auto">
        {documents.map((doc) => (
          <Document
            key={doc.id}
            id={doc.id}
            name={doc.name}
            size={doc.size}
            downloadUrl={doc.downloadUrl}
          />
        ))}
        <PlaceholderDocument />
      </div>
    );

  } catch (error) {
    console.error("Error fetching documents:", error);
    
    // Enhanced error handling
    if (error instanceof Error) {
      if (error.message === 'Request timeout') {
        return <DocumentsError error="Loading documents is taking too long. Please refresh the page." />;
      } else if (error.message.includes('PERMISSION_DENIED')) {
        return (
          <DocumentsError 
            error="Firestore API needs to be enabled for your project." 
          />
        );
      } else if (error.message.includes('NOT_FOUND')) {
        return (
          <DocumentsError 
            error="Firestore database not found. Please create your Firestore database." 
          />
        );
      } else if (error.message.includes('UNAUTHENTICATED')) {
        return <DocumentsError error="Authentication error. Please sign in again." />;
      }
    }

    return <DocumentsError error="Failed to load documents. Please try refreshing the page." />;
  }
}

async function Documents() {
  auth().protect();

  return (
    <Suspense fallback={<DocumentsLoading />}>
      <DocumentsList />
    </Suspense>
  );
}

export default Documents;