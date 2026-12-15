import openregisterLocationPicker from "govuk-country-and-territory-autocomplete";

const LOCATION_SELECT_SELECTOR = "select.location-autocomplete";
const LOCATION_DATA_URL =
  "/static/js/location-autocomplete-canonical-list.json";

export function setupLocationPickers(root: ParentNode = document): void {
  root
    .querySelectorAll<HTMLSelectElement>(LOCATION_SELECT_SELECTOR)
    .forEach((selectElement) => {
      openregisterLocationPicker({
        selectElement,
        url: LOCATION_DATA_URL,
      });
    });
}

setupLocationPickers();
