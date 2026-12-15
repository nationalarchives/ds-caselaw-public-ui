export function setupDocumentNavigation(root: ParentNode = document): void {
  const navigation = root.querySelector<HTMLElement>("#js-document-navigation");
  const startSentinel = root.querySelector<HTMLElement>(
    "[data-document-navigation-start]",
  );
  const endSentinel = root.querySelector<HTMLElement>(
    "[data-document-navigation-end]",
  );
  const documentBody = root.querySelector<HTMLElement>("[data-document-body]");

  if (!navigation || !startSentinel || !endSentinel || !documentBody) return;

  navigation.classList.add("autohide");

  const pageScrolls = documentBody.scrollHeight > window.innerHeight;

  const manageClass = (intersecting: boolean): void => {
    if (!pageScrolls) return;

    if (intersecting) {
      navigation.classList.remove("show");
    } else {
      navigation.classList.add("show");
    }
  };

  const intersectionHandler: IntersectionObserverCallback = (entries) => {
    const isAnyIntersecting = entries.some((entry) => entry.isIntersecting);
    manageClass(isAnyIntersecting);
  };

  const observer = new IntersectionObserver(intersectionHandler, {
    root: null,
    rootMargin: "0px",
  });

  observer.observe(startSentinel);
  observer.observe(endSentinel);
}

document.addEventListener("DOMContentLoaded", () => {
  setupDocumentNavigation();
});
