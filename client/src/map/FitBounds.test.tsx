import { render } from "@testing-library/react";
import type { GeoJsonObject } from "geojson";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FitBounds } from "./FitBounds";

const fakeMap = vi.hoisted(() => ({ fitBounds: vi.fn(), invalidateSize: vi.fn(), once: vi.fn(), off: vi.fn() }));
vi.mock("react-leaflet", () => ({ useMap: () => fakeMap }));

const line = (end: number): GeoJsonObject =>
  ({
    type: "Feature",
    properties: {},
    geometry: {
      type: "LineString",
      coordinates: [
        [0, 0],
        [end, end],
      ],
    },
  }) as GeoJsonObject;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("FitBounds", () => {
  it("fits the map to the data with padding and a maximum zoom", () => {
    render(<FitBounds data={line(10)} id="danube" />);

    expect(fakeMap.fitBounds).toHaveBeenCalledTimes(1);
    const [bounds, options] = fakeMap.fitBounds.mock.calls[0];
    expect(bounds.getNorth()).toBe(10);
    expect(bounds.getEast()).toBe(10);
    expect(bounds.getSouth()).toBe(0);
    expect(options).toEqual({ padding: [24, 24], maxZoom: 7, animate: false });
  });

  it("allows a higher maximum zoom when asked", () => {
    render(<FitBounds data={line(10)} id="baikal" maxZoom={11} />);

    expect(fakeMap.fitBounds.mock.calls[0][1]).toEqual({ padding: [24, 24], maxZoom: 11, animate: false });
  });

  it("fits again when the id changes", () => {
    const { rerender } = render(<FitBounds data={line(10)} id="danube" />);

    rerender(<FitBounds data={line(20)} id="rhine" />);

    expect(fakeMap.fitBounds).toHaveBeenCalledTimes(2);
    expect(fakeMap.fitBounds.mock.calls[1][0].getNorth()).toBe(20);
  });

  it("does not fit again when only the data object changes", () => {
    // Deliberate: the effect depends on `id` alone, so a new data object for the same river
    // does not move the map.
    const { rerender } = render(<FitBounds data={line(10)} id="danube" />);

    rerender(<FitBounds data={line(20)} id="danube" />);

    expect(fakeMap.fitBounds).toHaveBeenCalledTimes(1);
  });
});

describe("FitBounds with a refit key", () => {
  it("measures the map and fits again when the key changes", () => {
    const { rerender } = render(<FitBounds data={line(10)} id="danube" refitKey="false" />);
    expect(fakeMap.invalidateSize).not.toHaveBeenCalled();

    rerender(<FitBounds data={line(10)} id="danube" refitKey="true" />);

    expect(fakeMap.invalidateSize).toHaveBeenCalledTimes(1);
    expect(fakeMap.fitBounds).toHaveBeenCalledTimes(2);
    expect(fakeMap.invalidateSize.mock.invocationCallOrder[0]).toBeLessThan(
      fakeMap.fitBounds.mock.invocationCallOrder[1],
    );
  });

  it("fits once more at the next resize after the key changes, and stops waiting on unmount", () => {
    const { rerender, unmount } = render(<FitBounds data={line(10)} id="danube" refitKey="false" />);
    expect(fakeMap.once).not.toHaveBeenCalled();

    rerender(<FitBounds data={line(10)} id="danube" refitKey="true" />);
    const [event, refit] = fakeMap.once.mock.calls[0];
    expect(event).toBe("resize");
    refit();
    expect(fakeMap.fitBounds).toHaveBeenCalledTimes(3);

    unmount();
    expect(fakeMap.off).toHaveBeenCalledWith("resize", refit);
  });
});

describe("FitBounds with bounds", () => {
  it("uses the bounds rather than the data when both are given", () => {
    render(
      <FitBounds
        data={line(10)}
        bounds={[
          [1, 2],
          [3, 4],
        ]}
        id="france"
      />,
    );

    const [bounds, options] = fakeMap.fitBounds.mock.calls[0];
    expect(bounds).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(options).toEqual({ padding: [24, 24], maxZoom: 7, animate: false });
  });

  it("does nothing without bounds or data", () => {
    render(<FitBounds id="nothing" />);

    expect(fakeMap.fitBounds).not.toHaveBeenCalled();
  });
});
