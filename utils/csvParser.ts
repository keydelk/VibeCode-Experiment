
import { Assignment, CostCategory, EstimateLineItem } from "../types";

export function parseEstimateCSV(content: string): Partial<Assignment> {
  const lines = content.split('\n');
  const estimates: EstimateLineItem[] = [];
  let currentCategory = CostCategory.OTHER;

  // Simple extraction for the sample provided
  let assigneeName = "Unknown";
  let homeCountry = "Unknown";
  let hostCountry = "Unknown";
  let currency = "USD";

  lines.forEach(line => {
    const cols = line.split(',').map(c => c.replace(/"/g, '').trim());
    
    // Header Parsing
    if (cols[0]?.includes("Assignee Name:")) assigneeName = cols[4] || "Unknown";
    if (cols[10]?.includes("Home Country:")) homeCountry = cols[11] || "Unknown";
    if (cols[10]?.includes("Host Country:")) hostCountry = cols[11] || "Unknown";
    if (cols[10]?.includes("Report Currency:")) currency = cols[11] || "USD";

    // Category Switching
    if (line.includes("Base Compensation")) currentCategory = CostCategory.BASE_COMPENSATION;
    else if (line.includes("Allowances")) currentCategory = CostCategory.ALLOWANCES;
    else if (line.includes("Relocation")) currentCategory = CostCategory.RELOCATION;
    else if (line.includes("Tax Costs")) currentCategory = CostCategory.TAX_COSTS;

    // Line Item Detection (Look for rows with amounts in the "Total" column, roughly col 7-8)
    // The format is messy, so we look for lines that have a name and then numeric looking strings later
    const name = cols[0];
    const totalAmountStr = cols[7]; // Looking at the CSV, Total seems to be around index 7
    
    if (name && totalAmountStr && !isNaN(parseFloat(totalAmountStr.replace(/,/g, ''))) && !name.includes("Total")) {
      estimates.push({
        category: currentCategory,
        name: name,
        estimatedAmount: Math.abs(parseFloat(totalAmountStr.replace(/,/g, ''))),
        actualAmount: 0
      });
    }
  });

  return {
    assigneeName,
    homeCountry,
    hostCountry,
    currency,
    estimates
  };
}
