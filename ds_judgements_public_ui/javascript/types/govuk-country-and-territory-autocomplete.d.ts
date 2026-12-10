declare module "govuk-country-and-territory-autocomplete" {
  export interface LocationPickerOptions {
    selectElement: HTMLSelectElement;
    url: string;
  }

  export default function openregisterLocationPicker(
    options: LocationPickerOptions,
  ): void;
}
