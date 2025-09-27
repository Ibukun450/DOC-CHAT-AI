import { adminDb } from "@/firebaseAdmin";
import PlaceholderDocument from "./PlaceholderDocument";
import { auth } from "@clerk/nextjs/server";
import Document from "./Document";

async function Documents() {
  auth().protect();

  const { userId } = await auth();

  if (!userId) {
    throw new Error("User not found");
  }

  try {
    // Add null check for adminDb
    if (!adminDb) {
      console.error("Firebase Admin DB not initialized");
      return (
        <div className="flex flex-wrap p-5 bg-gray-100 justify-center lg:justify-start rounded-sm gap-5 max-w-7xl mx-auto">
          <div className="text-red-500 p-4">Error: Database not initialized</div>
          <PlaceholderDocument />
        </div>
      );
    }

    const documentsSnapshot = await adminDb
      .collection("users")
      .doc(userId)
      .collection("files")
      .get();

    return (
      <div className="flex flex-wrap p-5 bg-gray-100 justify-center lg:justify-start rounded-sm gap-5 max-w-7xl mx-auto">
        {/* Map through the documents */}
        {documentsSnapshot.docs.length > 0 ? (
          documentsSnapshot.docs.map((doc) => {
            const { name, downloadUrl, size } = doc.data();

            return (
              <Document
                key={doc.id}
                id={doc.id}
                name={name}
                size={size}
                downloadUrl={downloadUrl}
              />
            );
          })
        ) : (
          <div className="text-gray-500 p-4 text-center w-full">
            No documents found. Upload your first document to get started!
          </div>
        )}

        <PlaceholderDocument />
      </div>
    );
  } catch (error) {
    console.error("Error fetching documents:", error);
    
    // Check if it's a Firestore API permission error
    if (error instanceof Error && error.message.includes('PERMISSION_DENIED')) {
      return (
        <div className="flex flex-wrap p-5 bg-gray-100 justify-center lg:justify-start rounded-sm gap-5 max-w-7xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-w-md">
            <h3 className="text-red-800 font-semibold mb-2">Firestore API Not Enabled</h3>
            <p className="text-red-600 text-sm mb-3">
              Cloud Firestore API needs to be enabled for your project.
            </p>
            <a 
              href="https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=chatwithpdf-8294e"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
            >
              Enable Firestore API
            </a>
          </div>
          <PlaceholderDocument />
        </div>
      );
    }

    // Check if it's a NOT_FOUND error (database not created)
    if (error instanceof Error && error.message.includes('NOT_FOUND')) {
      return (
        <div className="flex flex-wrap p-5 bg-gray-100 justify-center lg:justify-start rounded-sm gap-5 max-w-7xl mx-auto">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 max-w-md">
            <h3 className="text-yellow-800 font-semibold mb-2">Firestore Database Not Found</h3>
            <p className="text-yellow-600 text-sm mb-3">
              Your Firestore database has NOT been created yet.
            </p>
            <a 
              href="https://console.firebase.google.com/project/chatwithpdf-8294e/firestore"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-yellow-600 text-white px-3 py-1 rounded text-sm hover:bg-yellow-700"
            >
              Create Firestore Database
            </a>
          </div>
          <PlaceholderDocument />
        </div>
      );
    }

    // For now, if there are no documents, just show the placeholder
    return (
      <div className="flex flex-wrap p-5 bg-gray-100 justify-center lg:justify-start rounded-sm gap-5 max-w-7xl mx-auto">
        <PlaceholderDocument />
      </div>
    );
  }
}

export default Documents;