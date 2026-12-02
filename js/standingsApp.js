import { API_PRIVATE_KEY } from "./api.js";

const data = document.getElementById("data");
var sheet;
const colors = [];
const colorFinal = [];

async function getSpreadsheetValues(spreadsheetId, range, apiKey) {
  const encodedRange = encodeURIComponent(range);

  const url =
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodedRange}?key=${apiKey}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      const errorDetails = await response.json().catch(() => ({}));

      throw new Error(
        `${response.status}): ${errorDetails.error?.message || response.statusText}`
      );
    }

    const jsonData = await response.json();
    const values = jsonData.values ?? [];

    // console.log("Data retrieved:", values);
    sheet = values;
  } catch (error) {
    console.error("Failed to fetch spreadsheet data:", error.message);
    throw error;
  }
}

async function getSpreadsheetData(spreadsheetId, range, apiKey) {
  colors.length = 0;

  //get valid URI strings for searches 
  const encodedRange = encodeURIComponent(range);
  const fields = encodeURIComponent(
    "sheets.data.rowData.values.userEnteredFormat(backgroundColor,textFormat.foregroundColor)"
  );

  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?ranges=${encodedRange}&fields=${fields}&key=${apiKey}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Google Sheets API error: ${response.status} ${response.statusText}`);
    }

    const jsonData = await response.json();
    const rowData = jsonData.sheets?.[0]?.data?.[0]?.rowData ?? [];
    
    rowData.forEach((row) => {
        row.values?.forEach((cell) => {
          //format contains all relevant info for cell formatting
            const format = cell.userEnteredFormat ?? {};

            const bg = format.backgroundColor ?? {};
            const text = format.textFormat?.foregroundColor ?? {};

            //float to int/255-rgb format
            const toRGB = (color) => [
                Math.round((color.red ?? 0) * 255),
                Math.round((color.green ?? 0) * 255),
                Math.round((color.blue ?? 0) * 255),
            ];

            colors.push([
            "rgb(" + toRGB(bg).join() + ")",
            "rgb(" + toRGB(text).join() + ")",
            ]);
        });
    });

    var colorTemp = [];

    for (let i = 0; i < colors.length; i++) {
        if (i % 5 === 0){
          colorTemp.push(colors[i]);
        }

        if (colorTemp.length === 6) {
            colorFinal.push(colorTemp);
            colorTemp = [];
        }
    }

    console.log(sheet);
    return colorFinal;
  } catch (error) {
    console.error(error);
    return [];
  }
}

function displayStats() {
    data.innerHTML = "";

    //Six types of jersey to grab, iterate through all
    for (let group = 0; group < 6; group++) {

        let teams = [];

        // Collect teams from all spreadsheet rows
        sheet.forEach((row, rowIndex) => {
            const start = (group * 5);
            const finalEntries = row.slice(0, 1);
            const entries = row.slice(start + 1, start + 6);

            // Skip empty teams
            if (entries.every(value => value == null || String(value).trim() === "" )) {
              return;
            }

            for (let j = 0; j < entries.length; j++) {
              finalEntries.push(entries[j]);
            }

            // Get corresponding color
            const colorIndex = rowIndex * 30 + start;

            teams.push({
                finalEntries,
                background: colors[colorIndex]?.[0] ?? "transparent",
                color: colors[colorIndex]?.[1] ?? "#000"
            });
        });

        // Sort Priority:
        // 1. Rank (col 5)
        // 2. Wins (col 2)
        // 3. Games Left (col 6)

        // Sort by sixth column (Games Left), highest first
        teams.sort((a, b) => {
            return Number(b.finalEntries[5]) - Number(a.finalEntries[5]);
        });

        // Sort by second column (Wins), highest first
        teams.sort((a, b) => {
            return Number(b.finalEntries[1]) - Number(a.finalEntries[1]);
        });

        // Sort by fifth column (Rank), lowest first
        teams.sort((a, b) => {
            return Number(a.finalEntries[4]) - Number(b.finalEntries[4]);
        });

        // Build table
        switch (group) {
          case 0:
            var jerseyType = "Association";
            break;

          case 1:
            var jerseyType = "Icon";
            break;
        
          case 2:
            var jerseyType = "Statement";
            break;

          case 3:
            var jerseyType = "City";
            break;

          case 4:
            var jerseyType = "Classic";
            break;

          case 5:
            var jerseyType = "Specter";
            break;

          default:
            break;
        }

        let html = `<div class="tableCont"><h3>${jerseyType}</h3><table class='standingsTable'><thead><th class="label">Team</th><th class="label">W</th><th class="label">L</th><th class="label">Win%</th><th class="label">Rank</th><th class="label">GL</th></th></thead><tbody>`;

        teams.forEach(team => {
            html += `<tr style="background-color: ${team.background}; color: ${team.color};">`;

            team.finalEntries.forEach(value => {
                html += `<td>${value ?? ""}</td>`;
            });

            html += "</tr>";
        });

        html += "</tbody></table></div>";

        data.innerHTML += html;
    }
}

function changeTeams() {
  getSpreadsheetData("125NfCJlym_sgl7LG49j49EzqwPZJQeOB6p_3Kul83sk", "Standings!B4:AE33", API_PRIVATE_KEY)
      .then( () => {
        getSpreadsheetValues("125NfCJlym_sgl7LG49j49EzqwPZJQeOB6p_3Kul83sk", "Standings!A4:AE33", API_PRIVATE_KEY)
        .then( () => {
            displayStats();
        })
      });
}

changeTeams();
