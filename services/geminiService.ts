
import { GoogleGenAI, Type } from "@google/genai";
import { EstimateLineItem, MappingResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function matchInvoiceItemToEstimate(
  invoiceItemName: string,
  estimates: EstimateLineItem[]
): Promise<MappingResponse> {
  const estimateOptions = estimates.map(e => e.name).join(", ");
  
  const prompt = `
    In Global Mobility, an invoice item may have a different name than the original cost estimate report.
    Given the invoice item name: "${invoiceItemName}"
    
    Which of the following estimate line items is the best match?
    Possible Estimate Names: [${estimateOptions}]
    
    If no match is found, return the most similar category or "None".
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchedEstimateName: {
              type: Type.STRING,
              description: 'The exact name of the matched estimate line item from the provided list.',
            },
            confidence: {
              type: Type.NUMBER,
              description: 'A confidence score between 0 and 1.',
            },
            reasoning: {
              type: Type.STRING,
              description: 'Brief reason why this match was chosen.',
            },
          },
          propertyOrdering: ["matchedEstimateName", "confidence", "reasoning"],
          required: ["matchedEstimateName", "confidence", "reasoning"]
        },
      },
    });

    const result = JSON.parse(response.text.trim());
    return result;
  } catch (error) {
    console.error("Gemini matching failed", error);
    return {
      matchedEstimateName: "None",
      confidence: 0,
      reasoning: "Error in AI processing."
    };
  }
}
