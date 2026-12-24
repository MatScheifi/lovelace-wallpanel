const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const source = fs.readFileSync(path.join(__dirname, "../wallpanel-src.js"), "utf8");
const start = source.indexOf("function getStatusText()", source.indexOf("const status = { scopes:"));
const end = source.indexOf("\n\t\t\ttry {", start);
assert.ok(start >= 0 && end > start);
const statusText = new Function(
	"language", "count", "query",
	`const elHass = { hass: { locale: { language } } };
	const status = { scopes: [], hits: count, queryIndex: query ? 0 : -1 };
	const queryChain = [query], urls = Array(count), now = new Date(2026, 0, 1);
	${source.slice(source.indexOf("const PHOTOPRISM_STATUS_TEXTS"), source.indexOf("function photoprismDateKey("))}
	${source.slice(start, end)}
	return getStatusText();`
);

for (const [language, library, day, days, picture, pictures, none] of [
	["de-AT", "Mediathek", "Tag", "Tage", "Bild", "Bilder", "Keine Bilder gefunden"],
	["en-US", "Library", "day", "days", "picture", "pictures", "No pictures found"]
]) {
	test(`PhotoPrism status uses the correct picture and day counts in ${language}`, () => {
		assert.ok(statusText(language, 1).startsWith(`${library} · 1 ${picture} ·`));
		assert.ok(statusText(language, 2).startsWith(`${library} · 2 ${pictures} ·`));
		assert.ok(statusText(language, 1, "{days:1}").includes(`±1 ${day} · 1 ${picture} ·`));
		assert.ok(statusText(language, 2, "{week}").includes(`±3 ${days} · 2 ${pictures} ·`));
		assert.ok(statusText(language, 0, "{days:0}").startsWith(none));
	});
}
