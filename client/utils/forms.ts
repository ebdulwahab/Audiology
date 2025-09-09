import { apiGet, apiPost } from "./api";
export type FormRecord = { _id:string; patientId:string; type:string; score?:number; percentage?:number; totalQuestions?:number; date:string; payload:any };
export const getPatientForms = (patientId:string) => apiGet<FormRecord[]>(`/api/forms?patientId=${patientId}`);
export const submitForm = (payload: Omit<FormRecord,"_id"|"date">) => apiPost<FormRecord>("/api/forms", payload);
