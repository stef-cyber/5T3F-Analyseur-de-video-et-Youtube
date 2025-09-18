import { GoogleGenAI, Type } from "@google/genai";
import type { Report } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface ExtractedData {
    transcription: string;
    shot_changes: string[];
}

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = (reader.result as string).split(',')[1];
            if (result) {
                resolve(result);
            } else {
                reject(new Error("Failed to convert file to base64"));
            }
        };
        reader.onerror = (error) => reject(error);
    });
};

/**
 * Extracts a JSON string from text that might contain markdown code fences.
 * @param text The text from the AI response.
 * @returns A clean JSON string.
 */
const extractJsonFromResponse = (text: string): string => {
    const trimmedText = text.trim();
    // Look for JSON inside ```json ... ``` blocks
    const match = trimmedText.match(/```json\s*([\s\S]*?)\s*```/);
    if (match && match[1]) {
        return match[1];
    }
    // Fallback for cases where JSON is not in a markdown block
    const startIndex = trimmedText.indexOf('{');
    const lastIndex = trimmedText.lastIndexOf('}');
    if (startIndex > -1 && lastIndex > -1 && lastIndex > startIndex) {
        return trimmedText.substring(startIndex, lastIndex + 1);
    }
    const arrayStartIndex = trimmedText.indexOf('[');
    const arrayLastIndex = trimmedText.lastIndexOf(']');
     if (arrayStartIndex > -1 && arrayLastIndex > -1 && arrayLastIndex > arrayStartIndex) {
        return trimmedText.substring(arrayStartIndex, arrayLastIndex + 1);
    }
    return trimmedText; // Return original trimmed text as a last resort
};

const reportSchema = {
  type: Type.OBJECT,
  properties: {
    titre_rapport: { type: Type.STRING, description: "Un titre concis et informatif pour le rapport." },
    resume_global: { type: Type.STRING, description: "Un résumé global de 2-3 phrases sur le contenu de la vidéo." },
    moments_cles: {
      type: Type.ARRAY,
      description: "Une liste des moments clés identifiés dans la vidéo.",
      items: {
        type: Type.OBJECT,
        properties: {
          horodatage: { type: Type.STRING, description: "L'horodatage du début du moment clé (ex: '00:00:15'). Doit correspondre à un des changements de plan fournis." },
          description: { type: Type.STRING, description: "Une description brève et percutante du moment clé." },
          transcription_associee: { type: Type.STRING, description: "Un extrait pertinent de la transcription correspondant à ce moment clé." },
          resume_detaille: { type: Type.STRING, description: "Un résumé détaillé en français des concepts, exemples et informations importantes discutés pendant ce moment clé." },
        },
        required: ["horodatage", "description", "transcription_associee", "resume_detaille"],
      },
    },
    transcription_revisee: { type: Type.STRING, description: "La transcription complète, entièrement révisée pour corriger les erreurs et traduite en français. Si une traduction est ambiguë, inclure l'expression originale entre parenthèses." },
  },
  required: ["titre_rapport", "resume_global", "moments_cles", "transcription_revisee"],
};

const extractionSchema = {
  type: Type.OBJECT,
  properties: {
    transcription: { type: Type.STRING, description: "La transcription audio complète de la vidéo." },
    shot_changes: {
      type: Type.ARRAY,
      description: "Une liste d'horodatages (format HH:MM:SS) indiquant les changements de plan majeurs dans la vidéo.",
      items: {
        type: Type.STRING,
      },
    },
  },
  required: ["transcription", "shot_changes"],
};

const shotCuttingSchema = {
    type: Type.ARRAY,
    description: "Une liste d'horodatages pertinents (ex: '00:01:23') extraits de la transcription.",
    items: {
        type: Type.STRING,
    }
};

export const extractVideoData = async (videoFile: File): Promise<ExtractedData> => {
    const prompt = `
    Tu es un outil d'analyse vidéo. Ta tâche est de traiter la vidéo fournie et d'en extraire deux informations :
    1. La transcription audio complète du discours.
    2. Une liste d'horodatages (format HH:MM:SS) où se produisent les changements de plan visuels importants.

    Fournis la sortie dans un format JSON structuré qui respecte le schéma fourni.
    `;

    const videoBase64 = await fileToBase64(videoFile);
    const videoPart = {
        inlineData: {
            mimeType: videoFile.type,
            data: videoBase64,
        },
    };

    const textPart = { text: prompt };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [videoPart, textPart] },
        config: {
            responseMimeType: 'application/json',
            responseSchema: extractionSchema,
        },
    });

    const rawText = response.text;
    const jsonText = extractJsonFromResponse(rawText);
    try {
        return JSON.parse(jsonText) as ExtractedData;
    } catch (e) {
        console.error("Failed to parse Gemini response for extraction:", rawText);
        throw new Error("Le format de la réponse de l'IA pour l'extraction est invalide.");
    }
};

export const generateVideoReport = async (
    videoFile: File | null,
    transcription: string,
    shotChanges: string[]
): Promise<Report> => {
    
    const prompt = `
    Tu es un Analyste Expert en Contenu Vidéo. Ton but est de transformer des données vidéo en un rapport écrit structuré, synthétique et facile à parcourir. Tu as la capacité de comprendre à la fois le contenu audio (transcription) et le contenu visuel (changements de plan, image vidéo) de la vidéo.

    **Instructions de la tâche** :
    1.  **Synthèse Globale** : Crée un résumé concis du contenu fourni.
    2.  **Extraction des Points Clés** : Identifie les moments les plus importants en te basant sur la transcription, les changements de plan et le contexte général. Un moment clé correspond souvent à un changement de sujet ou à une étape importante.
    3.  **Corrélation de Données** : Pour chaque point clé, tu dois fusionner les informations issues de la transcription audio et des horodatages des changements de plan pour fournir un aperçu multimodal. Associe chaque moment clé à l'horodatage de changement de plan le plus pertinent.
    4.  **Résumé Détaillé** : Pour chaque moment clé, fournis un résumé détaillé en français qui explique en profondeur les concepts, les exemples et les points importants abordés.
    5.  **Révision de la Transcription Complète** : Prends la transcription complète fournie en entrée, corrige les erreurs éventuelles et traduis-la intégralement en français. Pour les termes techniques ou les expressions dont la traduction pourrait être ambiguë, conserve l'original entre parenthèses à côté de la traduction (par exemple : 'cadre d'application (framework)'). Le résultat doit être un texte fluide et professionnel.
    6.  **Formatage de la Sortie** : La sortie finale doit être un objet JSON structuré respectant le schéma fourni.

    **Données d'entrée** :
    - **Transcription**:
    \`\`\`
    ${transcription}
    \`\`\`
    - **Changements de plan**:
    \`\`\`
    ${shotChanges.join(', ')}
    \`\`\`

    **Tâche finale** :
    En te basant sur les instructions et les données fournies (y compris l'image vidéo si disponible), génère la réponse JSON. La transcription est la source principale d'information textuelle.
    `;

    const textPart = { text: prompt };
    const parts: ({ text: string } | { inlineData: { mimeType: string, data: string }})[] = [textPart];
    
    if (videoFile) {
        const videoBase64 = await fileToBase64(videoFile);
        const videoPart = {
            inlineData: {
                mimeType: videoFile.type,
                data: videoBase64,
            },
        };
        parts.unshift(videoPart);
    }
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
            responseMimeType: 'application/json',
            responseSchema: reportSchema,
        },
    });

    const rawText = response.text;
    const jsonText = extractJsonFromResponse(rawText);
    try {
        return JSON.parse(jsonText) as Report;
    } catch (e) {
        console.error("Failed to parse Gemini response:", rawText);
        throw new Error("Le format de la réponse de l'IA est invalide.");
    }
};

export const generateShotChangesFromTranscription = async (transcription: string): Promise<string[]> => {
    const prompt = `
    Tu es un monteur vidéo expert. Ton rôle est d'analyser la transcription suivante qui contient des horodatages.
    Identifie les changements de sujet, les pauses logiques, et les moments clés qui justifieraient un changement de plan.
    Extrais les horodatages de ces moments pertinents.
    
    La sortie doit être un tableau JSON de chaînes de caractères, où chaque chaîne est un horodatage au format HH:MM:SS ou MM:SS.

    Transcription à analyser :
    ---
    ${transcription}
    ---
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: shotCuttingSchema,
        },
    });

    const rawText = response.text;
    const jsonText = extractJsonFromResponse(rawText);
    try {
        const result = JSON.parse(jsonText);
        if (Array.isArray(result) && result.every(item => typeof item === 'string')) {
            return result;
        }
        throw new Error("Le format de la réponse de l'IA n'est pas un tableau de chaînes de caractères.");
    } catch (e) {
        console.error("Failed to parse Gemini response for shot cutting:", rawText);
        throw new Error("Le format de la réponse de l'IA pour le découpage est invalide.");
    }
};
