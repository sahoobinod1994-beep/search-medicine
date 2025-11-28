export interface MedicineDetails {
  name: string;
  manufacturer: string;
  composition: string;
  usage: string;
  alternatives: AlternativeMedicine[];
  rawText?: string;
  sources?: string[];
}

export interface AlternativeMedicine {
  name: string;
  manufacturer: string;
}

export enum AppState {
  HOME = 'HOME',
  SEARCHING = 'SEARCHING',
  RESULTS = 'RESULTS',
  ERROR = 'ERROR',
  SCANNING = 'SCANNING', // For image upload
  CAMERA = 'CAMERA'      // For live camera view
}

export interface SearchResult {
  text: string;
  groundingChunks?: {
    web?: {
      uri: string;
      title: string;
    };
  }[];
  uploadedImage?: string; // Base64 string of the uploaded/scanned image
  suggestions?: string[]; // List of suggested corrections for typos
}