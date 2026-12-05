import { describe, it, expect, vi } from "vitest";
import {
  encodeJSON,
  isNotStreamableJSONFamily,
  isStreamableJSONFamily,
  isSupportedRawFormat,
  RecordsJSONFormats,
  SingleDocumentJSONFormats,
  StreamableFormats,
  StreamableJSONFormats,
  SupportedJSONFormats,
  SupportedRawFormats,
  validateStreamFormat,
} from "../../src/data_formatter";
import type { DataFormat } from "../../src/data_formatter";

const NotStreamableJSONFormats = [
  ...SingleDocumentJSONFormats,
  ...RecordsJSONFormats,
];

describe("data formatter", () => {
  describe("fixed classification of well-known formats", () => {
    it.each(["JSONEachRow", "JSONCompactEachRowWithNames"] as const)(
      "%s is streamable JSON family",
      (format) => {
        expect(isStreamableJSONFamily(format)).toBe(true);
        expect(isNotStreamableJSONFamily(format)).toBe(false);
        expect(isSupportedRawFormat(format)).toBe(false);
      },
    );

    it.each(["JSON", "JSONObjectEachRow"] as const)(
      "%s is not streamable JSON",
      (format) => {
        expect(isNotStreamableJSONFamily(format)).toBe(true);
        expect(isStreamableJSONFamily(format)).toBe(false);
        expect(isSupportedRawFormat(format)).toBe(false);
      },
    );

    it.each(["CSV", "Parquet"] as const)(
      "%s is a raw format and not JSON family",
      (format) => {
        expect(isSupportedRawFormat(format)).toBe(true);
        expect(isStreamableJSONFamily(format)).toBe(false);
        expect(isNotStreamableJSONFamily(format)).toBe(false);
      },
    );
  });

  describe("isStreamableJSONFamily / isNotStreamableJSONFamily", () => {
    it.each(StreamableJSONFormats)(
      "%s is streamable JSON family and not 'not streamable'",
      (format) => {
        expect(isStreamableJSONFamily(format)).toBe(true);
        expect(isNotStreamableJSONFamily(format)).toBe(false);
      },
    );

    it.each(NotStreamableJSONFormats)(
      "%s is not streamable and not streamable JSON family",
      (format) => {
        expect(isNotStreamableJSONFamily(format)).toBe(true);
        expect(isStreamableJSONFamily(format)).toBe(false);
      },
    );

    it.each(SupportedRawFormats)(
      "%s is neither streamable JSON family nor not streamable JSON family",
      (format) => {
        expect(isStreamableJSONFamily(format)).toBe(false);
        expect(isNotStreamableJSONFamily(format)).toBe(false);
      },
    );
  });

  describe("isSupportedRawFormat", () => {
    it.each(SupportedRawFormats)("%s is a raw format", (format) => {
      expect(isSupportedRawFormat(format)).toBe(true);
    });

    it.each(SupportedJSONFormats)("%s is not a raw format", (format) => {
      expect(isSupportedRawFormat(format)).toBe(false);
    });
  });

  describe("validateStreamFormat", () => {
    it.each(StreamableFormats)("returns true for %s", (format) => {
      expect(validateStreamFormat(format)).toBe(true);
    });

    it.each(NotStreamableJSONFormats)("throws for %s", (format) => {
      expect(() => validateStreamFormat(format)).toThrow(
        new Error(
          `${format} format is not streamable. Streamable formats: ${StreamableFormats.join(",")}`,
        ),
      );
    });

    it("throws for an unknown format", () => {
      expect(() => validateStreamFormat("NotAFormat")).toThrow(
        new Error(
          `NotAFormat format is not streamable. Streamable formats: ${StreamableFormats.join(",")}`,
        ),
      );
    });
  });

  describe("encodeJSON", () => {
    it.each(SupportedJSONFormats)(
      "calls the stringify function and appends a newline for %s",
      (format) => {
        const value = { foo: "bar" };
        const stringify = vi.fn().mockReturnValue('{"foo":"bar"}');
        expect(encodeJSON(value, format, stringify)).toBe('{"foo":"bar"}\n');
        expect(stringify).toHaveBeenCalledTimes(1);
        expect(stringify).toHaveBeenCalledWith(value);
      },
    );

    it.each(SupportedRawFormats)("throws for the raw format %s", (format) => {
      const stringify = vi.fn();
      expect(() => encodeJSON({}, format, stringify)).toThrow(
        new Error(
          `The client does not support JSON encoding in [${format}] format.`,
        ),
      );
      expect(stringify).not.toHaveBeenCalled();
    });

    it("throws for an unknown format", () => {
      // SAFETY: not sound by an earlier check; the test passes an unknown
      // format on purpose, to exercise the error path.
      const unknownFormat = "NotAFormat" as DataFormat;
      expect(() => encodeJSON({}, unknownFormat, JSON.stringify)).toThrow(
        new Error(
          "The client does not support JSON encoding in [NotAFormat] format.",
        ),
      );
    });
  });
});
