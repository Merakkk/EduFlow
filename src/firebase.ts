import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import studioAppletConfig from '../firebase-applet-config.json';

const isStudioPreview =
  typeof window !== 'undefined' &&
  (window.location.hostname.includes('ais-dev-') ||
    window.location.hostname.includes('ais-pre-') ||
    window.location.hostname.includes('googleusercontent.com'));

const env = import.meta.env;

const config = {
  projectId:
    env.VITE_FIREBASE_PROJECT_ID || (isStudioPreview ? studioAppletConfig.projectId : ''),
  appId: env.VITE_FIREBASE_APP_ID || (isStudioPreview ? studioAppletConfig.appId : ''),
  apiKey: env.VITE_FIREBASE_API_KEY || (isStudioPreview ? studioAppletConfig.apiKey : ''),
  authDomain:
    env.VITE_FIREBASE_AUTH_DOMAIN || (isStudioPreview ? studioAppletConfig.authDomain : ''),
  firestoreDatabaseId:
    env.VITE_FIREBASE_FIRESTORE_DATABASE_ID ||
    (isStudioPreview ? studioAppletConfig.firestoreDatabaseId : '(default)'),
  storageBucket:
    env.VITE_FIREBASE_STORAGE_BUCKET || (isStudioPreview ? studioAppletConfig.storageBucket : ''),
  messagingSenderId:
    env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    (isStudioPreview ? studioAppletConfig.messagingSenderId : ''),
};

export const isFirebaseConfigured = Boolean(
  config.apiKey && config.projectId && config.appId && config.authDomain,
);

let app: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(config);
  dbInstance = getFirestore(app, config.firestoreDatabaseId || '(default)');
  authInstance = getAuth(app);
}

export const db = dbInstance;
export const auth = authInstance;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
) {
  const user = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
