// The editor's extra modules. Building the site is free; these only matter on a live,
// paid site, so they come with a plan. Admin chooses which plan includes which module.
export type ModuleId = "henvendelser" | "booking" | "google" | "kunder" | "funktioner";

export interface ModuleInfo {
  id: ModuleId;
  label: string;
  pitch: string;
  points: string[];
}

export const MODULES: ModuleInfo[] = [
  { id: "henvendelser", label: "Henvendelser", pitch: "Få beskeder fra kunderne samlet ét sted, med besked på mail.", points: ["Kontaktformular, der virker på jeres udgivne side", "Alle beskeder samlet i portalen", "Besked på mail, hver gang nogen skriver"] },
  { id: "booking", label: "Booking", pitch: "Lad kunderne bestille tid direkte på jeres side.", points: ["Kunderne vælger ydelse, medarbejder, dag og tid", "Tiden er booket med det samme, uden dobbeltbookinger", "Bekræftelse og påmindelse på mail, og besked til jer"] },
  { id: "google", label: "Google", pitch: "Bliv fundet, når nogen søger efter det, I laver, i jeres område.", points: ["Tjekliste, så siden er klar til Google", "Google sendes besked, når siden udgives", "Jeres Google-anmeldelser på siden"] },
  { id: "kunder", label: "Få flere kunder", pitch: "Værktøjer, der skaffer nye kunder, når siden er live.", points: ["Bed tilfredse kunder om en anmeldelse via link eller QR-kode", "Færdige opslag til Facebook og Instagram", "Tips til, hvad der får flere til at tage kontakt"] },
  { id: "funktioner", label: "Funktioner", pitch: "Slå ekstra funktioner til, når I har brug for dem.", points: ["Chat- eller WhatsApp-knap", "Tilmelding til nyhedsbrev", "Statistik over besøg"] },
];

export const moduleInfo = (id: ModuleId) => MODULES.find((m) => m.id === id)!;

// Plans saved before modules existed: Business gets everything, other plans the first three.
export function planModules(plan: { id: string; modules?: ModuleId[] | undefined } | undefined): ModuleId[] {
  if (!plan) return [];
  return plan.modules ?? (plan.id === "business" ? MODULES.map((m) => m.id) : ["henvendelser", "booking", "google"]);
}
