import type { GoogleUserProfile } from "../types/studydraw";

const STORAGE_KEY_USER = "studydraw_google_user";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              expires_in?: number;
              error?: string;
            }) => void;
          }) => {
            requestAccessToken: (options?: { prompt?: string }) => void;
          };
        };
      };
    };
  }
}

// Load Google Identity Services SDK script dynamically if not present
export const loadGoogleIdentityScript = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      return resolve();
    }
    if (window.google?.accounts?.oauth2) {
      return resolve();
    }
    const existingScript = document.getElementById("google-gsi-client");
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve());
      existingScript.addEventListener("error", (e) => reject(e));
      return;
    }
    const script = document.createElement("script");
    script.id = "google-gsi-client";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = (e) => reject(new Error("Failed to load Google Identity Services: " + e));
    document.body.appendChild(script);
  });
};

export const getStoredGoogleUser = (): GoogleUserProfile | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.error("Failed to parse stored Google user:", err);
    return null;
  }
};

export const saveStoredGoogleUser = (user: GoogleUserProfile | null) => {
  if (user) {
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEY_USER);
  }
};

export const signInWithGoogleDrive = async (): Promise<GoogleUserProfile> => {
  if (!GOOGLE_CLIENT_ID) {
    throw new Error(
      "Missing Google Client ID. Please configure VITE_GOOGLE_CLIENT_ID in your .env file."
    );
  }

  await loadGoogleIdentityScript();

  return new Promise((resolve, reject) => {
    try {
      const client = window.google?.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope:
          "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email",
        callback: async (response) => {
          if (response.error) {
            reject(new Error(response.error));
            return;
          }
          if (!response.access_token) {
            reject(new Error("No access token returned from Google Sign-In."));
            return;
          }

          try {
            // Fetch User Profile info
            const userRes = await fetch(
              "https://www.googleapis.com/oauth2/v2/userinfo",
              {
                headers: { Authorization: `Bearer ${response.access_token}` },
              }
            );
            const userData = await userRes.json();

            const profile: GoogleUserProfile = {
              id: userData.id,
              email: userData.email,
              name: userData.name || userData.email,
              picture: userData.picture,
              accessToken: response.access_token,
              expiresAt: Date.now() + (response.expires_in || 3500) * 1000,
            };

            saveStoredGoogleUser(profile);
            resolve(profile);
          } catch (err: any) {
            reject(new Error("Failed to fetch user profile: " + err.message));
          }
        },
      });

      if (!client) {
        throw new Error("Google Identity Token Client failed to initialize.");
      }

      client.requestAccessToken({ prompt: "consent" });
    } catch (err: any) {
      reject(err);
    }
  });
};

export const signOutGoogle = () => {
  const user = getStoredGoogleUser();
  if (user?.accessToken && window.google?.accounts?.oauth2) {
    try {
      // @ts-ignore
      window.google.accounts.oauth2.revoke(user.accessToken, () => {});
    } catch (e) {
      // Ignore revoke errors
    }
  }
  saveStoredGoogleUser(null);
};
