import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import openregisterLocationPicker from "govuk-country-and-territory-autocomplete";

import { setupLocationPickers } from "./location_picker";

jest.mock("govuk-country-and-territory-autocomplete", () => ({
  __esModule: true,
  default: jest.fn(),
}));

const locationPickerMock = jest.mocked(openregisterLocationPicker);

beforeEach(() => {
  document.body.innerHTML = "";
  locationPickerMock.mockClear();
});

describe("setupLocationPickers", () => {
  it("does nothing when there are no location selects", () => {
    setupLocationPickers();

    expect(locationPickerMock).not.toHaveBeenCalled();
  });

  it("enhances a location select with the configured data URL", () => {
    document.body.innerHTML =
      '<select class="location-autocomplete"><option>United Kingdom</option></select>';
    const select = document.querySelector<HTMLSelectElement>("select")!;

    setupLocationPickers();

    expect(locationPickerMock).toHaveBeenCalledTimes(1);
    const [options] = locationPickerMock.mock.calls[0];
    expect(options.selectElement).toBe(select);
    expect(options.url).toBe(
      "/static/js/location-autocomplete-canonical-list.json",
    );
  });

  it("enhances every matching select", () => {
    document.body.innerHTML = `
      <select class="location-autocomplete"></select>
      <select class="location-autocomplete"></select>
    `;
    const selects = document.querySelectorAll<HTMLSelectElement>("select");

    setupLocationPickers();

    expect(locationPickerMock).toHaveBeenCalledTimes(2);
    expect(locationPickerMock.mock.calls[0][0].selectElement).toBe(selects[0]);
    expect(locationPickerMock.mock.calls[1][0].selectElement).toBe(selects[1]);
  });

  it("ignores non-select elements with the location class", () => {
    document.body.innerHTML = '<div class="location-autocomplete"></div>';

    setupLocationPickers();

    expect(locationPickerMock).not.toHaveBeenCalled();
  });

  it("only enhances selects within the supplied root", () => {
    document.body.innerHTML =
      '<select class="location-autocomplete" id="document-select"></select>';
    const root = document.createElement("div");
    root.innerHTML =
      '<select class="location-autocomplete" id="root-select"></select>';

    setupLocationPickers(root);

    expect(locationPickerMock).toHaveBeenCalledTimes(1);
    expect(locationPickerMock.mock.calls[0][0].selectElement.id).toBe(
      "root-select",
    );
  });
});
