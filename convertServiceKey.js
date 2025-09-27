const fs = require("fs");

// Load your raw service account JSON
const serviceKey = require("./service-key.json");

// Fix private_key by replacing real newlines with escaped \n
serviceKey.private_key = serviceKey.private_key.replace(/\n/g, "\\n");

// Print out the result for .env.local
console.log("✅ Copy this into your .env.local:\n");
console.log(`FIREBASE_SERVICE_ACCOUNT_KEY=${JSON.stringify(serviceKey)}`);
console.log(`FIREBASE_STORAGE_BUCKET=${serviceKey.project_id}.appspot.com`);
