import { XMLBuilder, XMLParser, XMLValidator } from "fast-xml-parser";

function validate(input: string) {
  if (input.length > 100_000)
    throw new Error("Use 100,000 characters or fewer.");
  if (/<!DOCTYPE|<!ENTITY/i.test(input))
    throw new Error("Document types and custom entities are unsupported.");
  const valid = XMLValidator.validate(input);
  if (valid !== true) throw new Error(`Invalid XML: ${valid.err.msg}`);
}
/** Converts XML with attributes prefixed by @_, text under #text, and scalar text preserved. */
export function xmlToJson(input: string): string {
  validate(input);
  const parser = new XMLParser({
    ignoreAttributes: false,
    trimValues: false,
    parseTagValue: false,
    parseAttributeValue: false,
  });
  return JSON.stringify(parser.parse(input), null, 2);
}
/** Generates one root element; rejects invalid keys instead of emitting invalid markup. */
export function jsonToXml(input: string): string {
  const value: unknown = JSON.parse(input);
  function check(value: unknown, depth = 0): void {
    if (depth > 100) throw new Error("Document is too deeply nested.");
    if (Array.isArray(value)) {
      value.forEach((child) => check(child, depth + 1));
      return;
    }
    if (value && typeof value === "object")
      for (const [key, child] of Object.entries(value)) {
        if (
          !/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(key) &&
          !/^@_[A-Za-z_][A-Za-z0-9_.-]*$/.test(key) &&
          key !== "#text"
        )
          throw new Error(
            "JSON keys must be XML names, @_attributes, or #text.",
          );
        check(child, depth + 1);
      }
  }
  check(value);
  const builder = new XMLBuilder({ ignoreAttributes: false, format: true });
  const output = builder.build({ root: value });
  validate(output);
  return output;
}
/** Parses and serializes ordered XML nodes, retaining comments, attributes and CDATA. */
export function formatXml(input: string): string {
  validate(input);
  const options = {
    ignoreAttributes: false,
    preserveOrder: true,
    trimValues: false,
    parseTagValue: false,
    commentPropName: "#comment",
    cdataPropName: "#cdata",
  };
  return new XMLBuilder({ ...options, format: false }).build(
    new XMLParser(options).parse(input),
  );
}
