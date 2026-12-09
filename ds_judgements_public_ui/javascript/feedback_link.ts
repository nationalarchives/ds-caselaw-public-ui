const FEEDBACK_LINK_SELECTOR = "a[data-feedback-link]";
const MOBILE_MAX_WIDTH = 768;
const TABLET_MAX_WIDTH = 1024;

type DeviceClass = "mobile" | "tablet" | "desktop";

interface UserAgentData {
  readonly platform: string;
  readonly mobile: boolean;
}

type NavigatorWithUserAgentData = Navigator & {
  readonly userAgentData?: UserAgentData;
};

function getDeviceClass(width: number): DeviceClass {
  if (width <= MOBILE_MAX_WIDTH) return "mobile";
  if (width <= TABLET_MAX_WIDTH) return "tablet";
  return "desktop";
}

export function setupFeedbackLink(root: ParentNode = document): void {
  const link = root.querySelector<HTMLAnchorElement>(FEEDBACK_LINK_SELECTOR);
  const href = link?.getAttribute("href");
  if (!link || !href) return;

  const url = new URL(href, document.baseURI);
  const width = window.innerWidth || document.documentElement.clientWidth;
  const height = window.innerHeight || document.documentElement.clientHeight;
  const uaData = (navigator as NavigatorWithUserAgentData).userAgentData;

  if (uaData?.platform) {
    url.searchParams.set("device-platform", uaData.platform);
    url.searchParams.set("device-class", uaData.mobile ? "mobile" : "desktop");
  } else {
    url.searchParams.set("device-class", getDeviceClass(width));

    if (navigator.platform) {
      url.searchParams.set("device-platform", navigator.platform);
    }
  }

  url.searchParams.set("browser-width", String(width));
  url.searchParams.set("browser-height", String(height));

  link.href = url.toString();
}

document.addEventListener("DOMContentLoaded", () => {
  setupFeedbackLink();
});
