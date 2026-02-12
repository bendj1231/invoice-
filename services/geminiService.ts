
import { GoogleGenAI, Type } from "@google/genai";

// Initialize the Google GenAI client following strict guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateInvoiceDraft = async (prompt: string) => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Generate a structured layout for an invoice based on this description: "${prompt}". 
    Return a list of elements with types (text, image, table), x/y coordinates (0-100), and content.
    For tables, provide a list of items with description, quantity, and price.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          elements: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                x: { type: Type.NUMBER },
                y: { type: Type.NUMBER },
                content: { type: Type.STRING },
                style: {
                  type: Type.OBJECT,
                  properties: {
                    fontSize: { type: Type.NUMBER },
                    fontWeight: { type: Type.STRING },
                    textAlign: { type: Type.STRING }
                  }
                },
                tableData: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      description: { type: Type.STRING },
                      quantity: { type: Type.NUMBER },
                      price: { type: Type.NUMBER }
                    }
                  }
                }
              },
              required: ["type", "x", "y"]
            }
          }
        },
        required: ["elements"]
      }
    }
  });

  // Access the .text property directly and parse the JSON.
  return JSON.parse(response.text?.trim() || '{"elements": []}');
};

export const improveText = async (text: string) => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Improve the professional tone of this invoice text: "${text}". Return only the improved text.`,
  });
  // Access the .text property directly as a string.
  return response.text?.trim() || text;
};
