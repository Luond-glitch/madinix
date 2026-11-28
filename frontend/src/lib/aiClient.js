// The browser talks straight to the Cloudflare Worker. Nothing goes through Firebase.
// Set the Worker's address in frontend/.env:  VITE_AI_PROXY_URL=https://<your-worker>.workers.dev

// 1. Read the environment variable, clean up spaces, and provide your Worker URL as a fallback.
const ENV_URL = import.meta.env.VITE_AI_PROXY_URL ? String(import.meta.env.VITE_AI_PROXY_URL).trim() : "";
const FALLBACK_URL = "https://nexmine-ai-proxy.nexmine-company.workers.dev";

// 2. Use the ENV URL if it exists, otherwise use the fallback. Then remove any trailing slashes.
const BASE = (ENV_URL || FALLBACK_URL).replace(/\/+$/, "");

const NOT_REACHED = "Cannot reach the AI service. Check your internet connection, that VITE_AI_PROXY_URL in frontend/.env is the correct Worker address (then restart npm run dev), that the Worker is deployed, and that the site's security policy in index.html allows https://*.workers.dev.";

export async function askAi({ message, history, language, role }) {
  if (!BASE) throw new Error("The AI address is not set. Add VITE_AI_PROXY_URL=https://<your-worker>.workers.dev to frontend/.env, then restart.");
  
  let res;
  try {
    // Added a console log so you can verify the exact URL being called
    console.log("Attempting to fetch from:", BASE);

    res = await fetch(BASE, { 
      method: "POST", 
      headers: { 
        "Content-Type": "application/json",
        "Accept": "application/json"
      }, 
      body: JSON.stringify({ message, history, language, role }) 
    });
  } catch (error) { 
    // This logs the ACTUAL browser error (e.g., CORS block, CSP block) to the console
    console.error("Network/Fetch Error Details:", error);
    throw new Error(NOT_REACHED); 
  }
  
  const data = await res.json().catch(() => ({}));
  
  if (!res.ok) {
    // Now displays the specific HTTP status code (e.g., 500, 404) if the Worker returns an error
    throw new Error(data.error || `The AI service returned an error (${res.status}). Try again.`);
  }
  
  return data;
}

export async function aiHealth() {   // used by the admin "Test AI providers" button
  if (!BASE) throw new Error("VITE_AI_PROXY_URL is not set.");
  
  try { 
    console.log("Checking AI Health at:", `${BASE}/health`);
    const res = await fetch(`${BASE}/health`); 
    if (!res.ok) throw new Error("Health check failed");
    return await res.json(); 
  } catch (error) { 
    console.error("Health Check Error Details:", error);
    throw new Error(NOT_REACHED); 
  }
}