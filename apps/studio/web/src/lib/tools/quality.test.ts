import { describe, expect, it } from "vitest";
import { convertStructured, formatJson } from "./structured-data";
import { formatSql } from "./sql-format";
import { convertIP, parseCIDR, expandRange } from "./ipv4";
import { convertBase } from "./integer-base";
import { obfuscateString, textToUnicode, unicodeToText } from "./text-encoding";
import { evaluateMath } from "./math-expression";
import { wifiPayload } from "./qr";
import { jsonDiff, textDiff } from "./diff-data";
import { xmlToJson, jsonToXml, formatXml } from "./xml-data";

import { dockerRunToCompose } from "./docker-compose";
import { matchRegex } from "./regex-matching";

describe("tool correctness boundaries", () => {
  it("preserves the Docker image, quoted values, repeated flags and command", () => {
    const compose = JSON.parse(
      convertStructured(
        dockerRunToCompose(
          'docker run -e "GREETING=hello world" -p 80:80 -p 443:443 nginx echo hello',
        ),
        "yaml",
        "json",
      ),
    );
    expect(compose.services.app).toEqual({
      image: "nginx",
      environment: ["GREETING=hello world"],
      ports: ["80:80", "443:443"],
      command: ["echo", "hello"],
    });
    expect(() =>
      dockerRunToCompose("docker run --unknown value nginx"),
    ).toThrow("Unsupported");
  });
  it("does not report capture groups as separate regex matches", () => {
    expect(matchRegex("(a)(b)", "ab", "").matches).toEqual(["ab"]);
    expect(matchRegex("", "ab", "g").matches).toEqual(["", "", ""]);
    expect(() => matchRegex("[", "a", "")).toThrow();
  });
  it("preserves YAML lists, nested objects and multiline strings", () => {
    expect(
      JSON.parse(
        convertStructured(
          "items:\n  - one\n  - two\ninfo:\n  count: 2\ntext: |\n  hello\n  world\n",
          "yaml",
          "json",
        ),
      ),
    ).toEqual({
      items: ["one", "two"],
      info: { count: 2 },
      text: "hello\nworld\n",
    });
  });
  it("rejects duplicate keys and alias expansion", () => {
    expect(() => convertStructured("a: 1\na: 2", "yaml", "json")).toThrow();
  });
  it("round trips TOML tables and arrays", () => {
    const source = { name: 'a"b', tags: ["x", "y"], config: { enabled: true } };
    expect(
      JSON.parse(
        convertStructured(
          convertStructured(JSON.stringify(source), "json", "toml"),
          "toml",
          "json",
        ),
      ),
    ).toEqual(source);
  });
  it("rejects unsupported TOML values and unsafe integers", () => {
    expect(() => convertStructured('{"a":null}', "json", "toml")).toThrow();
    expect(() => formatJson('{"n":9007199254740993}')).toThrow("safe integer");
  });
  it("does not modify SQL literals", () => {
    expect(formatSql("select 'from home' as label")).toContain("'from home'");
  });
  it("keeps IPv4 numbers unsigned", () => {
    expect(convertIP("192.168.1.1")?.decimal).toBe(3232235777);
  });
  it("validates octets and prefixes", () => {
    expect(convertIP("1.2.3.4.5")).toBeNull();
    expect(convertIP("1.2.3.1.5")).toBeNull();
    expect(convertIP("1.2.3.-1")).toBeNull();
    expect(parseCIDR("1.2.3.4/abc")).toBeNull();
  });
  it("handles /0, /31 and /32 correctly", () => {
    expect(parseCIDR("10.1.2.3/0")).toMatchObject({
      network: "0.0.0.0",
      subnetMask: "0.0.0.0",
      broadcast: "255.255.255.255",
    });
    expect(parseCIDR("10.0.0.0/31")).toMatchObject({
      firstHost: "10.0.0.0",
      lastHost: "10.0.0.1",
      hostCount: 2,
    });
    expect(parseCIDR("10.0.0.1/32")).toMatchObject({
      firstHost: "10.0.0.1",
      lastHost: "10.0.0.1",
      hostCount: 1,
    });
  });
  it("rejects Docker expansion rather than inventing literal values", () => {
    expect(() =>
      dockerRunToCompose('docker run -e "KEY=$SECRET" nginx'),
    ).toThrow();
  });
  it("finds a CIDR covering both range endpoints", () => {
    expect(expandRange("192.168.0.255", "192.168.1.0")?.cidr).toBe(
      "192.168.0.0/23",
    );
  });
  it("converts exact large integers and rejects partial input", () => {
    expect(convertBase("9007199254740993", 10, 16)).toBe("20000000000001");
    expect(() => convertBase("12x", 10, 2)).toThrow();
    expect(() => convertBase("102", 2, 10)).toThrow();
  });
  it("never exposes the full value for a zero suffix", () => {
    expect(obfuscateString("secret", 2, 0)).toBe("se****");
    expect(obfuscateString("abc", 2, 2)).toBe("***");
  });
  it("preserves astral Unicode and rejects surrogate code points", () => {
    expect(textToUnicode("🚀")).toBe("U+1F680");
    expect(unicodeToText("U+1F680")).toBe("🚀");
    expect(() => unicodeToText("U+D800")).toThrow();
  });
  it("evaluates arithmetic without executing JavaScript", () => {
    expect(evaluateMath("sqrt(16) + pow(2, 3)").result).toBe(12);
    expect(evaluateMath("2 + 3 * 4").result).toBe(14);
    expect(evaluateMath("2^3^2").result).toBe(512);
    expect(evaluateMath("globalThis.alert(1)").error).toBeTruthy();
    expect(evaluateMath("1/0").error).toBeTruthy();
  });
  it("escapes Wi-Fi fields and removes open-network passwords", () => {
    expect(wifiPayload("a;b", "x:y", "WPA", false)).toContain(
      "S:a\\;b;P:x\\:y;",
    );
    expect(wifiPayload("open", "secret", "nopass", false)).not.toContain(
      "secret",
    );
  });
  it("handles a line insertion without rewriting the rest", () => {
    expect(textDiff("a\nb\n", "a\nx\nb\n")).toBe("  a\n+ x\n  b");
  });
  it("compares root scalars and arrays", () => {
    expect(jsonDiff("null", "1")).toContain("null → 1");
    expect(jsonDiff("[1]", "[1,2]")).toContain("+ /1: 2");
  });
  it("preserves XML text and rejects invalid generated names", () => {
    expect(
      JSON.parse(xmlToJson('<root a="x&amp;y">one &lt; two</root>')).root,
    ).toEqual({ "#text": "one < two", "@_a": "x&y" });
    expect(() => jsonToXml('{"bad key":1}')).toThrow();
    expect(formatXml("<p>a <b>b</b> c</p>")).toBe("<p>a <b>b</b> c</p>");
  });
});
