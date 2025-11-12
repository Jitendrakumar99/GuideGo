import 'dotenv/config';

export default {
  expo: {
    name: "Tourism App",
    slug: "tourism-app",
    version: "1.0.0",
    extra: {
      firebaseApiKey: process.env.FIREBASE_API_KEY,
      firebaseAuthDomain: process.env.FIREBASE_AUTH_DOMAIN,
      firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
      firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      firebaseMessagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
      firebaseAppId: process.env.FIREBASE_APP_ID,
      backend_url: process.env.backend_url,
      GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY,
      API_BASE_URL: process.env.API_BASE_URL,
      eas: {
        projectId: "19ae1ef1-6905-4613-a225-02b165c0a424"
      }
    }
  }
};
