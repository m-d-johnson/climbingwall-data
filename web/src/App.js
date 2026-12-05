import React, { useEffect, useState } from "react";
import { renderTable } from "./wallTable";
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
