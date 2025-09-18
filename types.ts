export interface Screenshot {
  dataUrl: string;
  timestamp: number;
  selected: boolean;
}

export interface KeyMoment {
  horodatage: string;
  description: string;
  transcription_associee: string;
  resume_detaille: string;
  screenshots?: Screenshot[];
}

export interface Report {
  titre_rapport: string;
  resume_global: string;
  moments_cles: KeyMoment[];
  transcription_revisee: string;
}