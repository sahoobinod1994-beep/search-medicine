import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { SearchResult } from '../types';

// Initialize the Gemini API client
// The API key is guaranteed to be available in process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Searches for medicine details using Google Search Grounding for accuracy.
 * Model: gemini-2.5-flash
 */
export const searchMedicine = async (query: string): Promise<SearchResult> => {
  try {
    const prompt = `
      You are a smart medical assistant like 1mg or Apollo Pharmacy.
      User Query: "${query}"

      **STEP 1: CHECK FOR TYPOS**
      If the medicine name "${query}" looks misspelled, ambiguous, or incomplete (e.g., "Dolo 655", "Pcm", "Corcin"), return strictly a raw JSON array of 3-5 likely intended medicine names. 
      Example Output for typo: ["Dolo 650", "Dolo 500", "Calpol 650"]
      DO NOT include any Markdown formatting or extra text if it is a typo. Just the JSON array.

      **STEP 2: IF VALID, GENERATE REPORT**
      If the query is valid, provide a structured Markdown report as follows:

      **Important:** Try to find a clear, public image URL of the medicine packaging from the search results and include it at the very top of the response using this format: ![Medicine Image](IMAGE_URL). If no image is found, omit this.

      ### 🧬 Composition & Manufacturer
      * **Manufacturer:** [Company Name]
      * **Composition:** [Active Ingredients/Salts]

      ### 💊 Usage & Benefits
      [Concise explanation of what this medicine treats and how it works.]

      ### 🔄 Top Alternatives
      List the MAXIMUM number of reliable alternative brands (aim for 15-20+) with the EXACT SAME composition available in India. 
      Sort them by popularity if possible.
      
      * **[Brand Name]** by [Manufacturer]
      * **[Brand Name]** by [Manufacturer]
      * **[Brand Name]** by [Manufacturer]
      * **[Brand Name]** by [Manufacturer]
      * **[Brand Name]** by [Manufacturer]
      * **[Brand Name]** by [Manufacturer]
      * **[Brand Name]** by [Manufacturer]
      * **[Brand Name]** by [Manufacturer]
      * **[Brand Name]** by [Manufacturer]
      * **[Brand Name]** by [Manufacturer]
      ... (continue listing as many valid alternatives as found)

      Ensure the data is accurate using Google Search.
    `;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "No details found.";
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    // Check if the response is a JSON array (Suggestion list)
    if (text.trim().startsWith('[') && text.trim().endsWith(']')) {
      try {
        const suggestions = JSON.parse(text);
        if (Array.isArray(suggestions)) {
          return {
            text: "It looks like there might be a typo. Did you mean one of these?",
            suggestions: suggestions,
            groundingChunks: []
          };
        }
      } catch (e) {
        console.warn("Failed to parse suggestion JSON, falling back to text", e);
      }
    }

    return { text, groundingChunks };

  } catch (error) {
    console.error("Error searching medicine:", error);
    throw error;
  }
};

/**
 * Fast lookup for quick composition checks without grounding.
 * Model: gemini-2.5-flash
 */
export const quickCompositionCheck = async (query: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `What is the chemical composition (salt) of ${query}? Keep it extremely brief. Just the salt name.`,
    });
    return response.text || "Unknown composition";
  } catch (error) {
    console.error("Quick check error:", error);
    return "Could not fetch composition.";
  }
};

/**
 * Analyzes a medicine image (strip/bottle/handwriting) to identify it.
 * Model: gemini-3-pro-preview
 */
export const analyzeMedicineImage = async (base64Image: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `Analyze this medicine image, which could be a product package, strip, or a handwritten prescription/note. 
            Identify the Medicine Name carefully, recognizing handwritten text if present.
            
            Then provide details in this Markdown format:
            
            ### 🧬 Composition & Manufacturer
            * **Name:** [Medicine Name]
            * **Manufacturer:** [Company Name]
            * **Composition:** [Active Ingredients]

            ### 🔄 Alternatives
            List as many alternative brands as possible (10-15+) available in India with the same composition.
            * **[Brand Name]** by [Manufacturer]
            * **[Brand Name]** by [Manufacturer]
            * **[Brand Name]** by [Manufacturer]
            ...
            `
          }
        ]
      },
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    return response.text || "Could not analyze image.";
  } catch (error) {
    console.error("Image analysis error:", error);
    throw error;
  }
};