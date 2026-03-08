
import { GoogleGenAI, Type } from "@google/genai";
import { DiagnosisResult, FarmerProfile, PredictedCrop, WeatherDay, EncyclopediaEntry, FertilizerPlan, IntercroppingPlan, MLFeatureInputs, MLPrediction } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

const getLanguageName = (code: string) => {
  if (code === 'hi') return 'Hindi';
  if (code === 'te') return 'Telugu';
  return 'English';
};

/**
 * Kaggle-Grounded Machine Learning Inference
 * This simulates a classifier trained on the 'Crop Recommendation' dataset.
 */
export const getMLInference = async (features: MLFeatureInputs, lang: string): Promise<MLPrediction | null> => {
  const ai = getAI();
  const langName = getLanguageName(lang);
  
  const prompt = `Act as a Neural Network Classifier specialized in Agriculture, specifically trained on the Kaggle "Crop Recommendation Dataset". 
  Input Features:
  - Nitrogen (N): ${features.n}
  - Phosphorus (P): ${features.p}
  - Potassium (K): ${features.k}
  - Temperature: ${features.temp}°C
  - Humidity: ${features.humidity}%
  - pH: ${features.ph}
  - Rainfall: ${features.rainfall}mm

  TASK:
  1. Determine the highest probability crop based on these numerical clusters.
  2. Map how the current features deviate from the "Global Optimal" for this crop.
  3. Output the reasoning as a "Classification Path" in ${langName}.
  4. Provide market viability using the Indian Rupee (₹) symbol.
  
  Constraint: Use the specific ranges known in the dataset (e.g., Rice: high rainfall/humidity, Maize: moderate, Kidneybeans: specific NPK ratio).`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            crop: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            optimalRanges: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  feature: { type: Type.STRING },
                  value: { type: Type.STRING },
                  status: { type: Type.STRING, enum: ["Optimal", "Sub-optimal", "Critical"] }
                },
                required: ["feature", "value", "status"]
              }
            },
            classificationPath: { type: Type.STRING },
            marketViability: { type: Type.STRING }
          },
          required: ["crop", "confidence", "optimalRanges", "classificationPath", "marketViability"]
        }
      }
    });
    return JSON.parse(response.text || "null");
  } catch (error) {
    console.error("ML Inference Failed", error);
    return null;
  }
};

export const analyzePlantHealth = async (imageBase64: string, lang: string = 'en'): Promise<DiagnosisResult | null> => {
  const ai = getAI();
  const langName = getLanguageName(lang);
  const prompt = `You are a Senior Plant Pathologist. Analyze this plant image. 
  IMPORTANT: Provide all text content in ${langName}. Use ₹ for any treatment cost estimates if mentioned.
  Return JSON:
  {
    "cropName": string,
    "healthScore": number,
    "detectedIssues": string[],
    "treatmentPlan": string[],
    "prevention": string[],
    "riskLevel": "Low" | "Medium" | "High"
  }`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { data: imageBase64, mimeType: 'image/jpeg' } },
          { text: prompt }
        ]
      },
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cropName: { type: Type.STRING },
            healthScore: { type: Type.NUMBER },
            detectedIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
            treatmentPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
            prevention: { type: Type.ARRAY, items: { type: Type.STRING } },
            riskLevel: { type: Type.STRING },
          },
          required: ["cropName", "healthScore", "detectedIssues", "treatmentPlan", "prevention", "riskLevel"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    return null;
  }
};

export const getIntercroppingPlan = async (profile: FarmerProfile): Promise<IntercroppingPlan | null> => {
  const ai = getAI();
  const langName = getLanguageName(profile.language);
  const currentMonth = new Date().toLocaleString('en-us', { month: 'long' });
  
  const prompt = `Act as an Agricultural ROI Architect. Suggest a Seasonal Mixed Cropping (Intercropping) plan for ${profile.fieldSize} acres of ${profile.soilType} soil.
  - Current Month: ${currentMonth}
  - Location: ${profile.location?.address || 'India'}
  - MANDATORY: Use the Indian Rupee (₹) symbol for all financial figures.
  Return JSON with combinationName, profitMultiplier, reasoning, sowingPattern, and zones. Text in ${langName}.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            combinationName: { type: Type.STRING },
            profitMultiplier: { type: Type.STRING },
            reasoning: { type: Type.STRING },
            sowingPattern: { type: Type.STRING },
            zones: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  cropName: { type: Type.STRING },
                  percentage: { type: Type.NUMBER },
                  color: { type: Type.STRING },
                  spacing: { type: Type.STRING },
                  role: { type: Type.STRING }
                },
                required: ["cropName", "percentage", "color", "spacing", "role"]
              }
            }
          },
          required: ["combinationName", "profitMultiplier", "reasoning", "sowingPattern", "zones"]
        }
      }
    });
    return JSON.parse(response.text || "null");
  } catch (error) {
    return null;
  }
};

export const getWeeklyWeatherForecast = async (lat: number, lng: number, language: string, season: string): Promise<WeatherDay[]> => {
  const ai = getAI();
  const langName = getLanguageName(language);
  const prompt = `Generate a 7-day agri weather forecast for Lat: ${lat}, Lng: ${lng}. MANDATORY: Return specific HEX colors for UI mapping. All text in ${langName}.`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              day: { type: Type.STRING },
              temp: { type: Type.NUMBER },
              condition: { type: Type.STRING },
              color: { type: Type.STRING },
              impact: { type: Type.STRING },
            },
            required: ["day", "temp", "condition", "color", "impact"]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) { return []; }
};

export const predictCrops = async (profile: FarmerProfile & { nutrients?: any, envContext?: any }): Promise<PredictedCrop[]> => {
  const ai = getAI();
  const langName = getLanguageName(profile.language);
  const prompt = `Act as an Elite Agronomist. Predict top 3 crops for ${profile.soilType} soil in ${profile.envContext?.season} season. 
  Suggest a high-profit companion mixed-crop for each recommendation. 
  
  SCORING RULES:
  - probability (suitability): MUST be a number between 1 and 100.
  - resilienceScore: MUST be a number between 1 and 10.
  
  MANDATORY: Use the Indian Rupee (₹) symbol for all input costs and market price forecasts.
  Return JSON Array in ${langName}.`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              probability: { type: Type.NUMBER },
              yieldEstimate: { type: Type.STRING },
              profitPotential: { type: Type.STRING },
              riskFactor: { type: Type.STRING },
              suitableSeason: { type: Type.STRING },
              rainfallRequirement: { type: Type.STRING },
              historicalTrend: { type: Type.STRING },
              why: { type: Type.STRING },
              inputCostPerAcre: { type: Type.STRING },
              marketPriceForecast: { type: Type.STRING },
              nutrientRequirement: {
                type: Type.OBJECT,
                properties: { n: { type: Type.STRING }, p: { type: Type.STRING }, k: { type: Type.STRING } },
                required: ["n", "p", "k"]
              },
              harvestWindow: { type: Type.STRING },
              resilienceScore: { type: Type.NUMBER },
              plantingCombination: { type: Type.STRING },
              sowingMethod: { type: Type.STRING },
              idealSpacing: { type: Type.STRING },
              companionCrops: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              "name", "probability", "yieldEstimate", "profitPotential", "riskFactor", 
              "suitableSeason", "why", "inputCostPerAcre", "marketPriceForecast", 
              "nutrientRequirement", "harvestWindow", "resilienceScore",
              "plantingCombination", "sowingMethod", "idealSpacing", "companionCrops"
            ]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) { return []; }
};

export const getSmartResponse = async (query: string, language: string) => {
  const ai = getAI();
  const langName = getLanguageName(language);
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `You are Samarth AI. Answer concisely and helpfuly in ${langName}: "${query}". Use ₹ for currency.`,
  });
  return response.text;
};

export const getEncyclopediaEntry = async (query: string, lang: string = 'en'): Promise<EncyclopediaEntry | null> => {
  const ai = getAI();
  const langName = getLanguageName(lang);
  const prompt = `Agri Encyclopedia for "${query}" in ${langName}. Use ₹ for any cost-related info. JSON format required.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { 
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          classification: { type: Type.STRING },
          lifeCycle: { type: Type.STRING },
          controlMethods: { type: Type.ARRAY, items: { type: Type.STRING } },
          organicSolutions: { type: Type.ARRAY, items: { type: Type.STRING } },
          imagePrompt: { type: Type.STRING },
        },
        required: ["title", "description", "classification"]
      }
    }
  });
  return JSON.parse(response.text || "null");
};

export const getFertilizerPlan = async (crop: string, profile: FarmerProfile): Promise<FertilizerPlan | null> => {
  const ai = getAI();
  const langName = getLanguageName(profile.language);
  
  const prompt = `Act as an Agricultural Expert. Create a Fertilizer Schedule for ${crop} in ${profile.soilType} soil.
  
  CRITICAL - SIMPLIFIED STAGE NAMES:
  You must use very simple, non-technical names for growth stages that a farmer would use daily.
  Examples of simplified names:
  - 'Before Planting' (Instead of Pre-Sowing)
  - 'First Sprout' (Instead of Seedling)
  - 'Growth Peak' (Instead of Vegetative)
  - 'Flowering Time' (Instead of Anthesis)
  - 'Grain Filling' (Instead of Ripening)
  - 'Harvest Ready' (Instead of Physiological Maturity)
  
  MANDATORY: All text must be in ${langName}. Use the Indian Rupee (₹) symbol for all cost-related information. 
  Return JSON in the specified schema.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            crop: { type: Type.STRING },
            totalDuration: { type: Type.STRING },
            stages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stage: { type: Type.STRING, description: "Simple human-friendly name like 'Before Planting'" },
                  timing: { type: Type.STRING },
                  npk: { type: Type.STRING },
                  dosage: { type: Type.STRING },
                  organicAlternative: { type: Type.STRING },
                  organicInstructions: { type: Type.STRING },
                  organicBenefits: { type: Type.STRING },
                  instructions: { type: Type.STRING },
                },
                required: ["stage", "timing", "npk", "dosage", "organicAlternative", "organicInstructions", "organicBenefits", "instructions"]
              }
            }
          },
          required: ["crop", "totalDuration", "stages"]
        }
      }
    });
    return JSON.parse(response.text || "null");
  } catch (error) { return null; }
};

export const getActionableSignals = async (profile: FarmerProfile): Promise<any> => {
  const ai = getAI();
  const langName = getLanguageName(profile.language);
  const prompt = `Analyze farm: ${JSON.stringify(profile)}. Provide 2 signals in ${langName}. Use ₹ for any price alerts.`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              priority: { type: Type.STRING },
            },
            required: ["title", "description", "priority"]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) { return []; }
};
