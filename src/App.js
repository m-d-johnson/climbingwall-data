import React, { useEffect, useState } from "react";
import * as d3 from "d3";
import "./App.css";

function App() {
  const [walls, setWalls] = useState([]);

  useEffect(() => {
    fetch(
      "https://raw.githubusercontent.com/m-d-johnson/climbingwall-data/main/walls.json"
    )
      .then((response) => response.json())
      .then((data) => setWalls(data))
      .catch((error) => console.error("Error fetching the data:", error));
  }, []);

  useEffect(() => {
    if (walls.length > 0) {
      renderTable(walls);
    }
  }, [walls]);

  const renderTable = (data) => {
    const table = d3.select("#climbingWallsTable");
    const tbody = table.select("tbody");

    // Clear previous data
    tbody.selectAll("tr").remove();

    // Append rows
    const rows = tbody
      .selectAll("tr")
      .data(data)
      .enter()
      .append("tr")
      .style("background-color", (d, i) =>
        i % 3 === 0 ? "#ffcccb" : i % 3 === 1 ? "#ffffff" : "#add8e6"
      );

    // Append cells
    rows
      .selectAll("td")
      .data((d) => {
        const address = d.address || {};
        const location = d.location || {};
        const fullAddress = [
          address.street_address,
          address.locality,
          address.city,
          address.postcode,
        ]
          .filter(Boolean)
          .join(", ");
        const facilities = d.facilities
          ? Object.keys(d.facilities)
              .filter((key) => d.facilities[key])
              .join(", ")
          : "N/A";
        const typesOfClimbing = d.types_of_climbing
          ? Object.keys(d.types_of_climbing)
              .filter((key) => d.types_of_climbing[key])
              .join(", ")
          : "N/A";
        const contactDetails = d.contact_details
          ? [
              d.contact_details.telephone
                ? `<a href="tel:${d.contact_details.telephone}">📞</a>`
                : "N/A",
              d.contact_details.email
                ? `<a href="mailto:${d.contact_details.email}">✉️</a>`
                : "N/A",
              d.contact_details.website
                ? `<a href="${d.contact_details.website}" target="_blank">🌐</a>`
                : "N/A",
            ].join("<br>")
          : "N/A";
        const googleMapsUri = location.google_maps_uri
          ? `<a href="${location.google_maps_uri}" target="_blank">Google Maps</a>`
          : "N/A";
        const openingTimesTable = createOpeningTimesTable(
          d.opening_times || {}
        );
        const gearHireTable = createGearHireTable(d.equipment_hire || {});

        return [
          { value: d.name, type: "text" },
          { value: fullAddress, type: "text" },
          { value: address.postcode || "N/A", type: "text" },
          { value: location.latitude || "N/A", type: "hidden" },
          { value: location.longitude || "N/A", type: "hidden" },
          { value: googleMapsUri, type: "html" },
          { value: typesOfClimbing, type: "text" },
          { value: facilities, type: "text" },
          { value: contactDetails, type: "html" },
          { value: openingTimesTable, type: "html" },
          { value: gearHireTable, type: "html" },
        ];
      })
      .enter()
      .append("td")
      .html((d) => d.value)
      .attr("class", (d) => (d.type === "hidden" ? "hidden" : ""));
  };

  const createOpeningTimesTable = (openingTimes) => {
    const days = [
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ];
    let table =
      '<table class="sub-table"><thead><tr><th>Day</th><th>Open</th><th>Close</th></tr></thead><tbody>';
    days.forEach((day) => {
      if (openingTimes[day]) {
        table += `<tr>
          <td>${day.charAt(0).toUpperCase() + day.slice(1)}</td>
          <td>${openingTimes[day].open}</td>
          <td>${openingTimes[day].close}</td>
        </tr>`;
      }
    });
    table += "</tbody></table>";
    return table;
  };

  const createGearHireTable = (gearHire) => {
    let table =
      '<table class="sub-table"><thead><tr><th>Item</th><th>Available</th><th>Price</th></tr></thead><tbody>';
    Object.keys(gearHire).forEach((item) => {
      if (gearHire[item] !== null && typeof gearHire[item] !== "object") {
        table += `<tr>
          <td>${
            item.charAt(0).toUpperCase() + item.slice(1).replace("_", " ")
          }</td>
          <td>${gearHire[item] ? "Yes" : "No"}</td>
          <td>${
            gearHire[item + "_price"] !== undefined
              ? gearHire[item + "_price"]
              : "N/A"
          }</td>
        </tr>`;
      }
    });
    table += "</tbody></table>";
    return table;
  };

  return (
    <div className="App">
      <h1>Climbing Walls Data</h1>
      <table className="main-table" id="climbingWallsTable">
        <thead>
          <tr>
            <th>Name</th>
            <th>Address</th>
            <th>Postcode</th>
            <th className="hidden">Latitude</th>
            <th className="hidden">Longitude</th>
            <th>Google Maps</th>
            <th>Type of Climbing</th>
            <th>Facilities</th>
            <th>Contact Details</th>
            <th>Opening Times</th>
            <th>Gear Hire</th>
          </tr>
        </thead>
        <tbody>{/* Data will be inserted here */}</tbody>
      </table>
    </div>
  );
}

export default App;
