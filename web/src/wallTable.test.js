import {
  buildCells,
  createGearHireTable,
  createOpeningTimesTable,
  renderTable,
  rowBackground,
} from "./wallTable";

// A synthetic wall shaped like the records in walls.json.
const wall = (overrides = {}) => ({
  name: "Test Wall",
  address: {
    street_address: "1 Example Street",
    locality: "Exampleton",
    city: "London",
    postcode: "AB1 2CD",
  },
  location: {
    latitude: "51.5",
    longitude: "-0.1",
    google_maps_uri: "https://maps.example.test/wall",
  },
  facilities: { parking: true, cafe: "", gear_shop: null, cycle_storage: "Yes" },
  opening_times: {
    opening_hours_vary_during_school_holidays: false,
    monday: { open: "10:00", close: "22:00" },
  },
  contact_details: {
    telephone: "01234 567890",
    email: "hello@example.test",
    website: "https://example.test",
  },
  types_of_climbing: { bouldering: true, top_rope: false, lead: true },
  equipment_hire: { shoes: true, shoes_price: 3.5 },
  ...overrides,
});

// Parse an HTML fragment so assertions can look at cells, not string layout.
const parse = (html) => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div;
};
const bodyRows = (html) =>
  [...parse(html).querySelectorAll("tbody tr")].map((tr) =>
    [...tr.querySelectorAll("td")].map((td) => td.textContent.trim())
  );

describe("rowBackground", () => {
  test("cycles pink, white, blue", () => {
    expect([0, 1, 2, 3, 4, 5].map(rowBackground)).toEqual([
      "#ffcccb",
      "#ffffff",
      "#add8e6",
      "#ffcccb",
      "#ffffff",
      "#add8e6",
    ]);
  });
});

describe("createOpeningTimesTable", () => {
  test("lists days Monday to Sunday whatever the key order", () => {
    // Keys in reverse order, so every adjacent pair of days is checked.
    const html = createOpeningTimesTable({
      sunday: { open: "09:00", close: "18:00" },
      saturday: { open: "09:00", close: "20:00" },
      friday: { open: "10:00", close: "21:00" },
      thursday: { open: "10:00", close: "22:00" },
      wednesday: { open: "06:30", close: "23:00" },
      tuesday: { open: "10:00", close: "22:00" },
      monday: { open: "10:00", close: "22:00" },
    });

    expect(bodyRows(html)).toEqual([
      ["Monday", "10:00", "22:00"],
      ["Tuesday", "10:00", "22:00"],
      ["Wednesday", "06:30", "23:00"],
      ["Thursday", "10:00", "22:00"],
      ["Friday", "10:00", "21:00"],
      ["Saturday", "09:00", "20:00"],
      ["Sunday", "09:00", "18:00"],
    ]);
  });

  test("skips days with no entry", () => {
    const html = createOpeningTimesTable({
      monday: { open: "10:00", close: "22:00" },
      tuesday: null,
      sunday: { open: "09:00", close: "18:00" },
    });

    expect(bodyRows(html)).toEqual([
      ["Monday", "10:00", "22:00"],
      ["Sunday", "09:00", "18:00"],
    ]);
  });

  test("ignores keys that are not days", () => {
    const html = createOpeningTimesTable({
      opening_hours_vary_during_school_holidays: true,
      friday: { open: "12:00", close: "21:00", peak_hours_start: "17:00" },
    });

    expect(bodyRows(html)).toEqual([["Friday", "12:00", "21:00"]]);
  });

  test("has headers and no rows when there are no times", () => {
    const table = parse(createOpeningTimesTable({})).querySelector("table");

    expect(table.className).toBe("sub-table");
    expect([...table.querySelectorAll("th")].map((th) => th.textContent)).toEqual(
      ["Day", "Open", "Close"]
    );
    expect(table.querySelectorAll("tbody tr")).toHaveLength(0);
  });
});

describe("createGearHireTable", () => {
  test("shows each item's availability and price", () => {
    const html = createGearHireTable({
      harness: false,
      harness_price: 0,
      shoes: true,
      shoes_price: 3.5,
    });

    expect(bodyRows(html)).toEqual([
      ["Harness", "No", "0"],
      ["Shoes", "Yes", "3.5"],
    ]);
  });

  test("skips unknown (null) items and object values", () => {
    const html = createGearHireTable({
      harness: null,
      harness_price: 0,
      rope: { length: 60 },
      chalk_bag: true,
    });

    expect(bodyRows(html)).toEqual([["Chalk bag", "Yes", "N/A"]]);
  });

  test("turns the first underscore of an item name into a space", () => {
    const html = createGearHireTable({
      belay_device: true,
      belay_device_price: 2,
      auto_belay_device: true,
    });

    expect(bodyRows(html).map((row) => row[0])).toEqual([
      "Belay device",
      "Auto belay_device",
    ]);
  });
});

describe("buildCells", () => {
  test("builds the eleven columns for a complete record", () => {
    const cells = buildCells(wall());

    expect(cells.map((c) => c.type)).toEqual([
      "text",
      "text",
      "text",
      "hidden",
      "hidden",
      "html",
      "text",
      "text",
      "html",
      "html",
      "html",
    ]);
    expect(cells.slice(0, 5).map((c) => c.value)).toEqual([
      "Test Wall",
      "1 Example Street, Exampleton, London, AB1 2CD",
      "AB1 2CD",
      "51.5",
      "-0.1",
    ]);
    expect(cells[6].value).toBe("bouldering, lead");
    // Only truthy facilities are listed: "" and null are dropped.
    expect(cells[7].value).toBe("parking, cycle_storage");
  });

  test("links to Google Maps and the contact methods", () => {
    const cells = buildCells(wall());

    const maps = parse(cells[5].value).querySelector("a");
    expect(maps.getAttribute("href")).toBe("https://maps.example.test/wall");
    expect(maps.getAttribute("target")).toBe("_blank");
    expect(maps.textContent).toBe("Google Maps");

    const links = [...parse(cells[8].value).querySelectorAll("a")].map((a) =>
      a.getAttribute("href")
    );
    expect(links).toEqual([
      "tel:01234 567890",
      "mailto:hello@example.test",
      "https://example.test",
    ]);
  });

  test("marks each missing contact method N/A", () => {
    const cells = buildCells(
      wall({ contact_details: { telephone: "", email: "a@example.test" } })
    );

    expect(cells[8].value.split("<br>")).toEqual([
      "N/A",
      '<a href="mailto:a@example.test">✉️</a>',
      "N/A",
    ]);
  });

  test("leaves blank address parts out of the full address", () => {
    const cells = buildCells(
      wall({
        address: { street_address: "2 Road", locality: "", city: "Leeds", postcode: "" },
      })
    );

    expect(cells[1].value).toBe("2 Road, Leeds");
    expect(cells[2].value).toBe("N/A");
  });

  test("shows only the website link when phone and email are missing", () => {
    const cells = buildCells(
      wall({ contact_details: { website: "https://example.test" } })
    );

    expect(cells[8].value.split("<br>")).toEqual([
      "N/A",
      "N/A",
      '<a href="https://example.test" target="_blank">🌐</a>',
    ]);
  });

  test("falls back to N/A or empty tables when sections are missing", () => {
    const cells = buildCells({ name: "Bare" });

    expect(cells.map((c) => c.value).slice(0, 9)).toEqual([
      "Bare",
      "",
      "N/A",
      "N/A",
      "N/A",
      "N/A",
      "N/A",
      "N/A",
      "N/A",
    ]);
    expect(bodyRows(cells[9].value)).toEqual([]);
    expect(bodyRows(cells[10].value)).toEqual([]);
  });

  test("uses the empty string for coordinates as N/A", () => {
    const cells = buildCells(
      wall({ location: { latitude: "", longitude: "", google_maps_uri: "" } })
    );

    expect(cells[3].value).toBe("N/A");
    expect(cells[4].value).toBe("N/A");
    expect(cells[5].value).toBe("N/A");
  });
});

describe("renderTable", () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<table id="climbingWallsTable"><thead></thead><tbody></tbody></table>';
  });

  // Only the main table's rows, not those of the nested sub-tables.
  const rows = () => [
    ...document.querySelector("#climbingWallsTable > tbody").children,
  ];

  test("adds one row per wall with alternating colours", () => {
    renderTable([wall({ name: "A" }), wall({ name: "B" }), wall({ name: "C" })]);

    expect(rows().map((tr) => tr.cells[0].textContent)).toEqual(["A", "B", "C"]);
    expect(rows().map((tr) => tr.style.backgroundColor)).toEqual([
      "rgb(255, 204, 203)",
      "rgb(255, 255, 255)",
      "rgb(173, 216, 230)",
    ]);
  });

  test("renders html cells as markup and hides the coordinates", () => {
    renderTable([wall()]);

    const cells = [...rows()[0].cells];
    expect(cells).toHaveLength(11);
    expect(cells.map((td) => td.className)).toEqual([
      "",
      "",
      "",
      "hidden",
      "hidden",
      "",
      "",
      "",
      "",
      "",
      "",
    ]);
    expect(cells[5].querySelector("a").textContent).toBe("Google Maps");
    expect(cells[9].querySelector("table.sub-table")).not.toBeNull();
    expect(cells[10].textContent).toContain("Shoes");
  });

  test("replaces the rows from a previous render", () => {
    renderTable([wall({ name: "Old 1" }), wall({ name: "Old 2" })]);
    renderTable([wall({ name: "New" })]);

    expect(rows().map((tr) => tr.cells[0].textContent)).toEqual(["New"]);
  });
});
