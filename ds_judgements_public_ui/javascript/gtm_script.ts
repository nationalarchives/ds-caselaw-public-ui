declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

const dataLayer = window.dataLayer ?? [];
window.dataLayer = dataLayer;
dataLayer.push({
  "gtm.start": Date.now(),
  event: "gtm.js",
});

const firstScript = document.getElementsByTagName("script")[0];
const gtmScript = document.createElement("script");
gtmScript.async = true;
gtmScript.src = "https://www.googletagmanager.com/gtm.js?id=GTM-MMVM4CJ";
firstScript.parentNode?.insertBefore(gtmScript, firstScript);

export {};
